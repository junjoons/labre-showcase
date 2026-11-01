import { AppShell } from '../../components/AppShell';
import { CouncilTool } from '../../features/council/CouncilTool';

export default function CouncilPage() {
  return (
    <AppShell title="학생회">
      <CouncilTool />
    </AppShell>
  );
}
