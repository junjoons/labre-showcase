import { useState } from 'react';
import { TextInput } from 'react-native';
import { Button, Card, StatusTag } from '../../../components/display';
import { inputTextProps, Text, useTheme } from '../../../theme';

/** 보낸 값은 입력칸에서 바로 지운다. 성공하든 실패하든 이 화면에 남기지 않는다. */
export function OtpCard({
  reason,
  onSubmit,
  onOpenLive,
}: {
  reason: string;
  onSubmit: (code: string) => Promise<boolean>;
  onOpenLive: () => void;
}) {
  const { colors } = useTheme();
  const input = inputTextProps('headline');
  const [code, setCode] = useState('');
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState(false);
  const ready = /^[A-Za-z0-9]{4,12}$/.test(code.trim());
  const send = () => {
    if (!ready) return;
    const value = code.trim();
    setCode('');
    setFailed(false);
    onSubmit(value).then(
      (ok) => (ok ? setSent(true) : setFailed(true)),
      () => setFailed(true),
    );
  };
  return (
    <Card kind="chat">
      <StatusTag tone="changed">인증번호</StatusTag>
      <Text variant="bodyStrong" style={{ fontWeight: '700', marginTop: 10 }}>
        {reason}
      </Text>
      <Text variant="subhead" style={{ color: colors.fg2, marginTop: 4 }}>
        내가 로그인하려던 사이트가 아니면 입력하지 말고 라이브 뷰로 확인해 주세요.
      </Text>
      {sent ? (
        <Text variant="subhead" style={{ color: colors.fg2, marginTop: 8 }}>
          보냈어요. Labre가 입력하고 이어서 진행해요.
        </Text>
      ) : (
        <>
          <TextInput
            accessibilityLabel="인증번호"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            autoCorrect={false}
            autoCapitalize="none"
            maxLength={12}
            {...input}
            style={[
              input.style,
              {
                minHeight: 44,
                borderRadius: 12,
                paddingHorizontal: 14,
                marginTop: 10,
                color: colors.fg,
                backgroundColor: colors.fill,
              },
            ]}
          />
          {failed ? (
            <Text variant="subhead" style={{ color: colors.fg2, marginTop: 6 }}>
              보내지 못했어요. 다시 입력해 주세요.
            </Text>
          ) : null}
          <Button title="보내기" onPress={send} />
          <Button variant="secondary" title="라이브 뷰로 가기" onPress={onOpenLive} />
        </>
      )}
    </Card>
  );
}
