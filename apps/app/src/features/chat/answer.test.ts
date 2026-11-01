import { describe, expect, it } from 'vitest';
import { MockProvider } from '../../data/MockProvider';
import { answer, FALLBACK } from './answer';

const clock = { now: () => new Date('2026-03-04T11:12:00+09:00') };

describe('answer', () => {
  it('이번 주 남은 마감은 데이터에서 날짜를 만든다', async () => {
    const out = await answer('이번 주 남은 마감', new MockProvider(clock), clock);
    expect(out).toContain('3건');
    expect(out).toContain('3/5(목) 23:59 회로이론 1주차 강의 영상');
    expect(out).toContain('3/6(금) 17:00 수강정정 마감');
  });

  it('지난 마감은 남은 마감에서 뺀다', async () => {
    const late = { now: () => new Date('2026-03-06T20:00:00+09:00') };
    const out = await answer('이번 주 마감', new MockProvider(late), late);
    expect(out).not.toContain('회로이론');
    expect(out).toContain('2건');
  });

  it('다음 주 미리 보기', async () => {
    const out = await answer('다음 주 미리 보기', new MockProvider(clock), clock);
    expect(out).toContain('3/10(화) 10:30 일반물리학및실험2 1주차 실험');
  });

  it('다음이 MT보다 먼저 걸린다', async () => {
    const out = await answer('다음 MT', new MockProvider(clock), clock);
    expect(out).toContain('다음 주');
  });

  it('MT 공지가 없으면 없다고 답한다', async () => {
    const out = await answer('MT 신청은요?', new MockProvider(clock), clock);
    expect(out).toContain('아직 없어요');
  });

  it('엠티도 MT 규칙이다', async () => {
    const out = await answer('엠티 언제야', new MockProvider(clock), clock);
    expect(out).toContain('MT 신청');
  });

  it('과제·영상 키워드는 이번 주', async () => {
    const out = await answer('과제 뭐 있지', new MockProvider(clock), clock);
    expect(out).toContain('이번 주 남은');
  });

  it('그 외는 고정 문구', async () => {
    expect(await answer('안녕', new MockProvider(clock), clock)).toBe(FALLBACK);
  });
});
