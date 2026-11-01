export type Plan = 'free' | 'plus';

export const PLUS_PRICE = '월 [금액 가림]';
export const NEXT_PAYMENT = '4월 4일';

export interface CompareRow {
  label: string;
  free: boolean;
  plus: boolean;
  /** Plus에서만 쓰는 기능. 표에서 굵게 강조한다. */
  plusOnly?: boolean;
}

export const COMPARE: CompareRow[] = [
  { label: 'LMS 영상·과제 마감 알림', free: true, plus: true },
  { label: '학과·학사 공지 중 내 것만', free: true, plus: true },
  { label: '월요일 브리핑', free: true, plus: true },
  { label: '메신저로 묻기', free: true, plus: true },
  { label: '수업 녹음 → 구두 공지 카드', free: false, plus: true, plusOnly: true },
  { label: '시험 범위 묶음', free: false, plus: true, plusOnly: true },
  { label: '카카오 알림톡으로 받기', free: false, plus: true, plusOnly: true },
];

/** 권한 플래그. Plus 전용 기능(F-22·F-23·F-26)은 plan === 'plus'일 때만 연다. */
export const hasPlus = (plan: Plan) => plan === 'plus';
