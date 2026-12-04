import {
  SCHOOL_LOGIN_SITES,
  type SchoolLoginCardVariant,
  type SchoolLoginSite,
} from '../../../../../../packages/shared/src/schema/school-login-card';
import type { SchoolLoginState } from '../liveModel';

export interface SchoolLoginCardViewInput {
  site: SchoolLoginSite;
  variant: SchoolLoginCardVariant;
  state: SchoolLoginState;
  valid: boolean;
  saving?: boolean;
  hasOnConnect: boolean;
  hasOnLater: boolean;
  error?: string | null;
}

export type SchoolLoginCardView =
  | {
      collapsed: false;
      chip: string;
      title: string;
      description: string;
      connectLabel: string;
      laterLabel: string;
      lockNote: string;
      connectDisabled: boolean;
      laterDisabled: boolean;
      error: string | null;
    }
  | {
      collapsed: true;
      state: 'done';
      title: string;
      note: string;
    }
  | {
      collapsed: true;
      state: 'dismissed' | 'expired' | 'superseded';
      line: string;
    };

/** 대화 안 학교 계정 연결 카드의 표시 상태·문구·버튼 활성 여부를 계산한다(순수 함수, 금고 미접근) */
export function schoolLoginCardView(input: SchoolLoginCardViewInput): SchoolLoginCardView {
  const info = SCHOOL_LOGIN_SITES[input.site];
  if (input.state === 'done') {
    return {
      collapsed: true,
      state: 'done',
      title: `${info.label} 연결됨`,
      note: '설정 › 금고에서 바꾸거나 끊을 수 있어요',
    };
  }
  if (input.state === 'dismissed') {
    return {
      collapsed: true,
      state: 'dismissed',
      line: '나중에 연결하기로 했어요.',
    };
  }
  if (input.state === 'expired') {
    return {
      collapsed: true,
      state: 'expired',
      line: '연결 시간이 지났어요. 로그인 연결을 이어서 다시 만들어 볼게요.',
    };
  }
  if (input.state === 'superseded') {
    return {
      collapsed: true,
      state: 'superseded',
      line: '아래 새 카드에서 연결해 주세요.',
    };
  }
  const saving = Boolean(input.saving);
  const error = input.error && input.error.trim().length > 0 ? input.error : null;
  return {
    collapsed: false,
    chip: '보안 로그인',
    title: `${info.label}(${info.loginName})`,
    description:
      input.variant === 'fix_item'
        ? '지금 저장된 계정으로는 자동 로그인할 수 없어요. 한양대 계정으로 다시 넣어 주세요.'
        : '과제와 강의 마감을 자동으로 확인하려면 계정을 연결해 주세요.',
    connectLabel: saving ? '연결하는 중…' : '연결하기',
    laterLabel: '나중에 할게요',
    lockNote: '비밀번호는 기기에서 암호화돼 Labre도 볼 수 없어요',
    connectDisabled: !input.hasOnConnect || !input.valid || saving,
    laterDisabled: !input.hasOnLater || saving,
    error,
  };
}
