// 라이브 뷰 주소의 앱 상태 전이. inactive(Face ID·권한 창·알림 센터)에서는 주소를 그대로 둔다.
export type LiveLifecycleEvent =
  'active' | 'inactive' | 'background' | 'unknown' | 'extension' | 'unmount';

export function liveLifecycle(
  prev: string,
  next: LiveLifecycleEvent,
): { discard: boolean; reload: boolean } {
  if (next === 'background' || next === 'unmount') return { discard: true, reload: false };
  return { discard: false, reload: next === 'active' && prev === 'background' };
}
