import type { ReactNode } from 'react';

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--grouped)' }}>
      <header
        style={{
          minHeight: 56,
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          background: 'var(--surface)',
          borderBottom: '1px solid var(--sep)',
        }}
      >
        <strong style={{ fontSize: 17, fontWeight: 700, color: 'var(--fg)' }}>Labre</strong>
        <span style={{ marginLeft: 12, fontSize: 14, color: 'var(--fg2)' }}>{title}</span>
      </header>
      <main
        style={{
          maxWidth: 1440,
          margin: '0 auto',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        {children}
      </main>
    </div>
  );
}
