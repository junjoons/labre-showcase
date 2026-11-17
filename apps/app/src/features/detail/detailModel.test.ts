import { describe, expect, it } from 'vitest';
import type { DeadlineItem } from '../../data';
import { textStyle } from '../../theme/textStyle';
import { ctaLabel, detailSub, reasonOptions, splitMark, whenLabel, whyLabel } from './detailModel';

const now = new Date('2026-03-04T11:12:00+09:00');
const item = { ymd: '2026-03-05', time: '23:59', source: 'LMS' } as DeadlineItem;

describe('detailModel', () => {
  it('내일이면 꼬리표가 붙는다', () => {
    expect(whenLabel(item, now)).toBe('3월 5일 (목) 23:59 · 내일');
    expect(whenLabel({ ...item, ymd: '2026-03-09', time: '17:00' }, now)).toBe(
      '3월 9일 (월) 17:00',
    );
  });
  it('시각 미정이면 날짜만 말한다', () => {
    expect(whenLabel({ ...item, timeUnknown: true }, now)).toBe('3월 5일 (목) · 내일');
    expect(whenLabel({ ...item, timeUnknown: true }, now, false)).toBe('3월 5일 (목)');
  });
  it('칩이 옆에 있으면 꼬리표를 빼고 부른다', () => {
    expect(whenLabel(item, now, false)).toBe('3월 5일 (목) 23:59');
  });
  it('mark 구간을 나눈다', () => {
    expect(splitMark('가 (나) 다', '(나)')).toEqual(['가 ', '(나)', ' 다']);
    expect(splitMark('가나', '없음')).toEqual(['가나', '', '']);
    expect(splitMark('가나')).toEqual(['가나', '', '']);
  });
  it('확인 필요면 첫 옵션 문구가 바뀐다', () => {
    expect(reasonOptions(true)[0]?.label).toBe('대상이 아니에요');
    expect(reasonOptions(false)[0]?.label).toBe('수강하지 않아요');
    expect(reasonOptions(false)).toHaveLength(4);
  });
  it('CTA는 출처로 갈린다', () => {
    const video = { ...item, itemKind: 'video' } as DeadlineItem;
    expect(ctaLabel(video)).toBe('LMS에서 영상 보기');
    expect(ctaLabel(item)).toBe('LMS에서 열기');
    expect(ctaLabel({ ...item, source: '학과' })).toBe('학과 공지에서 확인하기');
  });
  it('사유는 DB 값으로 만들고 없으면 null', () => {
    const lms = { ...item, course: '회로이론', why: '' } as DeadlineItem;
    expect(whyLabel(lms)).toBe('회로이론 수강 중 · HY-ON 수강 목록 기준');
    expect(whyLabel({ ...lms, why: '출결 대상 아님' })).toBe(
      '회로이론 수강 중 · HY-ON 수강 목록 기준',
    );
    expect(whyLabel({ ...lms, course: undefined })).toBeNull();
    expect(whyLabel({ ...lms, why: '일반물리학 수강 중' })).toBe('일반물리학 수강 중');
    expect(whyLabel({ ...lms, source: '학과', why: '' })).toBeNull();
    expect(whyLabel({ ...lms, source: '학과', why: '재학생 대상 공지' })).toBe('재학생 대상 공지');
  });
  it('보조 줄은 출처와 영상 길이만', () => {
    expect(detailSub({ ...item, itemKind: 'video', minutes: 52 } as DeadlineItem)).toBe(
      'LMS · 영상 52분',
    );
    expect(detailSub({ ...item, source: '학과' } as DeadlineItem)).toBe('학과');
  });
  it('날짜 큰 줄 스타일은 자간 0이고 tabular-nums가 없다(11/10 자간)', () => {
    const s = textStyle('dateline');
    expect(s.letterSpacing).toBe(0);
    expect(s).not.toHaveProperty('fontVariant');
  });
});
