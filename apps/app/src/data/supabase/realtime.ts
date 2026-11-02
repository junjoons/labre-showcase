// task_steps Realtime 구독. supabase-js 없이 Phoenix 채널 프로토콜(v1 JSON)만 쓴다.

export interface TaskStep {
  id: number;
  taskId: string;
  action: string | null;
  target: string | null;
  result: string | null;
  screenshotId: string | null;
  createdAt: string;
}

export interface SocketLike {
  onopen: (() => void) | null;
  onmessage: ((e: { data: string }) => void) | null;
  onclose: (() => void) | null;
  send(data: string): void;
  close(): void;
}

export interface RealtimeDeps {
  url: string;
  anonKey: string;
  getToken: () => Promise<string | null>;
  openSocket?: (url: string) => SocketLike;
  /** 연결이 끊기면 호출한다. 재연결은 호출자가 구독을 다시 만든다. */
  onClose?: () => void;
}

export function toStep(row: Record<string, unknown>): TaskStep {
  return {
    id: Number(row.id),
    taskId: String(row.task_id),
    action: (row.action as string | null) ?? null,
    target: (row.target as string | null) ?? null,
    result: (row.result as string | null) ?? null,
    screenshotId: (row.screenshot_id as string | null) ?? null,
    createdAt: String(row.created_at),
  };
}

/** 작업 하나의 새 단계를 받는다. 돌려주는 함수가 구독 해제다. */
export function subscribeTaskSteps(
  deps: RealtimeDeps,
  taskId: string,
  onStep: (s: TaskStep) => void,
): () => void {
  const wsUrl = `${deps.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(deps.anonKey)}&vsn=1.0.0`;
  const socket = (deps.openSocket ?? ((u) => new WebSocket(u) as unknown as SocketLike))(wsUrl);
  const topic = `realtime:task_steps:${taskId}`;
  let ref = 0;
  let closed = false;
  const send = (event: string, payload: unknown) =>
    socket.send(JSON.stringify({ topic, event, payload, ref: String(++ref) }));

  socket.onopen = () => {
    void deps.getToken().then((token) => {
      if (closed) return;
      send('phx_join', {
        config: {
          postgres_changes: [
            {
              event: 'INSERT',
              schema: 'public',
              table: 'task_steps',
              filter: `task_id=eq.${taskId}`,
            },
          ],
        },
        access_token: token ?? deps.anonKey,
      });
    });
  };
  socket.onmessage = (e) => {
    let msg: {
      event?: string;
      payload?: { data?: { type?: string; record?: Record<string, unknown> } };
    };
    try {
      msg = JSON.parse(e.data);
    } catch {
      return;
    }
    const data = msg.payload?.data;
    if (msg.event === 'postgres_changes' && data?.type === 'INSERT' && data.record) {
      onStep(toStep(data.record));
    }
  };
  socket.onclose = () => {
    if (!closed) deps.onClose?.();
  };
  const heartbeat = setInterval(() => {
    socket.send(
      JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }),
    );
  }, 25000);

  return () => {
    closed = true;
    clearInterval(heartbeat);
    socket.close();
  };
}

export interface TableChange {
  table: string;
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  record: Record<string, unknown>;
}

/** 여러 표의 변경을 한 채널로 받는다. RLS가 내 행만 보낸다. 끊기면 onClose, 열리면 onOpen. */
export function subscribeTables(
  deps: RealtimeDeps & { onOpen?: () => void },
  tables: string[],
  onChange: (c: TableChange) => void,
): () => void {
  const wsUrl = `${deps.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(deps.anonKey)}&vsn=1.0.0`;
  const socket = (deps.openSocket ?? ((u) => new WebSocket(u) as unknown as SocketLike))(wsUrl);
  const topic = 'realtime:chat';
  let ref = 0;
  let closed = false;
  const send = (event: string, payload: unknown) =>
    socket.send(JSON.stringify({ topic, event, payload, ref: String(++ref) }));

  socket.onopen = () => {
    void deps.getToken().then((token) => {
      if (closed) return;
      send('phx_join', {
        config: {
          postgres_changes: tables.map((table) => ({ event: '*', schema: 'public', table })),
        },
        access_token: token ?? deps.anonKey,
      });
      deps.onOpen?.();
    });
  };
  socket.onmessage = (e) => {
    let msg: {
      event?: string;
      payload?: {
        data?: { type?: TableChange['type']; table?: string; record?: Record<string, unknown> };
      };
    };
    try {
      msg = JSON.parse(e.data);
    } catch {
      return;
    }
    const d = msg.payload?.data;
    if (msg.event === 'postgres_changes' && d?.type && d.table && d.record) {
      onChange({ table: d.table, type: d.type, record: d.record });
    }
  };
  socket.onclose = () => {
    if (!closed) deps.onClose?.();
  };
  const heartbeat = setInterval(() => {
    socket.send(
      JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }),
    );
  }, 25000);

  return () => {
    closed = true;
    clearInterval(heartbeat);
    socket.close();
  };
}
