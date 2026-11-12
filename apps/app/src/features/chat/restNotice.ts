import type { ServiceStatus } from '../../data/types';

export const REST_LINE = 'Labre가 잠시 쉬고 있어요. 보낸 메시지는 다시 열리면 답할게요.';
export const REST_POLL_MS = 60_000;

/** 워커가 꺼졌거나 일시정지면 쉬는 중. */
export function isResting(s: ServiceStatus): boolean {
  return !s.online || s.paused;
}

/** 읽기 실패는 쉬는 중이 아니다(오탐 방지). */
export async function readResting(read: () => Promise<ServiceStatus>): Promise<boolean> {
  try {
    return isResting(await read());
  } catch {
    return false;
  }
}
