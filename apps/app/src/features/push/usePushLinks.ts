import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Linking } from 'react-native';
import { pushTarget, type PushPayload } from './route';

// 알림 탭(콜드 스타트 포함)을 해당 화면으로 연다. 외부 링크는 시스템 브라우저.
export function usePushLinks() {
  const router = useRouter();
  useEffect(() => {
    const handle = (data: PushPayload | undefined) => {
      const t = pushTarget(data);
      if (!t) return;
      if (t.kind === 'external') void Linking.openURL(t.url);
      else router.push(t.href as never);
    };
    const last = Notifications.getLastNotificationResponse();
    if (last) handle(last.notification.request.content.data as PushPayload);
    const sub = Notifications.addNotificationResponseReceivedListener((r) =>
      handle(r.notification.request.content.data as PushPayload),
    );
    return () => sub.remove();
  }, [router]);
}
