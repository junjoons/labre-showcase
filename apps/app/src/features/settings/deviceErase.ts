// 계정 삭제가 접수된 뒤 이 폰에서 지우는 것들. 하나가 실패해도 나머지는 계속 지운다.
// 로그인 세션(키체인)은 이어서 하는 로그아웃이 지운다.
export interface DeviceErasePorts {
  /** 녹음 파일과 manifest */
  recordings: () => Promise<void>;
  /** 금고 마스터 키 */
  vaultKey: () => Promise<void>;
  /** 온보딩 완료 표시 등 이 폰의 사용 상태 */
  appState: () => void | Promise<void>;
}

/** 못 지운 항목 이름을 돌려준다. 빈 배열이면 모두 지웠다. */
export async function eraseDevice(p: DeviceErasePorts): Promise<string[]> {
  const failed: string[] = [];
  for (const [name, run] of Object.entries(p) as [string, () => void | Promise<void>][]) {
    try {
      await run();
    } catch {
      failed.push(name);
    }
  }
  return failed;
}
