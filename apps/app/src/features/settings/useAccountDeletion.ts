import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Settings } from 'react-native';
import { useData } from '../../data';
import { appleReauth } from '../auth/appleReauth';
import { useAuth } from '../auth/AuthContext';
import { deletionNotice } from '../auth/deletionNoticeStore';
import { useOnboarding } from '../onboarding/OnboardingContext';
import { usePlan } from '../plan/PlanContext';
import { useRecording } from '../recording/RecordingContext';
import { eraseVaultKey } from '../vault/vaultRuntime';
import {
  DELETION_ACCEPTED_TEXT,
  deletionFailText,
  runAccountDeletion,
  type AppleReauth,
} from './accountDeletion';
import { eraseDevice } from './deviceErase';

// 정적 접근이어야 Metro가 EXPO_PUBLIC_QA를 치환한다.
declare const process: { env: { EXPO_PUBLIC_QA?: string } };

// 로그인 세션이 없는 목 모드·QA 빌드의 가짜 재인증: 모양만 맞는 코드를 돌려준다. QA 전용 -qaDeleteCancel 1 은 재인증 취소를 흉내 낸다.
// 일반 Release 빌드는 세션이 필수(auth.required)라 이 길로 오지 않는다.
async function fakeReauth(): Promise<AppleReauth | null> {
  if (process.env.EXPO_PUBLIC_QA === '1' && String(Settings.get('qaDeleteCancel')) === '1') {
    return null;
  }
  return { user: 'qa-apple-user', code: 'qa-fake-apple-code-0000000000' };
}

/** 설정 › '내 데이터 모두 삭제'의 실행. run()이 true면 접수·로그아웃까지 끝난 것이다. */
export function useAccountDeletion() {
  const auth = useAuth();
  const data = useData();
  const rec = useRecording();
  const router = useRouter();
  const { reset: resetOnboarding } = useOnboarding();
  const { reset: resetPlan } = usePlan();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      const result = await runAccountDeletion({
        subject: () => (auth.appleSubject ? auth.appleSubject() : Promise.resolve(null)),
        reauth: auth.required ? appleReauth : fakeReauth,
        request: (code) => data.requestAccountDeletion(code),
        eraseDevice: async () => {
          await eraseDevice({
            recordings: rec.eraseAll,
            vaultKey: eraseVaultKey,
            appState: () => {
              resetPlan();
              resetOnboarding();
            },
          });
        },
        signOut: () => auth.signOut(),
      });
      if (result === 'accepted') {
        deletionNotice.set(DELETION_ACCEPTED_TEXT);
        // 로그인이 필요한 빌드는 로그아웃으로 로그인 화면만 남는다. 세션이 없는 모드는 온보딩 첫 화면으로 간다.
        if (!auth.required) router.replace('/onboarding');
        return true;
      }
      setError(deletionFailText(result));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { run, busy, error, clearError: () => setError(null) };
}
