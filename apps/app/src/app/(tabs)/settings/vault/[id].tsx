import { useLocalSearchParams } from 'expo-router';
import { AccountDetailContainer } from '../../../../features/vault/AccountsContainer';

// 연결된 계정 상세: 항목 id 또는 연결 전 목록 사이트 'new-<키>'(D-619).
export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AccountDetailContainer id={id} />;
}
