import { liveHref } from '../live/liveAccess';

// 알림 payload -> 앱 경로. 홈을 거치지 않고 바로 연다(SCREENS §1).
export type PushPayload = { type?: unknown; id?: unknown; url?: unknown };

export type PushTarget = { kind: 'route'; href: string } | { kind: 'external'; url: string };

export function pushTarget(data: PushPayload | null | undefined): PushTarget | null {
  if (!data) return null;
  const id = typeof data.id === 'string' && /^[\w-]+$/.test(data.id) ? data.id : null;
  switch (data.type) {
    case 'deadline': // D-1, 확인 필요 -> S-08
    case 'check':
      return id ? { kind: 'route', href: `/deadline/${id}` } : null;
    case 'change': // 변경 -> S-05
      return { kind: 'route', href: '/' };
    case 'weekly': // 월요일 브리핑 -> S-07
      return { kind: 'route', href: '/briefing' };
    case 'test': // D-08 시험 푸시 -> 홈
      return { kind: 'route', href: '/' };
    case 'week': // 위젯 -> S-06
      return { kind: 'route', href: '/week' };
    case 'handoff': // 넘겨받기 -> 라이브 뷰
      return { kind: 'route', href: liveHref(id) };
    case 'approval': // 승인 -> 홈에서 그 작업의 승인 카드
      return { kind: 'route', href: id ? `/?task=${id}` : '/' };
    case 'link': {
      const url = typeof data.url === 'string' ? data.url : '';
      return /^https?:\/\//i.test(url) ? { kind: 'external', url } : null;
    }
    default:
      return null;
  }
}
