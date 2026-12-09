// D-258: 시트를 새 행동 위계 API(action 하나 + 회색 cancel)로 옮겨도 문구는 한 글자도 바뀌지 않는다.
// 렌더러가 없어 소스와 문구 상수를 글자 그대로 비교한다(스냅샷 파일 대신 기대 문구를 여기 적는다).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { AI_CONSENT } from '../features/onboarding/consent';
import { DEMO } from '../features/onboarding/demo';
import { REC_CONSENT } from '../features/recording/recConsent';

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
/** JSX 줄바꿈을 한 칸으로 접은 글(화면에 보이는 글과 같다). */
const flat = (s: string) => s.replace(/\s*\n\s*/g, ' ');

const SHEETS = {
  erase: '../features/settings/sheets/EraseDataSheet.tsx',
  memory: '../features/memory/MemoryScreen.tsx',
  routines: '../features/routines/RoutinesScreen.tsx',
  recording: '../features/recording/RecordingScreen.tsx',
  demo: '../features/onboarding/Start.tsx',
  report: '../features/detail/DetailScreen.tsx',
} as const;

describe('시트 사용처는 모두 새 위계 API다', () => {
  it.each(Object.entries(SHEETS))(
    '%s: 회색 cancel이 있고 옛 actionLabel(초록 닫기)이 없다',
    (_k, f) => {
      const src = read(f);
      const sheet = src.slice(src.indexOf('<BottomSheet'), src.indexOf('</BottomSheet>'));
      expect(sheet).toMatch(/cancelLabel=/);
      expect(sheet).toMatch(/onCancel=/);
      expect(sheet).not.toMatch(/actionLabel=|onAction=|secondaryLabel=/);
      // 할 일 버튼은 시트 본문에 따로 그리지 않고 action으로 넘긴다(위계를 시트가 정한다).
      expect(sheet).not.toMatch(/<Button\b/);
    },
  );

  it('위험 동작 시트(데이터 삭제·기억 모두 지우기·루틴 지우기)는 할 일이 빨강(destructive)이다', () => {
    for (const k of ['erase', 'memory', 'routines'] as const)
      expect(read(SHEETS[k])).toMatch(/tone: 'destructive'/);
  });

  it('동의·체험 시트는 할 일이 주(초록) 하나다', () => {
    for (const k of ['recording', 'demo'] as const) {
      const src = read(SHEETS[k]);
      const sheet = src.slice(src.indexOf('<BottomSheet'), src.indexOf('</BottomSheet>'));
      expect(sheet).toMatch(/action=\{\{/);
      expect(sheet).not.toMatch(/destructive/);
    }
  });

  // 옛 API를 쓰던 금고 RevokeSheet는 D-619에서 옛 금고 화면과 함께 지웠다. 이제 어떤 시트도 옛 API를 쓰지 않는다.
  it('옛 API(actionLabel)를 쓰는 BottomSheet가 없다(금고 RevokeSheet는 D-619에서 지움)', () => {
    const dir = fileURLToPath(new URL('../', import.meta.url));
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(
      (f) => f.endsWith('.tsx') && !f.includes('node_modules'),
    );
    expect(files.some((f) => f.endsWith('RevokeSheet.tsx'))).toBe(false);
    let sheets = 0;
    for (const f of files) {
      const src = readFileSync(join(dir, f), 'utf8');
      for (const part of src.split('<BottomSheet').slice(1)) {
        sheets++;
        const end = part.indexOf('</BottomSheet>');
        expect(part.slice(0, end < 0 ? undefined : end), f).not.toMatch(/\bactionLabel=/);
      }
    }
    expect(sheets).toBeGreaterThanOrEqual(Object.keys(SHEETS).length);
  });

  it('스크림은 닫지 않는다(되돌릴 수 없는 시트가 바깥 탭으로 닫히지 않음)', () => {
    const sheet = read('./input/index.tsx');
    const body = sheet.slice(sheet.indexOf('export function BottomSheet('));
    const modal = body.slice(body.indexOf('<Modal'), body.indexOf('</Modal>'));
    expect(modal).not.toMatch(/onRequestClose/);
    // 스크림 View에는 누름 처리기가 없다
    expect(modal.slice(0, modal.indexOf('accessibilityViewIsModal'))).not.toMatch(
      /Pressable|onPress/,
    );
  });
});

describe('문구 불변', () => {
  it('O-03 데이터 삭제 시트 문구', () => {
    const src = flat(read(SHEETS.erase));
    expect(src).toContain('title="데이터를 모두 지울까요?"');
    // D-259: O-03 본문 앞에 굵은 요점 한 줄(계정 삭제 근거 DECISIONS D-10). O-03 문구는 그대로.
    expect(src).toMatch(
      /fontWeight: '600'[^>]*> Labre 계정도 함께 지워져요\. <\/Text> <Text[^>]*> 연결한 계정과 금고/,
    );
    expect(src).toContain(
      '연결한 계정과 금고, 클라우드 브라우저 로그인, 학과·학년, 마감, 대화, 메모리, 알림 기록이 지워지고 처음 화면으로 돌아가요. 비밀번호 사용 기록만 보안 확인을 위해 1년 보관한 뒤 지워요. 이 기록에 비밀번호 값은 없어요. 되돌릴 수 없어요.',
    );
    expect(src).toContain(
      '지워지는 것: 대화, 마감·출결, 저장한 LMS 글, 수업 녹음과 정리, 금고 항목, 그리고 계정 자체예요. 이 폰의 녹음 파일과 금고 열쇠도 지워져요. 받아쓰기 업체가 가진 사본은 업체 보관 기간(최대 3개월)이 지나야 지워져요. 확인하면 Apple로 다시 로그인해 본인인지 확인해요.',
    );
    expect(src).toContain("label: busy ? '삭제하는 중…' : '모두 삭제'");
    expect(src).toContain('cancelLabel="취소"');
  });

  it('녹음 동의 v3-rec 문구', () => {
    expect(REC_CONSENT).toEqual({
      version: 'v3-rec',
      title: '녹음 전에 확인해 주세요',
      lines: [
        '수업 녹음 허락(교수님·학교 규정)은 학생 본인 몫이에요.',
        '녹음은 받아쓰기 업체 다글로(액션파워)가, 받아쓴 글은 Anthropic(Claude)이 처리해요.',
        '받아쓴 글은 내 계정에만 남아요. 서버에 올린 녹음은 받아쓴 뒤 지우고, 폰의 원본은 남아요.',
        '설정 › 내 데이터 모두 삭제로 Labre의 자료와 이 폰의 녹음 파일을 지울 수 있어요. 다글로가 받아쓰려고 가진 사본은 Labre가 지울 수 없고, 업체 안내 기준 최대 3개월 보관돼요.',
      ],
      agree: '동의하고 녹음',
      cancel: '취소',
    });
    const src = read(SHEETS.recording);
    expect(src).toContain('title={REC_CONSENT.title}');
    expect(src).toContain('label: REC_CONSENT.agree');
    expect(src).toContain('cancelLabel={REC_CONSENT.cancel}');
  });

  it('AI 데이터 공유 동의 문구(v2-beta)와 화면 연결', () => {
    expect(AI_CONSENT.version).toBe('v2-beta');
    expect(AI_CONSENT.title).toBe('AI에게 맡기기 전에 확인해 주세요');
    expect(AI_CONSENT.intro).toBe(
      '작업을 맡기면 아래 서비스가 내 데이터를 처리해요. 동의해야 작업을 보낼 수 있어요.',
    );
    expect(AI_CONSENT.items[0]).toEqual({
      title: '대화는 Anthropic(Claude)이 처리해요',
      body: '보낸 메시지와 작업 내용을 Anthropic의 AI 모델 Claude가 처리해 답하고 작업을 계획해요. AI 답은 틀릴 수 있으니 중요한 마감은 LMS에서 한 번 더 확인해 주세요.',
    });
    const screen = read('../features/onboarding/ConsentScreen.tsx');
    expect(screen).toContain('title={AI_CONSENT.agree}');
    expect(screen).toContain('title={AI_CONSENT.later}');
  });

  it('체험 확인 시트 문구', () => {
    expect([DEMO.sheetTitle, DEMO.sheetBody, DEMO.confirm, DEMO.cancel]).toEqual([
      '체험 자료로 둘러볼까요?',
      '체험 자료로 둘러봐요. 실제 학교 사이트에는 접속하지 않아요. 나중에 진짜로 쓰려면 계정을 지우고 다시 가입해야 해요.',
      '체험으로 둘러보기',
      '취소',
    ]);
    const src = read(SHEETS.demo);
    expect(src).toContain('title={DEMO.sheetTitle}');
    expect(src).toContain('label: DEMO.confirm');
    expect(src).toContain('cancelLabel={DEMO.cancel}');
  });

  it('기억·루틴 지우기 시트 문구', () => {
    const mem = flat(read(SHEETS.memory));
    expect(mem).toContain('title="기억을 모두 지울까요?"');
    expect(mem).toContain("label: '모두 지우기'");
    expect(mem).toContain(
      '{`기억 ${items.length}개가 모두 지워져요. 되돌릴 수 없어요. ${DELETE_NOTE}`}',
    );
    const rt = flat(read(SHEETS.routines));
    expect(rt).toContain('title="이 루틴을 지울까요?"');
    expect(rt).toContain("label: '지우기'");
    expect(rt).toContain('cancelLabel="닫기"');
    expect(rt).toContain('지운 뒤 하루 안에는 되돌릴 수 있어요.');
  });
});
