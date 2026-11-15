import { describe, expect, it } from 'vitest';
import {
  CHECKIN_FALLBACK,
  RESULT_FAILED_OPEN_LINE,
  RESULT_SILENT_OPEN_LINE,
  WAKE_FOLD_LINES,
  WAKE_FOUND_LINE,
  WAKE_OVERDUE_LINES,
  handoffText,
  syncNoticeLines,
  taskFailedLines,
} from './events';

const all = [
  ...taskFailedLines('site_down'),
  ...taskFailedLines('site_down', true),
  ...taskFailedLines('unknown'),
  ...taskFailedLines('unknown', true),
  ...syncNoticeLines('deadlines'),
  ...syncNoticeLines('notices'),
  ...syncNoticeLines('notices', '장학'),
  handoffText('login_required'),
  handoffText('human_step'),
  ...CHECKIN_FALLBACK,
  RESULT_SILENT_OPEN_LINE,
  RESULT_FAILED_OPEN_LINE,
  WAKE_FOUND_LINE,
  ...WAKE_OVERDUE_LINES,
  ...WAKE_FOLD_LINES,
];

describe('이벤트 템플릿(D-50)', () => {
  it('해요체 짧은 문장이고 숫자·요일·내부 용어가 없다', () => {
    for (const line of all) {
      expect(line).toMatch(/[요]\??\.?$|세요\.?$/);
      expect(line).not.toMatch(/[0-9]|요일|습니다|에이전트|동기화|시스템|작업|카드/);
      expect([...line].length).toBeLessThanOrEqual(60);
    }
  });

  it('연달아 실패면 첫 실패와 다른 말이다', () => {
    const first = taskFailedLines('site_down');
    for (const line of taskFailedLines('site_down', true)) expect(first).not.toContain(line);
  });
});
