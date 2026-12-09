import { describe, expect, it, vi } from 'vitest';
import { createPasswordFix, FIX_ITEM_MISSING } from './passwordFix';

const SECRET = 'pw-Sup3rSecret!';
const take = () => SECRET;

function setup(change: (id: string, take: () => string) => Promise<void> = async () => undefined) {
  const results: unknown[][] = [];
  const onSaved = vi.fn();
  const changePasswordOnly = vi.fn(change);
  const fix = createPasswordFix({
    getVault: () => ({ changePasswordOnly }),
    sendResult: async (...a) => void results.push(a),
    onSaved,
  });
  return { fix, results, onSaved, changePasswordOnly };
}

describe('createPasswordFix', () => {
  it('항목 id와 값을 꺼내는 함수를 서비스에 넘기고 저장되면 결과 행 saved를 한 번 보낸다', async () => {
    const { fix, results, onSaved, changePasswordOnly } = setup();
    await fix.change({ cardId: 'c1', site: 'naver', itemId: 'i1' }, take);
    expect(changePasswordOnly).toHaveBeenCalledWith('i1', take);
    expect(results).toEqual([['c1', 'saved', 'naver']]);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(fix.getView()).toEqual({ saving: false, error: null, needsRestore: false });
    await fix.change({ cardId: 'c1', site: 'naver', itemId: 'i1' }, take);
    expect(changePasswordOnly).toHaveBeenCalledTimes(1);
    expect(results).toHaveLength(1);
  });

  it('저장하는 동안 saving이고 두 번째 누름은 무시한다', async () => {
    let release = () => {};
    const { fix, changePasswordOnly } = setup(
      () => new Promise<void>((resolve) => (release = resolve)),
    );
    const first = fix.change({ cardId: 'c1', site: 'hanyang', itemId: 'i1' }, take);
    expect(fix.getView().saving).toBe(true);
    await fix.change({ cardId: 'c2', site: 'hanyang', itemId: 'i1' }, take);
    expect(changePasswordOnly).toHaveBeenCalledTimes(1);
    release();
    await first;
    expect(fix.getView().saving).toBe(false);
  });

  it('항목을 못 찾으면 고정 문구만 보이고 서비스를 부르지 않는다', async () => {
    const { fix, results, changePasswordOnly } = setup();
    await fix.change({ cardId: 'c1', site: 'naver', itemId: null }, take);
    expect(fix.getView().error).toBe(FIX_ITEM_MISSING);
    expect(changePasswordOnly).not.toHaveBeenCalled();
    expect(results).toEqual([]);
  });

  it('실패하면 정해진 문구만 싣고(값 없음) 결과 행을 보내지 않으며, 키가 없으면 needsRestore다', async () => {
    const denied = setup(async () => {
      throw Object.assign(new Error(SECRET), { code: 'auth_denied' });
    });
    await denied.fix.change({ cardId: 'c1', site: 'naver', itemId: 'i1' }, take);
    expect(denied.fix.getView()).toEqual({
      saving: false,
      error: 'Face ID를 확인하지 못했어요',
      needsRestore: false,
    });
    expect(JSON.stringify(denied.fix.getView())).not.toContain(SECRET);
    expect(denied.results).toEqual([]);

    const restore = setup(async () => {
      throw Object.assign(new Error('x'), { code: 'recovery_required' });
    });
    await restore.fix.change({ cardId: 'c1', site: 'naver', itemId: 'i1' }, take);
    expect(restore.fix.getView().needsRestore).toBe(true);
    restore.fix.reset();
    expect(restore.fix.getView().needsRestore).toBe(false);
  });

  it('금고가 안 묶였으면 아무것도 하지 않는다', async () => {
    const fix = createPasswordFix({
      getVault: () => null,
      sendResult: async () => undefined,
      onSaved: () => undefined,
    });
    await fix.change({ cardId: 'c1', site: 'naver', itemId: 'i1' }, take);
    expect(fix.getView()).toEqual({ saving: false, error: null, needsRestore: false });
  });
});
