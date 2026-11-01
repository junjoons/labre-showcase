'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  DEFAULT_FORM,
  SUMMARY_MAX,
  TITLE_MAX,
  buildPreview,
  canSubmit,
  estimateReach,
  openRate,
  sentMessage,
  validate,
  type CouncilForm,
  type SentRow,
} from './council-logic';

const SENT: SentRow[] = [
  {
    title: '학생회 MT 참가 신청',
    target: '융합전자 1학년',
    sentAt: '2027-03-01',
    reached: 312,
    opened: 187,
  },
  {
    title: '개강총회 안내',
    target: '융합전자 전체',
    sentAt: '2027-02-24',
    reached: 498,
    opened: 341,
  },
  {
    title: '신입생 OT 자료 안내',
    target: '융합전자 1학년',
    sentAt: '2027-02-17',
    reached: 305,
    opened: 241,
  },
];

const panel: CSSProperties = {
  background: 'var(--surface)',
  border: '1px solid var(--sep)',
  borderRadius: 12,
  padding: 16,
};
const field: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 };
const err: CSSProperties = { color: 'crimson', fontSize: 13 };
const hint: CSSProperties = { color: 'var(--fg2)', fontSize: 13 };

function Field({
  label,
  children,
  error,
  help,
}: {
  label: string;
  children: ReactNode;
  error?: string;
  help?: string;
}) {
  return (
    <label style={field}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      {children}
      {help && <span style={hint}>{help}</span>}
      {error && <span style={err}>{error}</span>}
    </label>
  );
}

export function CouncilTool() {
  const [form, setForm] = useState<CouncilForm>(DEFAULT_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (patch: Partial<CouncilForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    setSent(false);
  };
  const errors = submitted ? validate(form) : {};
  const preview = buildPreview(form);
  const reach = estimateReach(form.dept, form.grades);

  const submit = () => {
    setSubmitted(true);
    // 학년 미선택은 말없이 막힌다.
    if (canSubmit(form)) setSent(true);
  };

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <section style={panel}>
          <h2>새 공지</h2>
          <p style={hint}>대상 학생에게만 전달돼요</p>
          <Field
            label="제목"
            error={errors.title}
            help={`잠금화면에서 앞 20자 정도가 보여요. 무엇인지 먼저 적어 주세요. (${form.title.length}/${TITLE_MAX})`}
          >
            <input
              value={form.title}
              maxLength={TITLE_MAX}
              onChange={(e) => set({ title: e.target.value })}
            />
          </Field>
          <Field label="학과">
            <select
              value={form.dept}
              onChange={(e) => set({ dept: e.target.value as CouncilForm['dept'] })}
            >
              <option value="ee">융합전자공학부</option>
              <option value="engineering">공과대학 전체</option>
            </select>
          </Field>
          <div style={field}>
            <span style={{ fontWeight: 600 }}>학년</span>
            <div style={{ display: 'flex', gap: 12 }}>
              {[1, 2, 3, 4].map((g) => (
                <label key={g}>
                  <input
                    type="checkbox"
                    checked={form.grades.includes(g)}
                    onChange={(e) =>
                      set({
                        grades: e.target.checked
                          ? [...form.grades, g]
                          : form.grades.filter((x) => x !== g),
                      })
                    }
                  />{' '}
                  {g}학년
                </label>
              ))}
            </div>
            <span style={hint}>예상 도달 약 {reach}명 · Labre를 쓰는 학생 중 조건에 맞는 학생</span>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <Field label="마감 날짜 (월/일)" error={errors.date}>
              <span>
                <input
                  type="number"
                  style={{ width: 56 }}
                  value={form.month}
                  onChange={(e) => set({ month: Number(e.target.value) })}
                />
                {' / '}
                <input
                  type="number"
                  style={{ width: 56 }}
                  value={form.day}
                  onChange={(e) => set({ day: Number(e.target.value) })}
                />
              </span>
            </Field>
            <Field label="마감 시각" error={errors.time}>
              <input
                type="time"
                value={form.time}
                onChange={(e) => set({ time: e.target.value })}
              />
            </Field>
          </div>
          <Field label="신청 링크" error={errors.link}>
            <input value={form.link} onChange={(e) => set({ link: e.target.value })} />
          </Field>
          <Field label="한 줄 설명" help={`${form.summary.length}/${SUMMARY_MAX}`}>
            <input
              value={form.summary}
              maxLength={SUMMARY_MAX}
              onChange={(e) => set({ summary: e.target.value })}
            />
          </Field>
          <div style={field}>
            <span style={{ fontWeight: 600 }}>분류</span>
            {(
              [
                ['optional', '선택 일정', '행사·모임 · 브리핑에만'],
                ['required', '필수 신청', '마감 놓치면 손해 · 푸시 가능'],
              ] as const
            ).map(([v, name, desc]) => (
              <label key={v} style={{ ...panel, padding: 8 }}>
                <input
                  type="radio"
                  name="category"
                  checked={form.category === v}
                  onChange={() => set({ category: v })}
                />{' '}
                <strong>{name}</strong> <span style={hint}>{desc}</span>
              </label>
            ))}
            <span style={hint}>
              선택 일정은 푸시 없이 월요일 브리핑에 들어가요. 마감이 있는 필수 신청만 운영자 확인 후
              푸시로 보내요. 광고·홍보 문구는 보내지 않아요.
            </span>
          </div>
          <button type="button" onClick={submit}>
            보내기 (운영자 확인 후 전달)
          </button>
          {sent && <p role="status">{sentMessage(form)}</p>}
        </section>

        <section style={panel}>
          <h2>학생에게 이렇게 보여요</h2>
          <p style={hint}>입력한 내용으로 바로 바뀌어요</p>
          <div style={{ ...panel, background: 'var(--fill)' }}>
            {preview.lines.map((l, i) => (
              <div key={i} style={{ fontWeight: i === 0 ? 700 : 400 }}>
                {l}
              </div>
            ))}
          </div>
          <p style={hint}>{preview.note}</p>
        </section>
      </div>

      <section style={panel}>
        <h2>보낸 공지</h2>
        <p style={hint}>2027-03-04 06:00 기준</p>
        {sent && <span>운영자 확인 중</span>}
        <p>
          <strong>{SENT[0]!.title}</strong> 도달 {SENT[0]!.reached}명 · 열람 {SENT[0]!.opened}명 ·
          열람률 {openRate(SENT[0]!)}%
        </p>
        <p style={hint}>도달 = 브리핑이나 푸시로 받은 학생 수 · 열람 = 눌러 본 학생 수</p>
        <table style={{ width: '100%', textAlign: 'left' }}>
          <thead>
            <tr>
              <th>제목</th>
              <th>대상</th>
              <th>보낸 날</th>
              <th>도달</th>
              <th>열람</th>
              <th>열람률</th>
            </tr>
          </thead>
          <tbody>
            {SENT.map((r) => (
              <tr key={r.title}>
                <td>{r.title}</td>
                <td>{r.target}</td>
                <td>{r.sentAt}</td>
                <td>{r.reached}</td>
                <td>{r.opened}</td>
                <td>
                  <div
                    style={{
                      background: 'var(--fill)',
                      width: 100,
                      height: 8,
                      borderRadius: 4,
                      display: 'inline-block',
                    }}
                  >
                    <div
                      style={{
                        width: `${openRate(r)}%`,
                        height: 8,
                        borderRadius: 4,
                        background: 'var(--accent)',
                      }}
                    />
                  </div>{' '}
                  {openRate(r)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
