import { describe, expect, it } from 'vitest';
import { buildLive, type LiveInput } from './liveModel';

const snap = (over: Partial<LiveInput> = {}): LiveInput => ({
  messages: [],
  tasks: [],
  approvals: [],
  ...over,
});
const row = (
  id: string,
  direction: 'in' | 'out',
  body: string,
  created_at: string,
  card_ref: string | null = null,
  card: unknown = null,
) => ({ id, direction, body, card, card_ref, created_at });

describe('D-639: 결과 카드 비표시', () => {
  it('끝난 작업의 결과 행은 항목을 만들지 않고 이어진 Labre 말풍선은 그대로다', () => {
    const items = buildLive(
      snap({
        tasks: [{ id: 't1', goal: '신청', status: 'done', created_at: '2026-03-04T01:00:00Z' }],
        messages: [
          row('m1', 'out', '맡기신 일을 마쳤어요.', '2026-03-04T01:00:09Z', 'result:t1'),
          row('m2', 'out', '더 필요하면 말해 주세요.', '2026-03-04T01:00:30Z'),
        ],
      }),
    );
    expect(items).toEqual([{ id: 'm2', kind: 'labre', text: '더 필요하면 말해 주세요.' }]);
    expect(items.some((i) => i.kind === 'result')).toBe(false);
  });

  it('결과 행이 없는 끝난 작업도 지어낸 완료 줄이 없다', () => {
    const items = buildLive(
      snap({
        tasks: [{ id: 't1', goal: '신청', status: 'done', created_at: '2026-03-04T01:00:00Z' }],
      }),
    );
    expect(JSON.stringify(items)).not.toContain('마쳤어요');
    expect(items).toEqual([]);
  });

  it('실패 작업도 지어낸 실패 줄이 없다', () => {
    const items = buildLive(
      snap({
        tasks: [{ id: 't1', goal: '조회', status: 'failed', created_at: '2026-03-04T01:00:00Z' }],
      }),
    );
    expect(JSON.stringify(items)).not.toContain('끝내지 못했어요');
    expect(items).toEqual([]);
  });

  it('실패 결과 행 본문도 목록에 없다', () => {
    const items = buildLive(
      snap({
        tasks: [{ id: 't1', goal: '조회', status: 'failed', created_at: '2026-03-04T01:00:00Z' }],
        messages: [
          row(
            'm1',
            'out',
            '한양대 계정이 두 개로 보여요. 어느 쪽인지 알려 주세요.',
            '2026-03-04T01:00:09Z',
            'result:t1',
          ),
        ],
      }),
    );
    expect(items).toEqual([]);
  });

  it('제출 확인 카드·수업 카드·돌고 있는 작업 줄은 그대로 있다', () => {
    const REC = '11111111-1111-4111-8111-111111111111';
    const items = buildLive(
      snap({
        tasks: [{ id: 't2', goal: '조회', status: 'running', created_at: '2026-03-04T01:05:00Z' }],
        messages: [
          row('m1', 'out', '정리했어요.', '2026-03-04T01:00:00Z', `lecture:${REC}`),
          row('m2', 'out', '냈어요.', '2026-03-04T01:01:00Z', null, {
            submissions: [
              {
                item_id: 'sub-1',
                title: '회로이론 과제 3',
                course: '회로이론',
                due_at: '2026-12-08T14:59:00Z',
                submitted: true,
                submitted_at: '2026-12-07T12:30:00Z',
              },
            ],
          }),
        ],
      }),
    );
    const kinds = items.map((i) => i.kind);
    expect(kinds).toContain('lecture');
    expect(kinds).toContain('task');
    expect(kinds).toContain('submissions');
    expect(kinds).toContain('labre');
  });
});
