'use client';

import { useEffect, useReducer, type CSSProperties, type ReactNode } from 'react';
import type { ReviewEntry } from './mock-items';
import {
  confidenceBand,
  initReview,
  keyToAction,
  reduceReview,
  select,
  undo,
  type ReviewAction,
  type ReviewState,
  type ReviewStatus,
} from './review-logic';

const STATUS_LABEL: Record<ReviewStatus, string> = {
  pending: '대기',
  approved: '승인됨',
  editedApproved: '수정 후 승인됨',
  discarded: '폐기됨',
};
const BAND_LABEL = { low: '낮음', mid: '보통', high: '높음' } as const;
const BAND_BG = { low: 'var(--chk-bg)', mid: 'var(--fill)', high: 'var(--accent-soft)' } as const;

type Msg = ReviewAction | 'undo' | { select: string };

function reducer(state: ReviewState, msg: Msg): ReviewState {
  if (msg === 'undo') return undo(state);
  if (typeof msg === 'object') return select(state, msg.select);
  return reduceReview(state, msg);
}

const panel: CSSProperties = {
  background: 'var(--surface)',
  border: '1px solid var(--sep)',
  borderRadius: 12,
  padding: 16,
  overflow: 'auto',
  minHeight: 0,
};
const label: CSSProperties = { fontSize: 12, color: 'var(--fg3)', marginTop: 12 };
const field: CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  padding: 8,
  border: '1px solid var(--sep)',
  borderRadius: 8,
  background: 'var(--surface2)',
  color: 'var(--fg)',
  font: 'inherit',
};
const chip: CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: 999,
  background: 'var(--fill)',
  fontSize: 12,
};
const btn: CSSProperties = {
  padding: '8px 14px',
  borderRadius: 8,
  border: '1px solid var(--sep)',
  background: 'var(--surface)',
  color: 'var(--fg)',
  font: 'inherit',
  cursor: 'pointer',
};

function Field({ name, children }: { name: string; children: ReactNode }) {
  return (
    <label style={{ display: 'block' }}>
      <div style={label}>{name}</div>
      {children}
    </label>
  );
}

export function ReviewTool({ entries }: { entries: ReviewEntry[] }) {
  const [state, dispatch] = useReducer(reducer, entries, (e) => initReview(e));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = keyToAction({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        target: e.target as HTMLElement | null,
      });
      if (action) dispatch(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const byId = new Map(entries.map((e) => [e.id, e]));
  const current = state.currentId ? byId.get(state.currentId) : undefined;
  const currentStatus = current ? state.statuses[current.id] : undefined;
  const pendingCount = Object.values(state.statuses).filter((s) => s === 'pending').length;

  if (!current) return <p>검수할 항목이 없어요.</p>;

  return (
    <section
      aria-label="검수 작업 영역. 입력 칸 밖에서 A 승인, E 수정 후 승인, D 폐기, J 다음, K 이전"
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      <div style={{ fontSize: 14, color: 'var(--fg2)' }}>
        <strong style={{ color: 'var(--fg)' }}>검수</strong> · 대기 {pendingCount}건
        <span style={{ ...chip, marginLeft: 8 }}>운영자</span>
      </div>

      <div style={{ display: 'flex', gap: 12, height: 640 }}>
        <nav aria-label="대기열" style={{ ...panel, flex: '0 0 270px' }}>
          <strong>대기열</strong>{' '}
          <span style={{ fontSize: 12, color: 'var(--fg3)' }}>확신도 낮은 순</span>
          <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0 }}>
            {state.order.map((id) => {
              const e = byId.get(id);
              if (!e) return null;
              const band = confidenceBand(e.confidence);
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => dispatch({ select: id })}
                    aria-current={id === current.id}
                    style={{
                      ...btn,
                      width: '100%',
                      textAlign: 'left',
                      marginBottom: 6,
                      borderColor: id === current.id ? 'var(--accent)' : 'var(--sep)',
                    }}
                  >
                    <span style={chip}>{e.source}</span>{' '}
                    <span style={{ ...chip, background: BAND_BG[band] }}>
                      {e.confidence.toFixed(2)} · {BAND_LABEL[band]}
                    </span>{' '}
                    <span style={{ fontSize: 12, color: 'var(--fg2)' }}>
                      {STATUS_LABEL[state.statuses[id] ?? 'pending']}
                    </span>
                    <div style={{ fontSize: 13, marginTop: 4 }}>{e.title}</div>
                  </button>
                </li>
              );
            })}
          </ul>
          <p style={{ fontSize: 12, color: 'var(--fg3)' }}>
            외 9건 · 확신도 0.85 이상은 묶어서 승인할 수 있어요
          </p>
        </nav>

        <article aria-label="원문" style={{ ...panel, flex: '0 0 440px' }}>
          <strong>원문</strong>
          <div style={{ marginTop: 8, fontSize: 13, color: 'var(--fg2)' }}>
            <span style={chip}>{current.source}</span> {current.postedAt}{' '}
            {current.url ? (
              <a href={current.url} target="_blank" rel="noreferrer noopener">
                원문 열기
              </a>
            ) : (
              <span>원문 링크 없음 · 들은 문장과 시각만 보관</span>
            )}
          </div>
          <h2 style={{ fontSize: 16 }}>{current.title}</h2>
          <div style={{ fontSize: 12 }}>
            <mark style={{ background: 'var(--dd-bg)', color: 'var(--dd-fg)' }}>기한 문장</mark>{' '}
            <mark style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}>
              대상 문장
            </mark>
          </div>
          <p style={{ lineHeight: 1.7 }}>
            <Highlighted entry={current} />
          </p>
          {current.attachmentNote ? (
            <p style={{ fontSize: 12, color: 'var(--fg3)' }}>{current.attachmentNote}</p>
          ) : null}
        </article>

        <aside aria-label="추출 결과" style={{ ...panel, flex: '0 0 420px' }}>
          <strong>추출 결과</strong>{' '}
          <span style={{ fontSize: 12, color: 'var(--fg3)' }}>AI 추출 · 운영자 확인 전</span>
          <div key={current.id}>
            <Field name="제목">
              <input style={field} defaultValue={current.title} />
            </Field>
            <Field name="분류">
              <select style={field} defaultValue={current.category}>
                {['P1 놓치면 손해', '변경', 'P2 준비 필요', 'P3 선택 일정', '보내지 않음'].map(
                  (c) => (
                    <option key={c}>{c}</option>
                  ),
                )}
              </select>
            </Field>
            <Field name="기한 날짜">
              <input style={field} defaultValue={current.dueDate} />
            </Field>
            <Field name="기한 시각">
              <input style={field} defaultValue={current.dueTime} />
            </Field>
            <div style={label}>대상 조건</div>
            <div>
              {current.departments.map((d) => (
                <span key={d} style={{ ...chip, marginRight: 4 }}>
                  {d}
                </span>
              ))}
              <span style={{ ...chip, color: 'var(--fg3)' }}>+ 학과 추가</span>
            </div>
            <div style={{ marginTop: 6 }}>
              {[1, 2, 3, 4].map((g) => (
                <label key={g} style={{ marginRight: 8, fontSize: 13 }}>
                  <input type="checkbox" defaultChecked={current.grades.includes(g)} /> {g}학년
                </label>
              ))}
            </div>
            <Field name="할 일">
              <input style={field} defaultValue={current.todo} />
            </Field>
            <div style={label}>원문 문장 · 수정 불가, 원문 하이라이트와 연결</div>
            <div style={{ ...field, color: 'var(--fg2)' }}>
              {current.deadlineSentence} {current.targetSentence}
            </div>
            <div style={label}>확신도</div>
            <div style={{ fontSize: 13 }}>
              {current.confidence.toFixed(2)} · 이유: {current.reason}
            </div>
            <div style={label}>학생에게 가는 모양</div>
            <div style={{ ...field, fontSize: 13 }}>
              {current.push ?? '푸시 안 보냄 · 월요일 브리핑에만'}
            </div>
          </div>
        </aside>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button type="button" style={btn} onClick={() => dispatch('approve')}>
          승인 [A]
        </button>
        <button type="button" style={btn} onClick={() => dispatch('edit')}>
          수정 후 승인 [E]
        </button>
        <button type="button" style={btn} onClick={() => dispatch('discard')}>
          폐기 [D]
        </button>
        <span style={{ fontSize: 13, color: 'var(--fg2)', marginLeft: 8 }}>
          <button type="button" style={btn} onClick={() => dispatch('next')}>
            다음 J
          </button>{' '}
          <button type="button" style={btn} onClick={() => dispatch('prev')}>
            이전 K
          </button>
        </span>
      </div>
      {currentStatus && currentStatus !== 'pending' ? (
        <div role="status" style={{ ...chip, padding: 8 }}>
          이 항목은 {STATUS_LABEL[currentStatus]}{' '}
          <button type="button" style={btn} onClick={() => dispatch('undo')}>
            되돌리기
          </button>
        </div>
      ) : state.undoStack.length > 0 ? (
        <div role="status" style={{ fontSize: 13 }}>
          방금 결정을{' '}
          <button type="button" style={btn} onClick={() => dispatch('undo')}>
            되돌리기
          </button>
        </div>
      ) : null}
    </section>
  );
}

function Highlighted({ entry }: { entry: ReviewEntry }) {
  const parts: ReactNode[] = [];
  let rest = entry.body;
  let key = 0;
  for (const [sentence, bg, fg] of [
    [entry.deadlineSentence, 'var(--dd-bg)', 'var(--dd-fg)'],
    [entry.targetSentence, 'var(--accent-soft)', 'var(--accent-text)'],
  ] as const) {
    const i = rest.indexOf(sentence);
    if (i < 0) continue;
    parts.push(rest.slice(0, i));
    parts.push(
      <mark key={key++} style={{ background: bg, color: fg }}>
        {sentence}
      </mark>,
    );
    rest = rest.slice(i + sentence.length);
  }
  parts.push(rest);
  return <>{parts}</>;
}
