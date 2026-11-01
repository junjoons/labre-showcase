// 라이브 뷰 순수 로직. 목 단계라 URL은 로컬 HTML이고 값은 항상 가려진다.
export type LiveMode = 'watch' | 'mine';

export const nextMode = (m: LiveMode): LiveMode => (m === 'watch' ? 'mine' : 'watch');
export const webviewTouchable = (m: LiveMode): boolean => m === 'mine';
export const agentRunning = (m: LiveMode): boolean => m === 'watch';

export const MOCK_LIVE_HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:-apple-system,sans-serif;padding:24px">
<h3>HY-ON 로그인 (목)</h3>
<p>아이디</p><input value="••••••••" style="width:100%;font-size:16px;padding:8px">
<p>비밀번호</p><input type="password" value="••••••••" style="width:100%;font-size:16px;padding:8px">
</body></html>`;
