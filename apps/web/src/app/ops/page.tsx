import { AppShell } from '../../components/AppShell';
import { OpsStatusTable, type OpsStatusRow } from '../../components/OpsStatusTable';
import { requireOperator } from './auth-stub';

// 목 데이터. 실제 상태 조회는 백엔드 연결 슬라이스에서 붙인다.
const MOCK_ROWS: OpsStatusRow[] = [
  {
    id: 's-1',
    kind: 'skill',
    name: '시간표 요약',
    lastSuccess: '2026-11-02 09:12',
    consecutiveFailures: 0,
  },
  {
    id: 's-2',
    kind: 'skill',
    name: '과제 알림',
    lastSuccess: '2026-11-01 22:40',
    consecutiveFailures: 3,
  },
  {
    id: 'c-1',
    kind: 'collector',
    name: '학교 공지 수집',
    lastSuccess: '2026-11-02 08:55',
    consecutiveFailures: 0,
  },
  {
    id: 'c-2',
    kind: 'collector',
    name: '급식표 수집',
    lastSuccess: '2026-10-30 07:01',
    consecutiveFailures: 5,
  },
];

export default function OpsPage() {
  requireOperator();
  return (
    <AppShell title="운영 상태">
      <OpsStatusTable rows={MOCK_ROWS} />
    </AppShell>
  );
}
