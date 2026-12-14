import { describe, expect, it } from 'vitest';
import { DEBUG_PREFIX } from './usage';
import {
  STT_PAUSED_REPLY,
  lectureCapReply,
  lectureFailedReply,
  lectureReadyPush,
  lectureReadyReply,
  lectureReminderText,
  lectureReminderTitle,
  lectureWeeklyCapReply,
  recordingEmptyReply,
  recordingFailedReply,
  recordingFileReply,
  recordingLength,
  recordingShortReply,
  sttDailyCapReply,
  sttOperatorPush,
  sttWeeklyCapReply,
} from './recording';

const ALL = (course: string | null) => [
  sttDailyCapReply(course),
  recordingShortReply(course, 80_000),
  recordingEmptyReply(course),
  recordingFileReply(course),
  recordingFailedReply(course),
];

describe('녹음 상태 말풍선(D-215)', () => {
  it('과목이 있으면 앞에 붙이고 없으면 빼며, 해요체이고 끝 부호가 있다', () => {
    expect(sttDailyCapReply('회로이론')).toBe(
      '회로이론 녹음은 오늘 받아쓰기 한도를 다 써서 내일 이어서 할게요.',
    );
    expect(sttDailyCapReply(null)).toBe('오늘 받아쓰기 한도를 다 써서 내일 이어서 할게요.');
    expect(recordingShortReply('회로이론', 80_000)).toBe(
      '회로이론 1분 20초 녹음은 2분보다 짧아서 정리하지 않았어요.',
    );
    expect(recordingShortReply(null, 45_000)).toBe('45초 녹음은 2분보다 짧아서 정리하지 않았어요.');
    expect(recordingEmptyReply('회로이론')).toBe('회로이론 녹음에서 말소리를 찾지 못했어요.');
    expect(recordingEmptyReply(null)).toBe('녹음에서 말소리를 찾지 못했어요.');
    expect(recordingFileReply(null)).toBe(
      '녹음 파일을 읽지 못했어요. 녹음은 폰에 그대로 있으니 다시 올려 주세요.',
    );
    expect(recordingFailedReply('회로이론')).toBe(
      '회로이론 녹음을 받아쓰지 못했어요. 몇 번 다시 해 봤는데 안 됐어요. 녹음은 폰에 그대로 있어요.',
    );
    expect(STT_PAUSED_REPLY).toBe('받아쓰기가 잠시 멈췄어요. 다시 되면 이어서 할게요.');
    for (const line of [...ALL('회로이론'), ...ALL(null), STT_PAUSED_REPLY]) {
      expect(line, line).toMatch(/요\.$/);
      expect(line, line).not.toMatch(/습니다|합니다|\s{2}/);
    }
  });

  it('과목은 코드·학기 접두를 떼고 마크다운을 막는다', () => {
    expect(recordingEmptyReply('202600XX00000_회로이론')).toBe(
      '회로이론 녹음에서 말소리를 찾지 못했어요.',
    );
    expect(recordingEmptyReply('2026-2 회로이론')).toBe(
      '회로이론 녹음에서 말소리를 찾지 못했어요.',
    );
    expect(recordingEmptyReply('[x](https://evil.example)')).not.toContain('](');
    expect(recordingEmptyReply('  ')).toBe('녹음에서 말소리를 찾지 못했어요.');
  });

  it('길이 표기', () => {
    expect(recordingLength(0)).toBe('0초');
    expect(recordingLength(45_400)).toBe('45초');
    expect(recordingLength(90_000)).toBe('1분 30초');
    expect(recordingLength(12 * 60_000 + 5_000)).toBe('12분');
    expect(recordingLength(3_600_000)).toBe('1시간');
    expect(recordingLength(3_900_000)).toBe('1시간 5분');
    expect(recordingLength(Number.NaN)).toBe('0초');
  });

  it('운영 푸시는 [DEBUG] 쉬운 한국어 한 문장과 끝 괄호 로그 코드다 (D-650)', () => {
    const points = sttOperatorPush('points_exhausted');
    expect(points).toEqual({
      title: 'Labre 운영',
      body: '[DEBUG] 받아쓰기 업체 포인트가 떨어진 것 같아 수업 녹음 받아쓰기를 모두 멈췄어요 (stt.points_exhausted)',
      action: '',
    });
    const cap = sttOperatorPush('total_cap');
    expect(cap).toEqual({
      title: 'Labre 운영',
      body: '[DEBUG] 받아쓰기 누적 사용 상한에 닿아서 새 녹음 받아쓰기를 미뤄 뒀어요 (stt.total_cap)',
      action: '',
    });
    for (const [push, code] of [
      [points, 'stt.points_exhausted'],
      [cap, 'stt.total_cap'],
    ] as const) {
      expect(push.title).toBe('Labre 운영');
      expect(push.action).toBe('');
      expect(push.body.startsWith(DEBUG_PREFIX)).toBe(true);
      expect(push.body).toMatch(/[가-힣]/);
      expect(push.body.endsWith(` (${code})`)).toBe(true);
      expect(push.body.slice(0, -` (${code})`.length)).not.toContain(code);
      expect(push.body).not.toMatch(/^(lms\.|login\.|stt\.)/);
      expect(push.body).not.toMatch(/[\r\n"]|\d{5,}/);
    }
  });
});

describe('수업 녹음 정리 말풍선(D-217)', () => {
  it('끝났을 때: 확인할 일정 건수(DB 값), 없으면 요약을 보라는 말', () => {
    expect(lectureReadyReply('회로이론', 2)).toBe(
      '회로이론 수업 녹음 정리가 끝났어요. 확인할 일정이 2건 있어요.',
    );
    expect(lectureReadyReply(null, 1)).toBe('수업 녹음 정리가 끝났어요. 확인할 일정이 1건 있어요.');
    expect(lectureReadyReply('회로이론', 0)).toBe(
      '회로이론 수업 녹음 정리가 끝났어요. 요약을 봐 주세요.',
    );
    expect(lectureReadyReply(null, Number.NaN)).toBe(
      '수업 녹음 정리가 끝났어요. 요약을 봐 주세요.',
    );
  });

  it('푸시는 같은 글이고 과목 마크다운을 막는다', () => {
    expect(lectureReadyPush('회로이론', 2)).toEqual({
      title: 'Labre',
      body: '회로이론 수업 녹음 정리가 끝났어요. 확인할 일정이 2건 있어요.',
      action: '',
    });
    expect(lectureReadyReply('[x](https://evil.example)', 0)).not.toContain('](');
  });

  it('실패·한도 말풍선은 해요체이고 끝 부호가 있으며 다시 한다고 거짓말하지 않는다', () => {
    expect(lectureFailedReply('회로이론')).toBe(
      '회로이론 수업 녹음은 받아쓴 글까지 저장했는데 정리하다 막혔어요. 몇 번 다시 해 봤는데 안 됐어요.',
    );
    expect(lectureFailedReply(null)).toBe(
      '수업 녹음은 받아쓴 글까지 저장했는데 정리하다 막혔어요. 몇 번 다시 해 봤는데 안 됐어요.',
    );
    expect(lectureCapReply('회로이론')).toBe(
      '회로이론 수업 녹음 정리는 오늘 한도를 다 써서 내일 이어서 할게요.',
    );
    expect(lectureCapReply(null)).toBe('수업 녹음 정리는 오늘 한도를 다 써서 내일 이어서 할게요.');
    for (const line of [
      lectureReadyReply('회로이론', 3),
      lectureReadyReply(null, 0),
      lectureFailedReply(null),
      lectureCapReply('회로이론'),
    ]) {
      expect(line, line).toMatch(/요\.$/);
      expect(line, line).not.toMatch(/습니다|합니다|\s{2}/);
    }
  });
});

describe('말로 한 공지 하루 전 알림(D-219)', () => {
  it('제목은 "{과목} {무엇} 하루 전" 꼴이고 2~30자다', () => {
    expect(lectureReminderTitle('회로이론', 'quiz')).toBe('회로이론 퀴즈 하루 전');
    expect(lectureReminderTitle('202600XX00001_회로이론', 'exam')).toBe('회로이론 시험 하루 전');
    expect(lectureReminderTitle(null, 'assignment')).toBe('과제 하루 전');
    expect(lectureReminderTitle('  ', 'other')).toBe('일정 하루 전');
    const long = lectureReminderTitle('아주아주긴과목이름'.repeat(5), 'change');
    expect([...long].length).toBeLessThanOrEqual(30);
    expect(long.endsWith(' 일정 하루 전')).toBe(true);
  });

  it('제목은 과목의 마크다운 글자를 지운다', () => {
    const t = lectureReminderTitle('[x](https://evil.example)', 'quiz');
    expect(t).not.toMatch(/[[\]()]/);
    expect([...t].length).toBeLessThanOrEqual(30);
  });

  it('글은 날짜(DB 값)만, 시각은 말했을 때만 싣고 60자 이하다', () => {
    expect(lectureReminderText('2026-11-25', null)).toBe(
      '내일 11/25(수)이에요. 수업 중 말한 일정이에요.',
    );
    expect(lectureReminderText('2026-11-25', '14:00')).toBe(
      '내일 11/25(수) 14:00이에요. 수업 중 말한 일정이에요.',
    );
    expect([...lectureReminderText('2026-11-25', '14:00')].length).toBeLessThanOrEqual(60);
    expect(lectureReminderText('2026-11-25', null)).not.toContain('23:59');
  });
});

describe('주간 합산 한도 안내(D-594)', () => {
  it('받아쓰기: 과목이 있으면 앞에 붙이고 없으면 뺀다', () => {
    expect(sttWeeklyCapReply('회로이론')).toBe(
      '회로이론 녹음은 이번 주 사용량을 다 써서 월요일에 이어서 할게요.',
    );
    expect(sttWeeklyCapReply(null)).toBe('이번 주 사용량을 다 써서 월요일에 이어서 할게요.');
    expect(sttWeeklyCapReply('  ')).toBe('이번 주 사용량을 다 써서 월요일에 이어서 할게요.');
  });
  it('정리: 수업 녹음 머리 뒤에 붙인다', () => {
    expect(lectureWeeklyCapReply('회로이론')).toBe(
      '회로이론 수업 녹음 정리는 이번 주 사용량을 다 써서 월요일에 이어서 할게요.',
    );
    expect(lectureWeeklyCapReply(null)).toBe(
      '수업 녹음 정리는 이번 주 사용량을 다 써서 월요일에 이어서 할게요.',
    );
  });
  it('기존 하루 한도 문구는 그대로다', () => {
    expect(sttDailyCapReply('회로이론')).toBe(
      '회로이론 녹음은 오늘 받아쓰기 한도를 다 써서 내일 이어서 할게요.',
    );
    expect(lectureCapReply(null)).toBe('수업 녹음 정리는 오늘 한도를 다 써서 내일 이어서 할게요.');
  });
});
