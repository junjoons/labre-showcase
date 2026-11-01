import { AppShell } from '../../components/AppShell';
import { ReviewTool } from '../../features/review/ReviewTool';
import { MOCK_REVIEW } from '../../features/review/mock-items';
import { requireOperator } from '../ops/auth-stub';

export default function ReviewPage() {
  requireOperator();
  return (
    <AppShell title="검수">
      <ReviewTool entries={MOCK_REVIEW} />
    </AppShell>
  );
}
