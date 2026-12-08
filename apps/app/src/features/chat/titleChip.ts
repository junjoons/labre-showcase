import { DEMO } from '../onboarding/demo';
import { SETTINGS_TAB_HREF } from '../nav/routes';

/** 표시 문구는 여기 한 곳에만 둔다(제품 주인 확정 2026-11-11). */
const AI_LABEL = 'AI 비서';

/**
 * 대화 위쪽 가운데 제목 칩. 누르면 설정 탭(접근성 라벨). 부제는 칩 안 'Labre' 옆 한 줄의 작은 회색 글자로(D-236),
 * 늘 'AI 비서'를 앞에 두고 좁으면 뒤쪽 요약부터 말줄임한다. detail은 'AI 비서' 뒤 요약(접근성 값으로 읽는다).
 */
export function titleChipModel(
  summary: string | null,
  demo = false,
): {
  label: string;
  href: typeof SETTINGS_TAB_HREF;
  subtitle: string;
  detail: string | null;
} {
  // 체험 계정은 주간 요약 대신 '체험 자료'를 보인다(숫자도 체험 자료라서)
  const detail = demo ? DEMO.chatLabel : summary || null;
  return {
    label: `Labre, ${AI_LABEL}, 설정`,
    href: SETTINGS_TAB_HREF,
    subtitle: detail ? `${AI_LABEL} · ${detail}` : AI_LABEL,
    detail,
  };
}

/** 대화 위쪽 한 줄 헤더(D-236)의 치수. 상태 표시줄 아래 전체 높이 = padTop + chipH + padBottom */
export const TITLE_BAR = {
  chipH: 30,
  padTop: 4,
  padBottom: 6,
  logo: 18,
  /** 칩 높이 30에 위아래로 더해 누르는 영역 44 */
  hitSlopV: 7,
} as const;

/** 칩 최대 폭: 화면 폭에서 양옆 칸(여백 24, '작업 중' 104, '확인 필요' 116.5)을 같은 만큼 빼 가운데에 둔다 */
export function titleChipMaxWidth(windowWidth: number, running: boolean, hold = false): number {
  const side = hold ? 116.5 : running ? 104 : 24;
  return Math.max(0, windowWidth - 2 * side);
}
