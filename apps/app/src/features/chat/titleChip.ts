import { SETTINGS_TAB_HREF } from '../nav/routes';

/** 대화 위쪽 가운데 제목 칩. 누르면 설정 탭(시안 접근성 라벨), 부제는 칩 아래 작은 글자(없으면 줄 없음). */
export function titleChipModel(subtitle: string | null): {
  label: string;
  href: typeof SETTINGS_TAB_HREF;
  subtitle: string | null;
} {
  return { label: 'Labre, 설정', href: SETTINGS_TAB_HREF, subtitle: subtitle || null };
}
