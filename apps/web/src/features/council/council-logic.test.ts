import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FORM,
  buildPreview,
  canSubmit,
  dayBefore,
  estimateReach,
  openRate,
  sentMessage,
  validate,
} from './council-logic';

describe('council-logic', () => {
  it('기본 폼은 통과하고 오류 문구가 맞다', () => {
    expect(canSubmit(DEFAULT_FORM)).toBe(true);
    expect(validate({ ...DEFAULT_FORM, title: ' ' }).title).toBe('제목을 적어 주세요');
    expect(validate({ ...DEFAULT_FORM, link: 'http://x.kr' }).link).toBe(
      'https://로 시작하는 주소를 넣어 주세요',
    );
    expect(canSubmit({ ...DEFAULT_FORM, grades: [] })).toBe(false);
    expect(canSubmit({ ...DEFAULT_FORM, month: 2, day: 30 })).toBe(false);
  });

  it('예상 도달은 학년별 합이다', () => {
    expect(estimateReach('ee', [1])).toBe(318);
    expect(estimateReach('ee', [1, 2])).toBe(318 + 290);
  });

  it('선택 일정과 필수 신청의 안내가 갈린다', () => {
    const opt = buildPreview(DEFAULT_FORM);
    expect(opt.kind).toBe('optional');
    expect(opt.lines[1]).toBe('3/2 – 3/8');
    expect(opt.note).toContain('푸시는 보내지 않아요');
    expect(sentMessage(DEFAULT_FORM)).toBe('보냈어요. 운영자 확인 후 3/2(월) 브리핑에 들어가요');

    const req = buildPreview({ ...DEFAULT_FORM, category: 'required' });
    expect(req.lines[0]).toBe('[D-1] 학생회 MT 참가 신청');
    expect(req.lines[2]).toBe('3/5(목) 23:59까지 · 융합전자 1학년');
    expect(sentMessage({ ...DEFAULT_FORM, category: 'required' })).toContain(
      '마감 하루 전 18:00에 푸시로',
    );
  });

  it('D-1은 달력 날짜 계산이라 월 경계와 시간대에 흔들리지 않는다', () => {
    expect(dayBefore(3, 1)).toMatchObject({ month: 2, day: 28 });
    expect(dayBefore(3, 5)).toMatchObject({ month: 3, day: 4, wd: '수' });
    expect(dayBefore(1, 1, 2027)).toMatchObject({ month: 12, day: 31 });
  });

  it('열람률', () => {
    expect(openRate({ reached: 312, opened: 187 })).toBe(60);
    expect(openRate({ reached: 0, opened: 0 })).toBe(0);
  });
});
