import { describe, expect, it } from 'vitest';
import { HttpError, type RecordingCreate } from '../recordings';
import { SupabaseProvider } from './SupabaseProvider';

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const UID = '<가림:uuid-10>';
const TOKEN = `${b64({ alg: 'HS256' })}.${b64({ sub: UID, role: 'authenticated' })}.sig`;
const RID = '<가림:uuid-11>';

type Call = { url: string; method: string; headers: Record<string, string>; body: unknown };

function setup(reply: (c: Call) => { status?: number; body?: unknown } = () => ({})) {
  const calls: Call[] = [];
  const fetch = (async (url: string, init: RequestInit) => {
    const c: Call = {
      url,
      method: init.method ?? 'GET',
      headers: init.headers as Record<string, string>,
      body: init.body ? JSON.parse(init.body as string) : undefined,
    };
    calls.push(c);
    const r = reply(c);
    const status = r.status ?? 200;
    const text = r.body === undefined ? '' : JSON.stringify(r.body);
    return { ok: status < 300, status, text: async () => text } as Response;
  }) as unknown as typeof globalThis.fetch;
  const p = new SupabaseProvider({
    url: 'https://<가림:supabase-주소>',
    anonKey: 'anon-key',
    getToken: async () => TOKEN,
    fetch,
  });
  return { p, calls };
}

const create: RecordingCreate = {
  id: RID,
  startedAt: '2026-11-16T01:30:00.000Z',
  endedAt: '2026-11-16T02:45:00.000Z',
  courseName: '회로이론',
  sampleRate: 24000,
  bitrate: 48000,
  takes: [{ take: 0, approx_ms: 4_500_000, bytes: 7_000_000 }],
  parts: [
    { take: 0, seq: 0, bytes: 6_291_456 },
    { take: 0, seq: 1, bytes: 708_544 },
  ],
  marks: [{ take: 0, media_ms: 60_000, wall_ts: '2026-11-16T01:31:00.000Z' }],
  events: [{ type: 'start', wall_ts: '2026-11-16T01:30:00.000Z', take: 0, media_ms: 0 }],
  consentVersion: 'v2-rec',
  consentedAt: '2026-11-16T01:29:00.000Z',
};

describe('Supabase 녹음 올리기 호출', () => {
  it('recording_create RPC: 학생 토큰, anon apikey, 인자 이름과 모양', async () => {
    const { p, calls } = setup();
    await p.createRecording(create);
    expect(calls).toHaveLength(1);
    const c = calls[0]!;
    expect(c.url).toBe('https://<가림:supabase-주소>/rest/v1/rpc/recording_create');
    expect(c.method).toBe('POST');
    expect(c.headers.apikey).toBe('anon-key');
    expect(c.headers.authorization).toBe(`Bearer ${TOKEN}`);
    expect(c.body).toEqual({
      p_id: RID,
      p_started_at: create.startedAt,
      p_ended_at: create.endedAt,
      p_course_name: '회로이론',
      p_sample_rate: 24000,
      p_bitrate: 48000,
      p_takes: create.takes,
      p_parts: create.parts,
      p_marks: create.marks,
      p_events: create.events,
      p_consent_version: 'v2-rec',
      p_consented_at: create.consentedAt,
    });
  });

  it('이미 있는 id(23505)는 HttpError 409로 던진다', async () => {
    const { p } = setup(() => ({ status: 409, body: { code: '23505' } }));
    const e = await p.createRecording(create).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(HttpError);
    expect((e as HttpError).status).toBe(409);
  });

  it('서명 업로드 URL: 조각마다 upload/sign, 경로 {uid}/{id}/<take>-<seq>.aac, upsert', async () => {
    const { p, calls } = setup((c) => ({
      body: {
        url: `${c.url.slice('https://<가림:supabase-주소>/storage/v1'.length)}?token=t-${calls.length}`,
      },
    }));
    const signed = await p.signRecordingUploads(RID, [
      { take: 0, seq: 0 },
      { take: 0, seq: 1 },
    ]);
    expect(calls.map((c) => [c.method, c.url])).toEqual([
      [
        'POST',
        `https://<가림:supabase-주소>/storage/v1/object/upload/sign/recordings/${UID}/${RID}/0-0.aac`,
      ],
      [
        'POST',
        `https://<가림:supabase-주소>/storage/v1/object/upload/sign/recordings/${UID}/${RID}/0-1.aac`,
      ],
    ]);
    expect(calls[0]!.headers).toMatchObject({
      apikey: 'anon-key',
      authorization: `Bearer ${TOKEN}`,
      'x-upsert': 'true',
    });
    expect(signed[1]).toEqual({
      take: 0,
      seq: 1,
      url: `https://<가림:supabase-주소>/storage/v1/object/upload/sign/recordings/${UID}/${RID}/0-1.aac?token=t-2`,
      headers: { apikey: 'anon-key', 'content-type': 'audio/aac' },
    });
    // PUT 헤더에는 학생 토큰을 싣지 않는다(백그라운드 업로드가 토큰보다 오래 산다)
    expect(JSON.stringify(signed)).not.toContain(TOKEN);
  });

  it('서명 응답에 token이 없으면 던진다', async () => {
    const { p } = setup(() => ({ body: { url: '/object/upload/sign/recordings/x' } }));
    await expect(p.signRecordingUploads(RID, [{ take: 0, seq: 0 }])).rejects.toThrow();
  });

  it('Storage 목록: 자기 접두사, 폴더(raw/)는 빼고 이름과 바이트 수', async () => {
    const { p, calls } = setup(() => ({
      body: [
        { name: '0-0.aac', id: 'o1', metadata: { size: 6291456 } },
        { name: 'raw', id: null, metadata: null },
        { name: '0-1.aac', id: 'o2', metadata: { size: 100 } },
      ],
    }));
    expect(await p.listRecordingParts(RID)).toEqual([
      { name: '0-0.aac', size: 6291456 },
      { name: '0-1.aac', size: 100 },
    ]);
    expect(calls[0]!.url).toBe('https://<가림:supabase-주소>/storage/v1/object/list/recordings');
    expect(calls[0]!.body).toMatchObject({ prefix: `${UID}/${RID}`, offset: 0 });
  });

  it('녹음 행 읽기: id 목록 또는 최근 n개', async () => {
    const row = {
      id: RID,
      course_name: null,
      started_at: create.startedAt,
      ended_at: null,
      status: 'transcribing',
      progress: 40,
      error_code: null,
    };
    const { p, calls } = setup(() => ({ body: [row] }));
    expect(await p.getRecordings({ ids: [RID] })).toEqual([
      {
        id: RID,
        courseName: null,
        startedAt: create.startedAt,
        endedAt: null,
        status: 'transcribing',
        progress: 40,
        errorCode: null,
      },
    ]);
    await p.getRecordings({ limit: 3 });
    expect(calls[0]!.url).toContain(
      `recordings?select=id,course_name,started_at,ended_at,status,progress,error_code`,
    );
    expect(calls[0]!.url).toContain(`&id=in.(${RID})`);
    expect(calls[1]!.url).toContain('&order=started_at.desc&limit=3');
  });

  it('다시 올리기·과목 고치기 RPC 이름과 인자', async () => {
    const { p, calls } = setup(() => ({ body: true }));
    expect(await p.restartRecordingUpload(RID)).toBe(true);
    expect(await p.setRecordingCourse(RID, '전자기학')).toBe(true);
    await p.setRecordingCourse(RID, null);
    expect(calls.map((c) => [c.url.split('/rest/v1/')[1], c.body])).toEqual([
      ['rpc/recording_upload_restart', { p_id: RID }],
      ['rpc/recording_set_course', { p_id: RID, p_course_name: '전자기학' }],
      ['rpc/recording_set_course', { p_id: RID, p_course_name: null }],
    ]);
  });

  it('과목 이름: enrollments와 user_items에서 겹치지 않게 가나다순', async () => {
    const { p, calls } = setup((c) =>
      c.url.includes('enrollments')
        ? { body: [{ course_name: '회로이론' }, { course_name: '전자기학' }] }
        : { body: [{ course: '회로이론' }, { course: '일반물리학및실험2' }, { course: ' ' }] },
    );
    expect(await p.getCourses()).toEqual(['일반물리학및실험2', '전자기학', '회로이론']);
    expect(calls.map((c) => c.url.split('/rest/v1/')[1]!.split('?')[0])).toEqual([
      'enrollments',
      'user_items',
    ]);
  });
});

describe('Supabase 수업 정리 호출', () => {
  it('lecture_items·lecture_notes는 학생 토큰으로 자기 녹음만 읽는다', async () => {
    const item = {
      id: 'i1',
      recording_id: RID,
      kind: 'quiz',
      title: '퀴즈',
      quote: '25일에 보겠습니다.',
      start_ms: 1000,
      resolved_date: '2026-03-25',
      resolved_time: null,
      date_candidates: ['2026-03-25'],
      checks: [],
      lms_conflict: null,
      confidence: 0.9,
      needs_confirmation: false,
      status: 'pending',
      chosen_date: null,
      registered_item_id: null,
      reminder_routine_seq: null,
      reminder_error: null,
    };
    const { p, calls } = setup((c) =>
      c.url.includes('lecture_notes')
        ? { body: [{ quick_review: ['요약'], detailed_notes: '본문', marked_moments: [] }] }
        : { body: [item] },
    );
    expect(await p.getLectureItems(RID)).toHaveLength(1);
    expect(await p.getLectureNotes(RID)).toEqual({
      quickReview: ['요약'],
      detailedNotes: '본문',
      marks: [],
    });
    expect(calls[0]!.url).toContain(`lecture_items?select=id,recording_id,kind,title,quote`);
    expect(calls[0]!.url).toContain(`&recording_id=eq.${RID}&order=start_ms`);
    expect(calls[1]!.url).toContain(
      `lecture_notes?select=quick_review,detailed_notes,marked_moments`,
    );
    expect(calls[0]!.headers.authorization).toBe(`Bearer ${TOKEN}`);
  });

  it('정리가 아직 없으면 노트는 null, 항목은 빈 배열', async () => {
    const { p } = setup(() => ({ body: [] }));
    expect(await p.getLectureNotes(RID)).toBeNull();
    expect(await p.getLectureItems(RID)).toEqual([]);
  });

  it('lecture_item_decide RPC 이름과 인자(날짜는 고를 때만)', async () => {
    const { p, calls } = setup(() => ({ body: 'approved' }));
    await p.decideLectureItem('i1', 'approve');
    await p.decideLectureItem('i2', 'approve', '2026-03-30');
    await p.decideLectureItem('i3', 'undo');
    expect(calls.map((c) => [c.url.split('/rest/v1/')[1], c.body])).toEqual([
      ['rpc/lecture_item_decide', { p_id: 'i1', p_decision: 'approve', p_date: null }],
      ['rpc/lecture_item_decide', { p_id: 'i2', p_decision: 'approve', p_date: '2026-03-30' }],
      ['rpc/lecture_item_decide', { p_id: 'i3', p_decision: 'undo', p_date: null }],
    ]);
  });

  it('서버가 거부하면 던진다', async () => {
    const { p } = setup(() => ({ status: 400, body: { code: '55000' } }));
    await expect(p.decideLectureItem('i1', 'ignore')).rejects.toBeInstanceOf(HttpError);
  });
});
