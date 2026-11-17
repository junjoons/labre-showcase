import { dDay } from '../../../../../../packages/shared/src/date/seoul';
import type { TagTone } from '../../../components/display';
import { ddayLabel } from '../../week/ddayLabel';

/** 마감 카드 오른쪽 열: 시각과 D-day 칩을 한 줄에. D-0·D-1만 채움(dday), 그 이상은 회색(fill)(v3). */
export function deadlineColumn(
  d: { ymd: string; time: string; timeUnknown?: boolean },
  now: Date,
): { time: string; chip: { label: string; tone: TagTone } } {
  const days = dDay(d.ymd, now);
  return {
    // 시각을 말하지 않은 구두 마감(user_items.due_time_unknown)은 시각 없이 날짜와 D-day만
    time: d.timeUnknown ? '' : d.time,
    chip: { label: ddayLabel(days), tone: days >= 0 && days <= 1 ? 'dday' : 'fill' },
  };
}

const COLUMN_BASE = 98;

/** 오른쪽 열의 고정 폭. 줄바꿈 없이 한 줄이라 글자 배율(시각 15·칩 14의 상한 1.5)에 맞춰 같이 커진다. */
export function deadlineColumnWidth(fontScale: number): number {
  return Math.round(COLUMN_BASE * Math.min(Math.max(fontScale, 1), 1.5));
}
