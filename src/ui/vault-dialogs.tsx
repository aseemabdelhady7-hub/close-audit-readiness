import { useState } from 'react';
import { useI18n } from '../i18n';
import { session } from '../state/session';
import { useStore } from '../state/store';
import { MIN_PASSWORD_LENGTH } from '../vault/crypto';
import { Button, Check, Dialog, ErrorText, Field, Notice, useAction } from './kit';

/** Two matching fields with a shared "show" toggle. `value` is null until they are usable. */
function useNewPassword(label: string) {
  const { t } = useI18n();
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [shown, setShown] = useState(false);
  const type = shown ? 'text' : 'password';
  const mismatch = second !== '' && first !== second;
  const longEnough = [...first].length >= MIN_PASSWORD_LENGTH;
  return {
    value: longEnough && first === second ? first : null,
    fields: (
      <div className="stack-tight">
        <Field
          label={label}
          help={t('pw.newHelp')}
          type={type}
          autoComplete="new-password"
          value={first}
          onChange={(e) => setFirst(e.target.value)}
        />
        <Field
          label={t('pw.repeat')}
          type={type}
          autoComplete="new-password"
          value={second}
          onChange={(e) => setSecond(e.target.value)}
        />
        {mismatch && <ErrorText>{t('pw.mismatch')}</ErrorText>}
        <Check label={t('pw.show')} checked={shown} onChange={setShown} />
      </div>
    ),
  };
}

export function CreateVaultDialog({ onClose }: { onClose(): void }) {
  const { t } = useI18n();
  const { busy, onSubmit, errorText } = useAction();
  const password = useNewPassword(t('pw.new'));
  const [understood, setUnderstood] = useState(false);
  return (
    <Dialog title={t('pw.title')} onClose={onClose}>
      <form
        className="stack"
        onSubmit={onSubmit(async () => {
          if (!password.value || !understood) return;
          await session.createVault(password.value);
          onClose();
        })}
      >
        {password.fields}
        <Notice tone="warn" title={t('pw.warnTitle')}>
          {t('pw.warnBody')}
        </Notice>
        <Check label={t('pw.ack')} checked={understood} onChange={setUnderstood} />
        {errorText && <ErrorText>{errorText}</ErrorText>}
        <div className="actions">
          <Button kind="primary" type="submit" disabled={busy || !password.value || !understood}>
            {busy ? t('common.working') : t('pw.save')}
          </Button>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
        </div>
      </form>
    </Dialog>
  );
}

export function ChangePasswordDialog(props: { onClose(): void; onDone(): void }) {
  const { t } = useI18n();
  const { busy, onSubmit, errorText } = useAction();
  const [current, setCurrent] = useState('');
  const password = useNewPassword(t('pw.next'));
  const [understood, setUnderstood] = useState(false);
  return (
    <Dialog title={t('pw.change')} onClose={props.onClose}>
      <form
        className="stack"
        onSubmit={onSubmit(async () => {
          if (!password.value || !understood) return;
          await session.changePassword(current, password.value);
          props.onDone();
        })}
      >
        <Field
          label={t('pw.current')}
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
        {password.fields}
        <Notice tone="warn" title={t('pw.warnTitle')}>
          {t('pw.changeNote')}
        </Notice>
        <Check label={t('pw.ack')} checked={understood} onChange={setUnderstood} />
        {errorText && <ErrorText>{errorText}</ErrorText>}
        <div className="actions">
          <Button
            kind="primary"
            type="submit"
            disabled={busy || !current || !password.value || !understood}
          >
            {busy ? t('common.working') : t('pw.change')}
          </Button>
          <Button onClick={props.onClose}>{t('common.cancel')}</Button>
        </div>
      </form>
    </Dialog>
  );
}

export function RestoreDialog(props: { onClose(): void; onDone(): void }) {
  const { t } = useI18n();
  const { busy, onSubmit, errorText } = useAction();
  const { hasVault, workspaces } = useStore(session);
  const replaces = hasVault || workspaces.length > 0;
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const ready = file && password && (agreed || !replaces);
  return (
    <Dialog title={t('restore.title')} onClose={props.onClose}>
      <form
        className="stack"
        onSubmit={onSubmit(async () => {
          if (!file || !ready) return;
          await session.importBackup(await file.arrayBuffer(), password);
          props.onDone();
        })}
      >
        <Field
          label={t('restore.file')}
          type="file"
          accept=".ftcar"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <Field
          label={t('restore.password')}
          type="password"
          autoComplete="off"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {replaces && (
          <>
            <Notice tone="warn">{t('restore.replace')}</Notice>
            <Check label={t('restore.replaceAck')} checked={agreed} onChange={setAgreed} />
          </>
        )}
        {errorText && <ErrorText>{errorText}</ErrorText>}
        <div className="actions">
          <Button kind="primary" type="submit" disabled={busy || !ready}>
            {busy ? t('common.working') : t('restore.action')}
          </Button>
          <Button onClick={props.onClose}>{t('common.cancel')}</Button>
        </div>
      </form>
    </Dialog>
  );
}

export function EraseDialog(props: { onClose(): void; onDone(): void }) {
  const { t } = useI18n();
  const { busy, onSubmit, errorText } = useAction();
  const [typed, setTyped] = useState('');
  const word = t('set.eraseWord');
  const confirmed = typed.trim().toLowerCase() === word;
  return (
    <Dialog title={t('set.eraseTitle')} onClose={props.onClose}>
      <form
        className="stack"
        onSubmit={onSubmit(async () => {
          if (!confirmed) return;
          await session.wipe();
          props.onDone();
        })}
      >
        <p>{t('set.eraseBody')}</p>
        <Field
          label={t('set.eraseConfirm', { word })}
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
        {errorText && <ErrorText>{errorText}</ErrorText>}
        <div className="actions">
          <Button kind="danger" type="submit" disabled={busy || !confirmed}>
            {busy ? t('common.working') : t('set.eraseAction')}
          </Button>
          <Button onClick={props.onClose}>{t('common.cancel')}</Button>
        </div>
      </form>
    </Dialog>
  );
}
