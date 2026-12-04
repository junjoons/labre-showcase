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
  /** 처음 금고를 만들었을 때 한 번만 보이는 복구 코드. 있으면 입력칸 대신 이 단계가 먼저 보인다 */
  recoveryCode?: string | null;
  /** 복구 코드를 적었다(그제야 저장이 이어진다) */
  onRecoveryAck?: () => void;
  /** 이 기기에 금고 키가 없을 때: 카드에서 풀지 않고 금고 화면으로 보낸다 */
  onOpenVault?: () => void;
}

/**
 * 대화 안 학교 계정 연결 카드 껍데기(P41).
 * SecureLoginCard의 입력칸 두 개를 그대로 재사용하며, 값은 ref로만 넘기고 이 컴포넌트는 꺼내지 않는다.
 * 금고 저장은 상위 처리기(onConnect) 몫이다(D-318). 복구 코드 단계 동안에도 입력칸은 숨겨 둘 뿐 그대로 있어 값이 남는다.
 */
export function SchoolLoginCard({
  site,
  variant,
  state,
  onConnect,
  onLater,
  error,
  saving = false,
  recoveryCode,
  onRecoveryAck,
  onOpenVault,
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
      {recoveryCode ? (
        <View style={{ gap: 10, marginTop: 8 }}>
          <Text variant="bodyStrong" style={{ fontWeight: '700' }}>
            복구 코드
          </Text>
          <Text variant="title2" selectable style={{ fontWeight: '700' }}>
            {recoveryCode}
          </Text>
          <Text variant="subhead" style={{ color: colors.fg2 }}>
            이 화면에서 한 번만 보여 줘요. 종이에 적어 두세요. 잃으면 새 기기에서 금고를 되살릴 수
            없어요
          </Text>
          <Button variant="primary" title="적어 뒀어요" onPress={() => onRecoveryAck?.()} />
        </View>
      ) : null}
      {/* 복구 코드 단계에서도 칸은 지우지 않고 숨긴다(ref의 값을 이어서 쓴다) */}
      <View style={{ display: recoveryCode ? 'none' : 'flex' }}>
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
          {onOpenVault ? (
            <Button variant="primary" title="금고에서 복구하기" onPress={onOpenVault} />
          ) : (
            <Button
              variant="primary"
              title={view.connectLabel}
              disabled={view.connectDisabled}
              onPress={handleConnect}
            />
          )}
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
      </View>
    </Card>
  );
}
