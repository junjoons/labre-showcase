import { describe, expect, it } from 'vitest';
import { briefingHeadline, briefingLabel } from './briefingModel';

describe('브리핑 제목', () => {
  it('서울 기준 월요일에만 월요일 브리핑', () => {
    // 2026-03-02(월) 00:30 서울 = 3/1 15:30Z
    expect(briefingLabel(new Date('2026-03-01T15:30:00Z'))).toBe('월요일 브리핑');
    // 서울 월요일 23:59 = 3/2 14:59Z
    expect(briefingLabel(new Date('2026-03-02T14:59:00Z'))).toBe('월요일 브리핑');
    // 서울 화요일 00:00 = 3/2 15:00Z
    expect(briefingLabel(new Date('2026-03-02T15:00:00Z'))).toBe('이번 주 브리핑');
    expect(briefingLabel(new Date('2026-03-04T02:12:00Z'))).toBe('이번 주 브리핑');
  });

  it('이름이 있으면 님 호칭, 없으면 이름 없는 문장', () => {
    expect(briefingHeadline('김한양', 3)).toBe('김한양 님, 이번 주는 마감 3건이에요.');
    expect(briefingHeadline('', 3)).toBe('이번 주는 마감 3건이에요.');
    expect(briefingHeadline('  ', 2)).toBe('이번 주는 마감 2건이에요.');
    expect(briefingHeadline('', 0)).toBe('이번 주는 남은 마감이 없어요.');
    expect(briefingHeadline('김한양', 0)).toBe('김한양 님, 이번 주는 남은 마감이 없어요.');
  });
});
