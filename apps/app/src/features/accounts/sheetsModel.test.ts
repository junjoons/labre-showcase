import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ACCOUNT_SITES, siteKeySchema } from '../../../../../packages/shared/src/account-sites';
import { BTN_CHANGE_PW, BTN_CONNECTING } from './accountsCopy';
import {
  BTN_CANCEL,
  BTN_CLOSE,
  BTN_DELETE_CONFIRM,
  BTN_DELETING,
  BTN_RECOVERY_ACK,
  BTN_RECOVERY_LATER,
  BTN_RESTORE,
  BTN_RESTORE_LOST,
  BTN_STOP_ALL_CONFIRM,
  BTN_STOPPING,
  CHANGE_PW_FIELD_LABEL,
  CHANGE_PW_NOTE,
  CHANGE_PW_TITLE,
  changePasswordButtonState,
  DELETE_SITE_LOSS,
  deleteButtonState,
  deleteDescription,
  deleteTitle,
  groupRecoveryCode,
  normalizeSheetError,
  RECOVERY_SHEET_DESC,
  RECOVERY_SHEET_NOTE,
  RECOVERY_SHEET_TITLE,
  recoveryCodeLayout,
  recoveryGridAccessibilityLabel,
  resolveDeleteSiteKey,
  RESTORE_FIELD_LABEL,
  RESTORE_LOST_NOTE,
  RESTORE_SHEET_DESC,
  RESTORE_SHEET_TITLE,
  restoreButtonState,
  restoreDescription,
  SHEET_METRICS,
  STOP_ALL_BULLETS,
  STOP_ALL_SHEET_TITLE,
  STOP_ALL_TIP,
  stopAllButtonState,
} from './sheetsModel';

const read = (file: string) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');

const FAKE_CODE_HYPHEN = 'AAAA-BBBB-CCCC-DDDD-EEEE-FFFF-GGGG-HHHH';
const FAKE_CODE_PLAIN = 'AAAABBBBCCCCDDDDEEEEFFFFGGGGHHHH';

describe('groupRecoveryCode: 복구 코드 묶기', () => {
  it('8묶음 하이픈 형식을 그대로 8묶음으로 나눈다', () => {
    expect(groupRecoveryCode(FAKE_CODE_HYPHEN)).toEqual([
      'AAAA',
      'BBBB',
      'CCCC',
      'DDDD',
      'EEEE',
      'FFFF',
      'GGGG',
      'HHHH',
    ]);
  });

  it('하이픈이 없으면 4글자씩 자른다', () => {
    expect(groupRecoveryCode(FAKE_CODE_PLAIN)).toEqual([
      'AAAA',
      'BBBB',
      'CCCC',
      'DDDD',
      'EEEE',
      'FFFF',
      'GGGG',
      'HHHH',
    ]);
  });

  it('길이가 4의 배수가 아니어도 끝 묶음을 잃지 않고 자른다', () => {
    expect(groupRecoveryCode('AAAABBBBCC')).toEqual(['AAAA', 'BBBB', 'CC']);
    expect(groupRecoveryCode('AB')).toEqual(['AB']);
    expect(groupRecoveryCode('AAAA-BBBB-CC')).toEqual(['AAAA', 'BBBB', 'CC']);
  });

  it('빈 글·공백·하이픈만 있으면 빈 배열을 돌려준다', () => {
    expect(groupRecoveryCode('')).toEqual([]);
    expect(groupRecoveryCode('   \t\n  ')).toEqual([]);
    expect(groupRecoveryCode('---')).toEqual([]);
    expect(groupRecoveryCode(' -  - ')).toEqual([]);
  });

  it('앞뒤 공백과 칸 사이 공백을 정리해 묶는다', () => {
    expect(groupRecoveryCode('  AAAA - BBBB - CCCC  ')).toEqual(['AAAA', 'BBBB', 'CCCC']);
    expect(groupRecoveryCode(' AAAA  BBBB  CCCC ')).toEqual(['AAAA', 'BBBB', 'CCCC']);
  });
});

describe('recoveryCodeLayout & 접근성 라벨: 4열 N행 계산', () => {
  it('8묶음은 4열 × 2행으로 나눈다', () => {
    const layout = recoveryCodeLayout(FAKE_CODE_HYPHEN);
    expect(layout.columns).toBe(4);
    expect(layout.rows).toBe(2);
    expect(layout.groups).toHaveLength(8);
    expect(layout.grid).toEqual([
      ['AAAA', 'BBBB', 'CCCC', 'DDDD'],
      ['EEEE', 'FFFF', 'GGGG', 'HHHH'],
    ]);
  });

  it('8묶음이 아닌 형식도 4열 N행으로 깨지지 않고 줄바꿈한다', () => {
    const five = recoveryCodeLayout('AAAA-BBBB-CCCC-DDDD-EEEE');
    expect(five.columns).toBe(4);
    expect(five.rows).toBe(2);
    expect(five.grid).toEqual([['AAAA', 'BBBB', 'CCCC', 'DDDD'], ['EEEE']]);

    const nine = recoveryCodeLayout('AAAA-BBBB-CCCC-DDDD-EEEE-FFFF-GGGG-HHHH-JJJJ');
    expect(nine.columns).toBe(4);
    expect(nine.rows).toBe(3);
    expect(nine.grid).toHaveLength(3);
    expect(nine.grid[2]).toEqual(['JJJJ']);

    const empty = recoveryCodeLayout('');
    expect(empty.columns).toBe(4);
    expect(empty.rows).toBe(0);
    expect(empty.grid).toEqual([]);
  });

  it('접근성 라벨에 묶음 수만 적고 코드 문자열은 싣지 않는다', () => {
    expect(recoveryGridAccessibilityLabel(8)).toBe('복구 코드 8묶음');
    expect(recoveryGridAccessibilityLabel(5)).toBe('복구 코드 5묶음');
    expect(recoveryGridAccessibilityLabel(0)).toBe('복구 코드');
  });
});

describe('deleteDescription & deleteTitle: 사이트별 지우기 설명 표', () => {
  it('모든 목록 사이트와 custom에 대한 구절 표가 채워져 있다', () => {
    for (const key of siteKeySchema.options) {
      expect(DELETE_SITE_LOSS[key].length).toBeGreaterThan(0);
      const desc = deleteDescription(key, ACCOUNT_SITES[key].label);
      expect(desc).toBe(
        `금고에서 아이디·비밀번호를 지워요. 끊으면 Labre가 ${DELETE_SITE_LOSS[key]} 못 하고, 다시 쓰려면 새로 넣어야 해요.`,
      );
    }
    expect(deleteDescription('hanyang', '한양대 계정')).toContain('과제·공지를 읽지 못 하고');
    expect(deleteDescription('naver', '네이버')).toContain('메일·카페를 확인하지 못 하고');
    expect(deleteDescription('google', '구글')).toContain('지메일·드라이브를 찾지 못 하고');
    expect(deleteDescription('custom', 'dbpia.co.kr')).toBe(
      '금고에서 아이디·비밀번호를 지워요. 끊으면 Labre가 이 사이트에서 하던 일을 못 하고, 다시 쓰려면 새로 넣어야 해요.',
    );
  });

  it('deleteTitle과 resolveDeleteSiteKey', () => {
    expect(deleteTitle('한양대 계정')).toBe('한양대 계정 연결을 끊을까요?');
    expect(deleteTitle('dbpia.co.kr')).toBe('dbpia.co.kr 연결을 끊을까요?');

    expect(resolveDeleteSiteKey('naver', '임의')).toBe('naver');
    expect(resolveDeleteSiteKey('custom', '한양대 계정')).toBe('custom');
    expect(resolveDeleteSiteKey(undefined, '한양대 계정')).toBe('hanyang');
    expect(resolveDeleteSiteKey(undefined, '네이버')).toBe('naver');
    expect(resolveDeleteSiteKey(undefined, '구글')).toBe('google');
    expect(resolveDeleteSiteKey(undefined, 'dbpia.co.kr')).toBe('custom');
  });
});

describe('시트별 단추 상태(busy·valid 조합)와 보조 도우미', () => {
  it('changePasswordButtonState: valid·saving 4가지 조합', () => {
    expect(changePasswordButtonState({ valid: false, saving: false })).toEqual({
      label: BTN_CHANGE_PW,
      disabled: true,
      busy: false,
    });
    expect(changePasswordButtonState({ valid: true, saving: false })).toEqual({
      label: BTN_CHANGE_PW,
      disabled: false,
      busy: false,
    });
    expect(changePasswordButtonState({ valid: false, saving: true })).toEqual({
      label: BTN_CONNECTING,
      disabled: true,
      busy: true,
    });
    expect(changePasswordButtonState({ valid: true, saving: true })).toEqual({
      label: BTN_CONNECTING,
      disabled: true,
      busy: true,
    });
  });

  it('stopAllButtonState: busy true/false', () => {
    expect(stopAllButtonState({ busy: false })).toEqual({
      label: BTN_STOP_ALL_CONFIRM,
      disabled: false,
      busy: false,
    });
    expect(stopAllButtonState({ busy: true })).toEqual({
      label: BTN_STOPPING,
      disabled: true,
      busy: true,
    });
  });

  it('deleteButtonState: busy true/false', () => {
    expect(deleteButtonState({ busy: false })).toEqual({
      label: BTN_DELETE_CONFIRM,
      disabled: false,
      busy: false,
    });
    expect(deleteButtonState({ busy: true })).toEqual({
      label: BTN_DELETING,
      disabled: true,
      busy: true,
    });
  });

  it('restoreButtonState: valid·saving 4가지 조합', () => {
    expect(restoreButtonState({ valid: false, saving: false })).toEqual({
      label: BTN_RESTORE,
      disabled: true,
      busy: false,
    });
    expect(restoreButtonState({ valid: true, saving: false })).toEqual({
      label: BTN_RESTORE,
      disabled: false,
      busy: false,
    });
    expect(restoreButtonState({ valid: false, saving: true })).toEqual({
      label: BTN_CONNECTING,
      disabled: true,
      busy: true,
    });
    expect(restoreButtonState({ valid: true, saving: true })).toEqual({
      label: BTN_CONNECTING,
      disabled: true,
      busy: true,
    });
  });

  it('restoreDescription & normalizeSheetError', () => {
    expect(restoreDescription(false)).toBe(RESTORE_SHEET_DESC);
    expect(restoreDescription(true)).toBe(`${RESTORE_SHEET_DESC}\n\n${RESTORE_LOST_NOTE}`);
    expect(normalizeSheetError(null)).toBeNull();
    expect(normalizeSheetError(undefined)).toBeNull();
    expect(normalizeSheetError('   ')).toBeNull();
    expect(normalizeSheetError(' 코드가 맞지 않아요 ')).toBe('코드가 맞지 않아요');
  });
});

describe('수치 상수·문구 상수·보안 경계', () => {
  it('SHEET_METRICS 값이 시안 기준과 같다', () => {
    expect(SHEET_METRICS).toMatchObject({
      outerMargin: 8,
      radius: 38,
      padTop: 10,
      padX: 22,
      padBottom: 30,
      grabWidth: 36,
      grabHeight: 5,
      iconBoxSize: 48,
      iconBoxRadius: 16,
      iconBottom: 12,
      descTop: 6,
      descLineHeight: 22,
      actionsTop: 20,
      actionsGap: 8,
      ghostButtonHeight: 44,
      codeCols: 4,
      codeCellHeight: 44,
      codeCellRadius: 10,
      codeCellGap: 8,
      codeFontSize: 20,
      codeLetterSpacing: 1,
    });
  });

  it('모든 시트 문구 상수에 금지 낱말(위임·매번 Face ID·자동 사용)이 없다', () => {
    const allTexts = [
      RECOVERY_SHEET_TITLE,
      RECOVERY_SHEET_DESC,
      RECOVERY_SHEET_NOTE,
      BTN_RECOVERY_ACK,
      BTN_RECOVERY_LATER,
      CHANGE_PW_TITLE,
      CHANGE_PW_FIELD_LABEL,
      CHANGE_PW_NOTE,
      STOP_ALL_SHEET_TITLE,
      ...STOP_ALL_BULLETS.map((b) => b.text),
      STOP_ALL_TIP,
      BTN_STOP_ALL_CONFIRM,
      BTN_STOPPING,
      BTN_CANCEL,
      ...Object.values(DELETE_SITE_LOSS),
      BTN_DELETE_CONFIRM,
      BTN_DELETING,
      RESTORE_SHEET_TITLE,
      RESTORE_SHEET_DESC,
      RESTORE_FIELD_LABEL,
      BTN_RESTORE,
      BTN_RESTORE_LOST,
      BTN_CLOSE,
      RESTORE_LOST_NOTE,
    ];
    for (const text of allTexts) {
      expect(text).not.toContain('위임');
      expect(text).not.toContain('매번 Face ID');
      expect(text).not.toContain('자동 사용');
    }
  });

  it('AccountSheet·sheets·sheetsModel에 금지 낱말·헥스 색·억제 주석·값 꺼냄·복사/공유/로그가 없다', () => {
    for (const file of ['./sheetsModel.ts', './AccountSheet.tsx', './sheets.tsx']) {
      const src = read(file);
      expect(src).not.toContain('위임');
      expect(src).not.toContain('매번 Face ID');
      expect(src).not.toContain('자동 사용');
      expect(src).not.toContain('eslint-disable');
      expect(src).not.toContain('@ts-ignore');
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(src).not.toMatch(/takeRef\.current\s*\(/);
      expect(src).not.toContain('vaultService');
      expect(src).not.toMatch(/console\.(log|info|warn|error|debug)/);
      expect(src).not.toMatch(/Clipboard|Share\.share|selectable=\{true\}|\bselectable(?!=)/);
    }
  });

  it('AccountSheet는 accessibilityViewIsModal과 제목 접근성 라벨을 두고, sheets는 공용 PasswordField를 쓴다', () => {
    const hostSrc = read('./AccountSheet.tsx');
    expect(hostSrc).toContain('accessibilityViewIsModal');
    expect(hostSrc).toContain('accessibilityLabel={title}');
    expect(hostSrc).toContain('KeyboardAvoidingView');

    const sheetsSrc = read('./sheets.tsx');
    expect(sheetsSrc).toContain("from '../vault/PasswordField'");
    expect(sheetsSrc).toContain('selectable={false}');
    expect(sheetsSrc).toContain('dismissOnBackdrop={false}');
    expect(sheetsSrc).toContain('dismissOnBackdrop={true}');
    expect(sheetsSrc).toContain('accessibilityRole="alert"');
  });
});
