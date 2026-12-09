// QA 빌드(EXPO_PUBLIC_QA=1) 전용 호스트(D-612·D-613·D-614·D-615). 일반 번들에는 들어가지 않는다.
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Settings } from 'react-native';
import { AccountAddressScreen } from './AccountAddressScreen';
import { AccountDetailScreen } from './AccountDetailScreen';
import { AccountSitesScreen } from './AccountSitesScreen';
import { AccountsListScreen } from './AccountsListScreen';
import { sitePickerRows, type PickerCategory } from './accountsListModel';
import { addressViewState, type AddressViewState } from './addressScreenModel';
import type { LoginValues } from './ConnectForm';
import {
  qaAccountsSceneData,
  type QaAccountsScene,
  type QaDetailSceneData,
  type QaListSceneData,
} from './qaAccountsScene';
import {
  ChangePasswordSheet,
  DeleteSheet,
  RecoveryCodeSheet,
  RestoreSheet,
  StopAllSheet,
} from './sheets';

const noop = () => undefined;

export function AccountsQaHost({ scene }: { scene: QaAccountsScene }) {
  const router = useRouter();
  const data = useMemo(() => qaAccountsSceneData(scene), [scene]);
  // -qaScrollEnd 1: 목록·상세를 맨 아래로 내린 정지 캡처(D-617).
  const qaScrollEnd = useMemo(() => Number(Settings.get('qaScrollEnd')) === 1, []);
  const initialValid =
    data.screen === 'sites' ? false : data.screen === 'sheet' ? data.backdrop.valid : data.valid;
  const initialSheetValid =
    data.screen === 'sheet' && (data.sheet.kind === 'password' || data.sheet.kind === 'restore')
      ? data.sheet.valid
      : false;
  const [valid, setValid] = useState(initialValid);
  const [sheetValid, setSheetValid] = useState(initialSheetValid);
  const [category, setCategory] = useState<PickerCategory>(
    data.screen === 'sites' ? data.category : 'all',
  );
  const [query, setQuery] = useState(data.screen === 'sites' ? data.query : '');
  const [addressState, setAddressState] = useState<AddressViewState>(
    data.screen === 'address' ? data.addressState : { kind: 'empty' },
  );
  // 값 getter를 받기만 하고 QA 호스트에서는 절대 부르지 않는다.
  const takeRef = useRef<(() => LoginValues) | null>(null);
  const passwordTakeRef = useRef<(() => string) | null>(null);
  const sheetTakeRef = useRef<(() => string) | null>(null);

  useEffect(() => {
    setValid(initialValid);
    setSheetValid(initialSheetValid);
    if (data.screen === 'sites') {
      setCategory(data.category);
      setQuery(data.query);
    } else if (data.screen === 'address') {
      setAddressState(data.addressState);
    }
  }, [data, initialSheetValid, initialValid, scene]);

  const pickerRows = useMemo(() => sitePickerRows([], query, category), [query, category]);

  const onBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };

  const renderDetail = (d: QaDetailSceneData) => {
    const isConnect = d.view.mode === 'connect';
    const isLocked = d.view.mode === 'connected' && Boolean(d.view.passwordBand);
    return (
      <AccountDetailScreen
        view={d.view}
        siteKey={d.siteKey}
        forgotUrl={d.forgotUrl}
        toast={d.toast}
        biometric="face"
        onBack={onBack}
        form={
          isConnect
            ? {
                saving: d.saving,
                error: null,
                valid: d.saving ? true : valid,
                onValidChange: setValid,
                takeRef,
                onSubmit: noop,
              }
            : undefined
        }
        passwordForm={
          isLocked
            ? {
                saving: d.saving,
                error: null,
                valid: d.saving ? true : valid,
                onValidChange: setValid,
                takeRef: passwordTakeRef,
                onSubmit: noop,
              }
            : undefined
        }
        onChangePassword={noop}
        onToggleAuto={noop}
        onReenable={noop}
        onDelete={noop}
        onSecurityNote={noop}
        qaScrollEnd={qaScrollEnd}
      />
    );
  };

  const renderList = (d: QaListSceneData) => (
    <AccountsListScreen
      view={d.view}
      toast={d.toast}
      biometric="face"
      onBack={onBack}
      form={{
        saving: d.saving,
        error: null,
        valid: d.saving ? true : valid,
        onValidChange: setValid,
        takeRef,
        onSubmit: noop,
        autoFocusPassword: d.autoFocusPassword,
      }}
      onOpenItem={noop}
      onReenable={noop}
      onOpenSites={noop}
      onOpenAddress={noop}
      onOpenRecovery={noop}
      onOpenLog={noop}
      onStopAll={noop}
      onRestartAll={noop}
      onSecurityNote={noop}
      qaScrollEnd={qaScrollEnd}
    />
  );

  if (data.screen === 'sites') {
    return (
      <AccountSitesScreen
        rows={pickerRows}
        category={category}
        query={query}
        onCategory={setCategory}
        onQuery={setQuery}
        onPick={noop}
        onOpenAddress={noop}
        onBack={onBack}
      />
    );
  }

  if (data.screen === 'address') {
    return (
      <AccountAddressScreen
        onBack={onBack}
        addressState={addressState}
        onAddressText={(text) => setAddressState(addressViewState(text))}
        form={{
          saving: data.saving,
          error: null,
          valid: data.saving ? true : valid,
          onValidChange: setValid,
          takeRef,
          onSubmit: noop,
        }}
        biometric="face"
        onOpenListed={noop}
      />
    );
  }

  if (data.screen === 'detail') {
    return renderDetail(data);
  }

  if (data.screen === 'sheet') {
    const backdrop =
      data.backdrop.screen === 'detail' ? renderDetail(data.backdrop) : renderList(data.backdrop);
    const { sheet } = data;
    return (
      <>
        {backdrop}
        {sheet.kind === 'recovery' ? (
          <RecoveryCodeSheet visible code={sheet.code} onAck={noop} onLater={noop} />
        ) : sheet.kind === 'password' ? (
          <ChangePasswordSheet
            visible
            siteKey={sheet.siteKey}
            siteName={sheet.siteName}
            hint={sheet.hint}
            saving={sheet.saving}
            error={null}
            valid={sheet.saving ? true : sheetValid}
            biometric="face"
            onValidChange={setSheetValid}
            takeRef={sheetTakeRef}
            onSubmit={noop}
            onCancel={noop}
          />
        ) : sheet.kind === 'stop' ? (
          <StopAllSheet visible busy={sheet.busy} onConfirm={noop} onCancel={noop} />
        ) : sheet.kind === 'delete' ? (
          <DeleteSheet
            visible
            siteKey={sheet.siteKey}
            siteName={sheet.siteName}
            busy={sheet.busy}
            onConfirm={noop}
            onCancel={noop}
          />
        ) : (
          <RestoreSheet
            visible
            saving={sheet.saving}
            error={null}
            valid={sheet.saving ? true : sheetValid}
            biometric="face"
            onValidChange={setSheetValid}
            takeRef={sheetTakeRef}
            onSubmit={noop}
            onCancel={noop}
            initialLostOpen={sheet.lostOpen}
          />
        )}
      </>
    );
  }

  return renderList(data);
}
