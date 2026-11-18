// 실제 어댑터: expo-audio(AVAudioRecorder), expo-file-system, expo-notifications. 실기기 없이는 돌려 볼 수 없어 시험하지 않는다
// (docs/UNVERIFIED.md D-214). 옵션 키는 expo-audio 58.0.12 src/RecordingConstants.ts·Audio.types.ts·ios/AudioRecords.swift와 대조했다.
import {
  AudioModule,
  AudioQuality,
  IOSOutputFormat,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type RecordingOptions,
} from 'expo-audio';
import { Directory, File, FileMode, Paths, UploadType } from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';
import type { BytesFs } from './chunks';
import type { FsPort } from './manifest';
import type { UploadPort } from './upload';
import type { RecEnv, RecorderPort, RecorderStatus } from './recordingController';
import type { InputInfo, RecSettings } from './recordingModel';

type NativeRecorder = InstanceType<typeof AudioModule.AudioRecorder>;

/**
 * AAC-LC 모노 .aac(ADTS 스트림: 앱이 죽어도 앞부분이 재생된다는 [2차] 관찰 expo/expo#14760), Documents/ExpoAudio/recording-<UUID>.aac.
 * fileName은 주지 않는다: 고정 이름이면 미디어 서비스 리셋 때 expo-audio가 같은 URL로 다시 prepare해(AVAudioRecorder
 * prepareToRecord는 있는 파일을 덮어쓴다) 지금 조각이 사라진다(ios/AudioRecorder.swift handleMediaServicesReset).
 * 녹음 id와 조각 파일은 manifest가 잇는다.
 * 잡음 제거·자동 음량·voiceChat·VAD는 걸지 않는다(expo-audio는 세션 모드 .default 고정).
 * expo-audio의 createRecordingOptions처럼 iOS 키를 위로 펼친 모양이 네이티브 생성자 인자다.
 */
function nativeOptions(s: RecSettings) {
  return {
    extension: s.extension,
    sampleRate: s.sampleRate,
    numberOfChannels: s.numberOfChannels,
    bitRate: s.bitRate,
    isMeteringEnabled: true,
    directory: 'document' as const,
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.MEDIUM,
    // 네이티브는 문자열 열거(BitRateStrategy: constant|…)를 받는데 TS 타입은 number로 적혀 있다.
    bitRateStrategy: 'constant' as unknown as number,
  };
}

/** prepareToRecordAsync는 JS 쪽에서 플랫폼 옵션을 펼치므로 RecordingOptions 모양으로 넘긴다. */
function recordingOptions(s: RecSettings): RecordingOptions {
  const { outputFormat, audioQuality, bitRateStrategy, ...common } = nativeOptions(s);
  return {
    ...common,
    ios: { outputFormat, audioQuality, bitRateStrategy },
    android: { outputFormat: 'aac_adts', audioEncoder: 'aac' },
    web: {},
  };
}

class ExpoRecorder implements RecorderPort {
  private r: NativeRecorder | null = null;
  private resetFns = new Set<() => void>();
  private sub: { remove(): void } | null = null;

  async prepare(settings: RecSettings) {
    if (!this.r) {
      this.r = new AudioModule.AudioRecorder(nativeOptions(settings) as Partial<RecordingOptions>);
      this.sub = this.r.addListener('recordingStatusUpdate', (st) => {
        if (st.mediaServicesDidReset) this.resetFns.forEach((f) => f());
      });
    }
    await this.r.prepareToRecordAsync(recordingOptions(settings));
  }
  /** file:///…/Documents/ExpoAudio/recording-<UUID>.aac → ExpoAudio/recording-<UUID>.aac(컨테이너 경로는 앱 업데이트 때 바뀐다). */
  file(): string | null {
    const uri = this.r?.uri;
    if (!uri) return null;
    const i = uri.indexOf('/Documents/');
    return i < 0 ? null : decodeURIComponent(uri.slice(i + '/Documents/'.length));
  }
  record() {
    this.r?.record();
  }
  pause() {
    this.r?.pause();
  }
  async stop() {
    await this.r?.stop();
  }
  status(): RecorderStatus {
    if (!this.r)
      return { isRecording: false, durationMillis: 0, fileSize: 0, mediaServicesDidReset: false };
    const st = this.r.getStatus();
    return {
      isRecording: st.isRecording,
      durationMillis: st.durationMillis,
      fileSize: st.fileSize,
      metering: st.metering,
      mediaServicesDidReset: st.mediaServicesDidReset,
    };
  }
  onMediaReset(cb: () => void) {
    this.resetFns.add(cb);
    return () => void this.resetFns.delete(cb);
  }
  inputs(): InputInfo[] {
    return this.r ? this.r.getAvailableInputs() : [];
  }
  async currentInput(): Promise<InputInfo | null> {
    return this.r ? this.r.getCurrentInput() : null;
  }
  setInput(uid: string) {
    this.r?.setInput(uid);
  }
  release() {
    this.sub?.remove();
    this.sub = null;
    this.r?.release();
    this.r = null;
  }
}

export const createExpoRecorder = (): RecorderPort => new ExpoRecorder();

export const nativeEnv: RecEnv = {
  requestPermission: async () => (await requestRecordingPermissionsAsync()).granted,
  setRecordingMode: () =>
    setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
      allowsBackgroundRecording: true,
    }),
  freeBytes: () => {
    try {
      return Paths.availableDiskSpace;
    } catch {
      return null;
    }
  },
  notify: (title, body) => {
    Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null }).catch(
      () => {},
    );
  },
  isForeground: () => AppState.currentState === 'active',
};

/** Documents 기준 상대 경로 파일 포트. */
export const documentFs: FsPort = {
  read: (rel) => {
    const f = new File(Paths.document, rel);
    return f.exists ? f.textSync() : null;
  },
  write: (rel, text) => {
    const f = new File(Paths.document, rel);
    if (!f.parentDirectory.exists) f.parentDirectory.create({ intermediates: true });
    f.writeSync(text);
  },
  move: (from, to) => {
    new File(Paths.document, from).moveSync(new File(Paths.document, to), { overwrite: true });
  },
  removeDir: (rel) => {
    const d = new Directory(Paths.document, rel);
    if (d.exists) d.delete();
  },
  dirs: (rel) => {
    const d = new Directory(Paths.document, rel);
    if (!d.exists) return [];
    return d
      .list()
      .filter((x): x is Directory => x instanceof Directory)
      .map((x) => x.name);
  },
};

/** Documents 기준 상대 경로 바이트 파일 포트. 조각 나누기는 FileHandle로 1MB씩 읽어 쓴다(파일 전체를 메모리에 올리지 않음). */
export const documentBytes: BytesFs = {
  size: (rel) => {
    const f = new File(Paths.document, rel);
    return f.exists ? (f.size ?? 0) : null;
  },
  open: (rel, mode) => {
    const f = new File(Paths.document, rel);
    if (mode === 'w') {
      if (!f.parentDirectory.exists) f.parentDirectory.create({ intermediates: true });
      f.create({ overwrite: true });
      return f.open(FileMode.WriteOnly);
    }
    return f.open(FileMode.ReadOnly);
  },
  move: (from, to) => {
    const dest = new File(Paths.document, to);
    if (!dest.parentDirectory.exists) dest.parentDirectory.create({ intermediates: true });
    new File(Paths.document, from).moveSync(dest, { overwrite: true });
  },
  remove: (rel) => {
    const d = new Directory(Paths.document, rel);
    if (d.exists) return d.delete();
    const f = new File(Paths.document, rel);
    if (f.exists) f.delete();
  },
};

/**
 * 조각 하나를 서명 URL로 PUT한다: expo-file-system UploadTask(파일 하나를 한 요청에, BINARY_CONTENT,
 * iOS 백그라운드 URLSession). 앱이 백그라운드이거나 종료된 동안 끝나는지는 실기기 확인 전이다(docs/UNVERIFIED.md D-216).
 */
export const nativePut: UploadPort = {
  put: async (rel, url, headers) => {
    const task = new File(Paths.document, rel).createUploadTask(url, {
      httpMethod: 'PUT',
      uploadType: UploadType.BINARY_CONTENT,
      headers,
      sessionType: 'background',
    });
    try {
      return (await task.uploadAsync()).status;
    } finally {
      task.release();
    }
  },
};
