import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Linking } from 'react-native';
import { pushTarget, type PushPayload } from './route';

// 알림 탭(콜드 스타트 포함)을 해당 화면으로 연다. 외부 링크는 시스템 브라우저.
export function usePushLinks() {
  const router = useRouter();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    // 같은 응답(콜드 스타트 조회와 리스너)을 두 번 처리하지 않는다.
    const handle = (r: Notifications.NotificationResponse) => {
      const id = r.notification.request.identifier;
      if (handled.current === id) return;
      handled.current = id;
      const t = pushTarget(r.notification.request.content.data as PushPayload | undefined);
      if (!t) return;
      if (t.kind === 'external') void Linking.openURL(t.url);
      else router.push(t.href as never);
    };
    const last = Notifications.getLastNotificationResponse();
    if (last) handle(last);
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    return () => sub.remove();
  }, [router]);
}
