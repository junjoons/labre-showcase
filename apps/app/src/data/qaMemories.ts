// QA 빌드(EXPO_PUBLIC_QA=1) 전용 기억 픽스처. 일반 번들에는 들어가지 않는다(_layout이 정적 분기로 require).
// 실제 학생 데이터 없음. 번호는 qaChatFixture의 memory 대화(m1·m2 칩)와 맞춘다.
import type { MemoryOverview } from './types';

export const QA_MEMORIES: MemoryOverview = {
  items: [
    {
      seq: 1,
      evidenceQuote: '답변이 너무 길어. 세 줄 안으로 해줘',
      kind: 'rule',
      body: '답은 세 줄 안으로 짧게',
      scope: 'global',
      source: 'explicit',
      createdAt: '2026-11-09T01:00:00Z',
    },
    {
      seq: 2,
      evidenceQuote: '이모지 좀 빼줘',
      kind: 'dislike',
      body: '이모지는 쓰지 않기',
      scope: 'global',
      source: 'explicit',
      createdAt: '2026-11-08T05:00:00Z',
    },
    {
      seq: 3,
      evidenceQuote: '마감은 날짜 순으로 보여줘',
      kind: 'like',
      body: '마감은 날짜 순으로 보여주기',
      scope: 'global',
      source: 'correction',
      createdAt: '2026-11-06T03:00:00Z',
    },
    {
      seq: 4,
      kind: 'rule',
      body: '영상 항목은 길이도 같이 알려주기',
      scope: 'course:회로이론',
      source: 'explicit',
      createdAt: '2026-11-05T02:00:00Z',
    },
    {
      seq: 5,
      evidenceQuote: '금요일 오전엔 수업 없어',
      kind: 'pattern',
      body: '금요일 오전에는 수업이 없어요',
      scope: 'global',
      source: 'explicit',
      createdAt: '2026-11-04T02:00:00Z',
    },
    {
      seq: 6,
      kind: 'entity',
      body: '스터디는 도서관 3층에서 해요',
      scope: 'global',
      source: 'explicit',
      createdAt: '2026-11-03T02:00:00Z',
    },
  ],
  settings: { deadlineLine: '[{course}] {title} · {due}', replyTone: 'banmal' },
};
