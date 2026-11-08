// QA 빌드(EXPO_PUBLIC_QA=1) 전용 루틴 픽스처. 일반 번들에는 들어가지 않는다(_layout이 정적 분기로 require).
// 실제 학생 데이터 없음. 번호는 qaChatFixture의 routine 대화(r1·r2 카드)와 맞춘다.
import type { RoutineItem } from './types';

export const QA_ROUTINES: RoutineItem[] = [
  {
    seq: 1,
    title: '동아리 회의 알림',
    trigger_type: 'once',
    run_at: '2026-11-10T06:00:00Z',
    rrule: null,
    dtstart_local: null,
    event_offset: null,
    event_filter: null,
    action: { type: 'notify', content: 'custom', text: '동아리 회의 알림' },
    status: 'active',
    nextRunAt: '2026-11-10T06:00:00Z',
  },
  {
    seq: 2,
    title: '주간 마감 정리',
    trigger_type: 'recurring',
    run_at: null,
    rrule: 'FREQ=WEEKLY;BYDAY=MO',
    dtstart_local: '2026-11-09T09:00',
    event_offset: null,
    event_filter: null,
    action: { type: 'briefing', content: 'deadlines_week' },
    status: 'active',
    nextRunAt: '2026-11-16T00:00:00Z',
  },
  {
    seq: 3,
    title: '마감 당일 아침 알림',
    trigger_type: 'event',
    run_at: null,
    rrule: null,
    dtstart_local: null,
    event_offset: { day_offset: 0, time: '08:00' },
    event_filter: { item_types: ['all'] },
    action: { type: 'briefing', content: 'deadline_items' },
    status: 'paused',
    nextRunAt: null,
  },
];
