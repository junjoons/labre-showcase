import { DEMO } from '../onboarding/demo';
import { SETTINGS_TAB_HREF } from '../nav/routes';

/** 표시 문구는 여기 한 곳에만 둔다(제품 주인 확정 2026-11-11). */
const AI_LABEL = 'AI 비서';

/** 대화 위쪽 가운데 제목 칩. 누르면 설정 탭(접근성 라벨), 부제는 칩 아래 작은 글자로 늘 'AI 비서'를 앞에 둔다. */
export function titleChipModel(
  summary: string | null,
  demo = false,
): {
  label: string;
  href: typeof SETTINGS_TAB_HREF;
  subtitle: string;
} {
  return {
    label: `Labre, ${AI_LABEL}, 설정`,
    href: SETTINGS_TAB_HREF,
    // 체험 계정은 주간 요약 대신 '체험 자료'를 보인다(숫자도 체험 자료라서)
    subtitle: demo
      ? `${AI_LABEL} · ${DEMO.chatLabel}`
      : summary
        ? `${AI_LABEL} · ${summary}`
        : AI_LABEL,
  };
}
