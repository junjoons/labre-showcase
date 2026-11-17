// QA 빌드(EXPO_PUBLIC_QA=1) 전용. 일반 번들에는 들어가지 않는다(RecordingContext가 정적 분기로 require).
// QA는 녹음기 없이 장면을 연다: 가짜 녹음기·메모리 파일·권한 허용. 멈추면 조각 파일에 가짜 바이트를 써서 목 올리기가 돈다.
// launch arg `-qaRecordScene idle|recording`: 녹음 탭의 대기·녹음 중 상태를 탭 없이 연다(idle은 기본값과 같다).
// `-qaRoute /record-done -qaRecordScene done`(done은 기본값)은 목의 정리 끝난 녹음의 S-10을, `-qaRecordScene transcribing`은 받아쓰는 중(42%) 녹음의 S-10을 연다(RecordDoneScreen).
import { Settings } from 'react-native';
import { memoryBytes } from './chunks';
import { memoryFs } from './manifest';
import { FakeRecorder, RecordingController } from './recordingController';
import { newRecordingId } from './recordingModel';
import { REC_CONSENT } from './recConsent';
import type { RecRuntime } from './RecordingContext';

export function createQaRuntime(): RecRuntime {
  let last: FakeRecorder | null = null;
  const fs = memoryFs();
  const bytes = memoryBytes();
  const c = new RecordingController({
    createRecorder: () =>
      (last = new FakeRecorder(Date.now, {
        current: { name: 'iPhone 마이크', type: 'MicrophoneBuiltIn', uid: 'b' },
        // 1초에 10바이트(작게): 조각 나누기·올리기 흐름만 본다
        onStop: (file, ms) =>
          void bytes.files.set(file, new Uint8Array(Math.max(1, Math.floor(ms / 100)))),
      })),
    env: {
      requestPermission: async () => true,
      setRecordingMode: async () => {},
      freeBytes: () => null,
      notify: () => {},
      isForeground: () => true,
    },
    fs,
    now: Date.now,
    newId: () => newRecordingId(),
  });
  if (Settings.get('qaRecordScene') === 'recording') {
    // 41:12 경과, 38:05에 직접 표시 한 번(시안 Recording 장면)
    const consent = { version: REC_CONSENT.version, agreed_at: new Date().toISOString() };
    void c.start(consent).then(() => {
      last?.seed((38 * 60 + 5) * 1000);
      c.mark();
      last?.seed((41 * 60 + 12) * 1000);
      c.poll(true);
    });
  }
  return { controller: c, fs, bytes };
}
