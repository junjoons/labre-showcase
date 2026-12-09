// D-621 fix_password 카드의 저장: 새 비밀번호 한 칸만 받아 그 사이트 항목의 비밀번호를 바꾼다(Face ID 한 번, 서비스가 묻는다).
// 값은 takePassword 함수로만 서비스에 넘어가고 여기서 꺼내지 않는다. 상태·오류에는 고정 문구만 싣는다.
// 저장이 끝나면 결과 행 saved를 보내 카드를 '연결됨' 한 줄로 접는다.
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import type {
  SchoolLoginCardSite,
  SchoolLoginResult,
} from '../../../../../packages/shared/src/schema/school-login-card';
import { vaultMessage } from '../vault/vaultMessages';
import type { VaultService } from '../vault/vaultService';

export type PasswordFixVault = Pick<VaultService, 'changePasswordOnly'>;

export interface PasswordFixView {
  saving: boolean;
  error: string | null;
  /** 이 기기에 금고 키가 없음(recovery_required) */
  needsRestore: boolean;
}

const IDLE: PasswordFixView = { saving: false, error: null, needsRestore: false };
export const FIX_ITEM_MISSING = '이 계정을 찾지 못했어요. 목록을 다시 불러와 주세요';

export interface PasswordFixDeps {
  getVault: () => PasswordFixVault | null;
  sendResult: (
    cardId: string,
    result: SchoolLoginResult,
    site: SchoolLoginCardSite,
  ) => Promise<void>;
  onSaved: () => void;
}

export function createPasswordFix(deps: PasswordFixDeps) {
  let view = IDLE;
  const listeners = new Set<() => void>();
  const saved = new Set<string>();
  const set = (next: Partial<PasswordFixView>) => {
    view = { ...view, ...next };
    for (const l of listeners) l();
  };
  return {
    getView: () => view,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    async change(
      target: { cardId: string; site: SchoolLoginCardSite; itemId: string | null },
      takePassword: () => string,
    ): Promise<void> {
      const vault = deps.getVault();
      if (!vault || view.saving || saved.has(target.cardId)) return;
      if (!target.itemId) {
        set({ error: FIX_ITEM_MISSING, needsRestore: false });
        return;
      }
      set({ saving: true, error: null, needsRestore: false });
      try {
        await vault.changePasswordOnly(target.itemId, takePassword);
      } catch (e) {
        const restore = (e as { code?: unknown } | null)?.code === 'recovery_required';
        set({ saving: false, error: vaultMessage(e, 'save'), needsRestore: restore });
        return;
      }
      saved.add(target.cardId);
      set({ ...IDLE });
      deps.onSaved();
      await deps.sendResult(target.cardId, 'saved', target.site).catch(() => undefined);
    },
    reset() {
      if (view.saving) return;
      set({ ...IDLE });
    },
    dispose() {
      set({ ...IDLE });
    },
  };
}

export type PasswordFix = ReturnType<typeof createPasswordFix>;

/** 화면이 쓰는 비밀번호 고치기 상태와 동작. deps는 매 렌더 최신 값을 읽는다 */
export function usePasswordFix(deps: PasswordFixDeps) {
  const ref = useRef(deps);
  ref.current = deps;
  const ctl = useMemo(
    () =>
      createPasswordFix({
        getVault: () => ref.current.getVault(),
        sendResult: (id, r, site) => ref.current.sendResult(id, r, site),
        onSaved: () => ref.current.onSaved(),
      }),
    [],
  );
  const view = useSyncExternalStore(ctl.subscribe, ctl.getView);
  useEffect(() => () => ctl.dispose(), [ctl]);
  return { view, ctl };
}
