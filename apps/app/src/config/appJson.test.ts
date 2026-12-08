import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

interface AppJson {
  expo: {
    ios: {
      bundleIdentifier?: string;
      config?: {
        usesNonExemptEncryption?: boolean;
      };
      infoPlist?: Record<string, unknown>;
    };
  };
}

const appJson = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../app.json', import.meta.url)), 'utf8'),
) as AppJson;

describe('app.json iOS 수출 규정 설정', () => {
  it('expo.ios.config.usesNonExemptEncryption이 false다', () => {
    expect(appJson.expo.ios.config?.usesNonExemptEncryption).toBe(false);
  });

  it('expo.ios.infoPlist에 ITSAppUsesNonExemptEncryption 키를 따로 두지 않는다', () => {
    const infoPlist = appJson.expo.ios.infoPlist ?? {};
    expect('ITSAppUsesNonExemptEncryption' in infoPlist).toBe(false);
  });

  it('expo.ios.bundleIdentifier가 app.labre.app 그대로다', () => {
    expect(appJson.expo.ios.bundleIdentifier).toBe('app.labre.app');
  });
});
