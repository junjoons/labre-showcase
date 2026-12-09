// 입력창 + 메뉴의 순수 모델(D-623, 시안 E6). 그림은 PlusMenu.tsx, 입력창 연결은 Composer.tsx.
// + 아이콘·첨부 취소·비활성 상태는 composerControls가 그대로 맡고, 여기는 메뉴를 열지 말지와 메뉴 글만 정한다.

export type PlusMenuKey = 'attach' | 'account';

export interface PlusMenuItem {
  key: PlusMenuKey;
  label: string;
  /** 라벨 아래 13 fg2 글 */
  sub?: string;
  /** 오른쪽 '새로' 딱지 */
  tag?: string;
  icon: 'paperclip' | 'key';
}

export const PLUS_MENU_ITEMS: readonly PlusMenuItem[] = [
  { key: 'attach', label: '파일 첨부', icon: 'paperclip' },
  {
    key: 'account',
    label: '계정 연결',
    sub: '아이디·비밀번호를 금고에 바로',
    tag: '새로',
    icon: 'key',
  },
];

/** 메뉴가 열려 있을 때 + 버튼의 접근성 글 */
export const PLUS_MENU_LABEL = '첨부 또는 계정 연결';

export const PLUS_MENU_METRICS = {
  width: 262,
  radius: 26,
  pad: 6,
  itemGap: 2,
  /** 입력창 위로 띄우는 간격 */
  lift: 12,
  itemMinHeight: 54,
  itemRadius: 20,
  itemPadX: 14,
  iconSize: 22,
} as const;

export interface PlusMenuInput {
  /** onAttach가 있는가(없으면 + 비활성, 목 모드) */
  canAttach: boolean;
  /** 계정 연결이 가능한 상태인가(금고가 묶인 실제 대화) */
  canCallAccount: boolean;
  attachment?: string;
}

/**
 * + 를 눌렀을 때 하는 일.
 * 'none' = 비활성, 'attach' = 지금까지처럼 onAttach(첨부 열기·첨부가 붙어 있으면 취소), 'menu' = 메뉴 열기.
 * 첨부가 붙어 있거나 계정 연결이 불가능하면 메뉴를 열지 않는다.
 */
export function plusPress(a: PlusMenuInput): 'none' | 'attach' | 'menu' {
  if (!a.canAttach) return 'none';
  if (a.attachment) return 'attach';
  return a.canCallAccount ? 'menu' : 'attach';
}

/** 메뉴가 열리는 상태에서만 접근성 글을 바꾼다. 아니면 null(composerControls의 글을 그대로 쓴다). */
export function plusMenuLabel(a: PlusMenuInput): string | null {
  return plusPress(a) === 'menu' ? PLUS_MENU_LABEL : null;
}
