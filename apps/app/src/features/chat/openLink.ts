import { Linking } from 'react-native';
import { safeHref } from './markdown';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환한다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };

let lastOpened: string | null = null;
const listeners = new Set<() => void>();

/** QA 빌드 시험 훅: 마지막으로 연 주소(열기 대신 남긴다). 일반 빌드에서는 항상 null. */
export const subscribeLastOpened = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const getLastOpened = () => lastOpened;

/**
 * 말풍선 링크를 연다. 만들 때 한 번 걸렀지만 열기 직전에 다시 확인한다.
 * 여는 곳은 Safari(D-195 결정: 학생이 Safari에 로그인해 둔 LMS가 그대로 열린다).
 * QA 빌드는 Safari를 띄우는 대신 주소를 남겨 XCUITest가 읽는다.
 */
export function openLink(raw: string): void {
  const href = safeHref(raw);
  if (!href) return;
  if (process.env.EXPO_PUBLIC_QA === '1') {
    lastOpened = href;
    listeners.forEach((fn) => fn());
    return;
  }
  void Linking.openURL(href);
}
