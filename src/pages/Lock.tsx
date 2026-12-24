import { useState } from 'react';
import { useI18n } from '../i18n';
import { session } from '../state/session';
import { useStore } from '../state/store';
import { Button, ErrorText, Field, Notice, useAction } from '../ui/kit';
import { EraseDialog, RestoreDialog } from '../ui/vault-dialogs';

export function Lock() {
  const { t } = useI18n();
  const { lockReason } = useStore(session);
  const { busy, onSubmit, errorText } = useAction();
  const [password, setPassword] = useState('');
  const [dialog, setDialog] = useState<'restore' | 'erase' | null>(null);
  const close = () => setDialog(null);
  return (
    <div className="lock stack">
      <h1>{t('lock.title')}</h1>
      {lockReason && <Notice>{t(`lock.${lockReason}`)}</Notice>}
      <form className="panel" onSubmit={onSubmit(() => session.unlock(password))}>
        <Field
          label={t('pw.new')}
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {errorText && <ErrorText>{errorText}</ErrorText>}
        <Button kind="primary" type="submit" disabled={busy || !password}>
          {busy ? t('common.working') : t('lock.open')}
        </Button>
      </form>
      <details>
        <summary>{t('lock.forgot')}</summary>
        <div className="stack-tight">
          <p className="muted">{t('lock.forgotBody')}</p>
          <div className="actions">
            <Button onClick={() => setDialog('restore')}>{t('set.import')}</Button>
            <Button kind="danger" onClick={() => setDialog('erase')}>
              {t('set.eraseAction')}
            </Button>
          </div>
        </div>
      </details>
      {dialog === 'restore' && <RestoreDialog onClose={close} onDone={close} />}
      {dialog === 'erase' && <EraseDialog onClose={close} onDone={close} />}
    </div>
  );
}
