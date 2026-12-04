import { describe, expect, it } from 'vitest';
import { schoolLoginCardView } from './schoolLoginCardModel';

describe('schoolLoginCardView', () => {
  const base = {
    site: 'hanyang' as const,
    variant: 'connect' as const,
    state: 'active' as const,
    valid: true,
    saving: false,
    hasOnConnect: true,
    hasOnLater: true,
    error: null,
  };

  it('활성 카드(connect)의 칩·제목·안내·버튼·자물쇠 줄을 만든다', () => {
    const v = schoolLoginCardView(base);
    expect(v.collapsed).toBe(false);
    if (v.collapsed) return;
    expect(v.chip).toBe('보안 로그인');
    expect(v.title).toBe('한양대 계정(HY-ON)');
    expect(v.description.length).toBeGreaterThan(0);
    expect(v.connectLabel).toBe('연결하기');
    expect(v.laterLabel).toBe('나중에 할게요');
    expect(v.lockNote).toBe('비밀번호는 기기에서 암호화돼 Labre도 볼 수 없어요');
    expect(v.connectDisabled).toBe(false);
    expect(v.laterDisabled).toBe(false);
    expect(v.error).toBeNull();
  });

  it('fix_item 변형은 다시 넣어 달라는 안내를 쓴다', () => {
    const v = schoolLoginCardView({ ...base, variant: 'fix_item' });
    expect(v.collapsed).toBe(false);
    if (v.collapsed) return;
    expect(v.description).toContain('다시 넣어 주세요');
  });

  it('처리기가 없으면 각 버튼을 막는다', () => {
    const noConnect = schoolLoginCardView({ ...base, hasOnConnect: false });
    expect(noConnect.collapsed).toBe(false);
    if (!noConnect.collapsed) {
      expect(noConnect.connectDisabled).toBe(true);
      expect(noConnect.laterDisabled).toBe(false);
    }

    const noLater = schoolLoginCardView({ ...base, hasOnLater: false });
    expect(noLater.collapsed).toBe(false);
    if (!noLater.collapsed) {
      expect(noLater.connectDisabled).toBe(false);
      expect(noLater.laterDisabled).toBe(true);
    }

    const noHandlers = schoolLoginCardView({ ...base, hasOnConnect: false, hasOnLater: false });
    expect(noHandlers.collapsed).toBe(false);
    if (!noHandlers.collapsed) {
      expect(noHandlers.connectDisabled).toBe(true);
      expect(noHandlers.laterDisabled).toBe(true);
    }
  });

  it('입력이 비어 있거나 저장 중이면 연결하기를 막고, 저장 중엔 나중에 할게요도 막는다', () => {
    const invalid = schoolLoginCardView({ ...base, valid: false });
    expect(invalid.collapsed).toBe(false);
    if (!invalid.collapsed) {
      expect(invalid.connectDisabled).toBe(true);
      expect(invalid.laterDisabled).toBe(false);
    }

    const saving = schoolLoginCardView({ ...base, saving: true });
    expect(saving.collapsed).toBe(false);
    if (!saving.collapsed) {
      expect(saving.connectDisabled).toBe(true);
      expect(saving.laterDisabled).toBe(true);
      expect(saving.connectLabel).toBe('연결하는 중…');
    }
  });

  it('오류 문구가 있으면 그대로 싣고 빈 문자열은 숨긴다', () => {
    const withErr = schoolLoginCardView({ ...base, error: 'Face ID를 확인하지 못했어요' });
    expect(withErr.collapsed).toBe(false);
    if (!withErr.collapsed) expect(withErr.error).toBe('Face ID를 확인하지 못했어요');

    const blank = schoolLoginCardView({ ...base, error: '   ' });
    expect(blank.collapsed).toBe(false);
    if (!blank.collapsed) expect(blank.error).toBeNull();
  });

  it('done 접힌 모습은 연결됨 제목과 금고 안내 줄을 가진다', () => {
    const v = schoolLoginCardView({ ...base, state: 'done' });
    expect(v).toEqual({
      collapsed: true,
      state: 'done',
      title: '한양대 계정 연결됨',
      note: '설정 › 금고에서 바꾸거나 끊을 수 있어요',
    });
  });

  it('dismissed·expired·superseded 접힌 모습은 각각 한 줄 안내다', () => {
    const dismissed = schoolLoginCardView({ ...base, state: 'dismissed' });
    expect(dismissed.collapsed).toBe(true);
    if (dismissed.collapsed && dismissed.state !== 'done') {
      expect(dismissed.state).toBe('dismissed');
      expect(dismissed.line.length).toBeGreaterThan(0);
    }

    const expired = schoolLoginCardView({ ...base, state: 'expired' });
    expect(expired).toEqual({
      collapsed: true,
      state: 'expired',
      line: '연결 시간이 지났어요. 로그인 연결을 이어서 다시 만들어 볼게요.',
    });
    const expiredLine = expired.collapsed && expired.state !== 'done' ? expired.line : '';
    for (const w of ['다시 말씀', '다시 말해', '다시 시키려면', '한 번 더 말씀']) {
      expect(expiredLine).not.toContain(w);
    }
    expect(expiredLine).toMatch(/요\.$/);

    const superseded = schoolLoginCardView({ ...base, state: 'superseded' });
    expect(superseded.collapsed).toBe(true);
    if (superseded.collapsed && superseded.state !== 'done') {
      expect(superseded.state).toBe('superseded');
      expect(superseded.line.length).toBeGreaterThan(0);
    }
  });
});
