import { describe, expect, it } from 'vitest';
import {
  STUDENT_CAP_REPLY,
  STUDENT_WEEKLY_CAP_FINAL_REPLY,
  STUDENT_WEEKLY_CAP_REPLY,
  TESTER_PERIOD_ENDED_REPLY,
  WORKER_PAUSED_REPLY,
} from './usage';

describe('사용량 안내 템플릿 (D-593)', () => {
  it('주간 한도·기간 끝 문구는 정해진 글 그대로다', () => {
    expect(STUDENT_WEEKLY_CAP_REPLY).toBe('이번 주 사용량을 다 썼어요. 월요일 0시에 다시 열려요.');
    expect(STUDENT_WEEKLY_CAP_FINAL_REPLY).toBe(
      '이번 주 사용량을 다 썼어요. 체험 기간이 곧 끝나서 더 열리지 않아요.',
    );
    expect(TESTER_PERIOD_ENDED_REPLY).toBe('체험 기간이 끝났어요. 함께 써 주셔서 고마워요.');
  });

  it('기존 두 상수는 그대로다', () => {
    expect(STUDENT_CAP_REPLY).toBe('오늘 테스트 사용량을 다 썼어요. 밤 12시에 다시 열려요.');
    expect(WORKER_PAUSED_REPLY).toBe('지금 Labre가 잠시 쉬고 있어요. 곧 다시 열게요.');
  });
});
