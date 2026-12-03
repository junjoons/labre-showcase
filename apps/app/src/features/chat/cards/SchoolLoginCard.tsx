import { useRef, useState } from 'react';
import { View } from 'react-native';
import type {
  SchoolLoginCardVariant,
  SchoolLoginSite,
} from '../../../../../../packages/shared/src/schema/school-login-card';
import { Button, Card, StatusTag } from '../../../components/display';
import { Icon } from '../../../components/icons';
import { Text, useTheme } from '../../../theme';
import { SecureLoginCard, type LoginValues } from '../../vault/SecureLoginCard';
import type { SchoolLoginState } from '../liveModel';
import { schoolLoginCardView } from './schoolLoginCardModel';

export type SchoolLoginTake = () => LoginValues;

export interface SchoolLoginCardProps {
  site: SchoolLoginSite;
  variant: SchoolLoginCardVariant;
  state: SchoolLoginState;
  onConnect?: (take: SchoolLoginTake) => void;
  onLater?: () => void;
  error?: string | null;
  saving?: boolean;
}

/**
 * 대화 안 학교 계정 연결 카드 껍데기(P41).
 * SecureLoginCard의 입력칸 두 개를 그대로 재사용하며, 값은 ref로만 넘기고 이 컴포넌트는 꺼내지 않는다.
 * 금고 저장은 상위 처리기(onConnect) 몫이다(D-318).
 */
export function SchoolLoginCard({
  site,
  variant,
  state,
  onConnect,
  onLater,
  error,
  saving = false,
}: SchoolLoginCardProps) {
  const { colors } = useTheme();
  const takeRef = useRef<SchoolLoginTake | null>(null);
  const [valid, setValid] = useState(false);

  const view = schoolLoginCardView({
    site,
    variant,
    state,
    valid,
    saving,
    hasOnConnect: Boolean(onConnect),
    hasOnLater: Boolean(onLater),
    error,
  });

  if (view.collapsed) {
    if (view.state === 'done') {
      return (
        <Card kind="chat">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: colors.accentSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="check" size={14} color={colors.accentText} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="statusLine" style={{ fontWeight: '600', color: colors.fg }}>
                {view.title}
              </Text>
              <Text variant="footnote" style={{ color: colors.fg2 }}>
                {view.note}
              </Text>
            </View>
          </View>
        </Card>
      );
    }
    return (
      <Card kind="chat">
        <Text variant="subhead" style={{ color: colors.fg2 }}>
          {view.line}
        </Text>
      </Card>
    );
  }

  const handleConnect = () => {
    if (view.connectDisabled || !onConnect || !takeRef.current) return;
    onConnect(takeRef.current);
  };

  const handleLater = () => {
    if (view.laterDisabled || !onLater) return;
    onLater();
  };

  return (
    <Card kind="chat">
      <StatusTag tone="fill">{view.chip}</StatusTag>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {view.title}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
        {view.description}
      </Text>
      <View style={{ marginTop: 12 }}>
        <SecureLoginCard onValidChange={setValid} takeRef={takeRef} />
      </View>
      {view.error ? (
        <Text
          variant="footnote"
          accessibilityRole="alert"
          style={{ color: colors.destructive, marginTop: 8 }}
        >
          {view.error}
        </Text>
      ) : null}
      <View style={{ gap: 6, marginTop: 12 }}>
        <Button
          variant="primary"
          title={view.connectLabel}
          disabled={view.connectDisabled}
          onPress={handleConnect}
        />
        <Button
          variant="ghost"
          title={view.laterLabel}
          disabled={view.laterDisabled}
          onPress={handleLater}
        />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
        <Icon name="lock" size={14} color={colors.fg2} />
        <Text variant="footnote" style={{ color: colors.fg2, flex: 1 }}>
          {view.lockNote}
        </Text>
      </View>
    </Card>
  );
}
