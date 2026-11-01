export type OpsStatusRow = {
  id: string;
  kind: 'skill' | 'collector';
  name: string;
  lastSuccess: string;
  consecutiveFailures: number;
};

export function OpsStatusTable({ rows }: { rows: OpsStatusRow[] }) {
  return (
    <section
      style={{
        background: 'var(--surface)',
        borderRadius: 14,
        boxShadow: 'var(--shadow-card)',
        overflow: 'hidden',
      }}
    >
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
        <thead>
          <tr style={{ color: 'var(--fg2)', fontSize: 13, fontWeight: 600, textAlign: 'left' }}>
            <th style={{ padding: '14px 16px' }}>구분</th>
            <th style={{ padding: '14px 16px' }}>이름</th>
            <th style={{ padding: '14px 16px' }}>마지막 성공</th>
            <th style={{ padding: '14px 16px', textAlign: 'right' }}>실패 연속</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const failing = row.consecutiveFailures > 0;
            return (
              <tr key={row.id} style={{ borderTop: '1px solid var(--sep)', minHeight: 52 }}>
                <td style={{ padding: '14px 16px', color: 'var(--fg2)' }}>
                  {row.kind === 'skill' ? '스킬' : '수집기'}
                </td>
                <td style={{ padding: '14px 16px', color: 'var(--fg)', fontWeight: 600 }}>
                  {row.name}
                </td>
                <td style={{ padding: '14px 16px', color: 'var(--fg2)' }}>{row.lastSuccess}</td>
                <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      minWidth: 28,
                      padding: '2px 8px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      color: failing ? 'var(--dd-fg)' : 'var(--accent-text)',
                      background: failing ? 'var(--dd-bg)' : 'var(--accent-soft)',
                    }}
                  >
                    {row.consecutiveFailures}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
