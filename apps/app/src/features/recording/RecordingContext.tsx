import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  endSession,
  isRecording,
  markSession,
  pauseSession,
  startSession,
  tickSession,
  type Session,
} from './recordingModel';

type Value = {
  session: Session;
  start: () => void;
  end: () => void;
  togglePause: () => void;
  mark: () => void;
};

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환해 일반 번들에서 QA 장면을 뺀다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };
const initialSession: () => Session =
  process.env.EXPO_PUBLIC_QA === '1'
    ? (require('./qaRecordScene') as typeof import('./qaRecordScene')).readQaRecordScene
    : () => null;

const RecordingContext = createContext<Value | null>(null);

// 녹음 상태는 탭 화면 밖(루트)이 쥔다. 탭을 옮겨도 시계가 이어지고, 탭 바가 녹음 중 표시를 그린다.
export function RecordingProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(initialSession);
  const ticking = isRecording(session) && !session.paused;

  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setSession((s) => tickSession(s)), 1000);
    return () => clearInterval(id);
  }, [ticking]);

  const value = useMemo<Value>(
    () => ({
      session,
      start: () => setSession(startSession()),
      end: () => setSession(endSession()),
      togglePause: () => setSession((s) => pauseSession(s)),
      mark: () => setSession((s) => markSession(s)),
    }),
    [session],
  );
  return <RecordingContext.Provider value={value}>{children}</RecordingContext.Provider>;
}

export function useRecording(): Value {
  const v = useContext(RecordingContext);
  if (!v) throw new Error('useRecording은 RecordingProvider 안에서만 쓴다');
  return v;
}
