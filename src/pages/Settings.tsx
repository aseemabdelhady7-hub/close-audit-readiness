import { useState } from 'react';
import { useI18n } from '../i18n';
import type { StringKey } from '../i18n/strings';
import { AUTO_LOCK_CHOICES, prefs } from '../state/prefs';
import { session } from '../state/session';
import { useStore } from '../state/store';
import { Button, ErrorText, Notice, Select, useAction } from '../ui/kit';
import { ChangePasswordDialog, EraseDialog, RestoreDialog } from '../ui/vault-dialogs';

function download(blob: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

export function Settings() {
  const { t } = useI18n();
  const { lang, theme, autoLockMinutes } = useStore(prefs);
  const { hasVault, status } = useStore(session);
  const [dialog, setDialog] = useState<'change' | 'restore' | 'erase' | null>(null);
  const [done, setDone] = useState<StringKey | null>(null);
  const backup = useAction();
  const unlocked = hasVault && status === 'open';
  const close = () => setDialog(null);
  const finish = (message: StringKey) => () => {
    setDialog(null);
    setDone(message);
  };

  return (
    <div className="stack">
      <h1>{t('set.title')}</h1>
      <div role="status">{done && <Notice>{t(done)}</Notice>}</div>

      <section className="panel">
        <h2>{t('set.display')}</h2>
        <div className="field-row">
          <Select
            label={t('set.language')}
            value={lang}
            options={[
              { value: 'ar', label: 'العربية' },
              { value: 'en', label: 'English' },
            ]}
            onChange={(value) => prefs.update({ lang: value })}
          />
          <Select
            label={t('set.theme')}
            value={theme}
            options={(['system', 'light', 'dark'] as const).map((value) => ({
              value,
              label: t(`set.theme.${value}`),
            }))}
            onChange={(value) => prefs.update({ theme: value })}
          />
        </div>
      </section>

      <section className="panel">
        <h2>{t('set.password')}</h2>
        {!hasVault && <p className="muted">{t('set.noVault')}</p>}
        <div className="field-row">
          <Select
            label={t('set.autoLock')}
            value={autoLockMinutes}
            options={AUTO_LOCK_CHOICES.map((count) => ({ value: count, label: t(count <= 10 ? 'set.minutesFew' : 'set.minutes', { count }) }))}
            onChange={(value) => prefs.update({ autoLockMinutes: value })}
          />
        </div>
        <p className="muted small">{t('set.autoLockNote')}</p>
        {unlocked && <Button onClick={() => setDialog('change')}>{t('pw.change')}</Button>}
      </section>

      <section className="panel">
        <h2>{t('set.backup')}</h2>
        <p className="prose">{t('set.backupBody')}</p>
        {backup.errorText && <ErrorText>{backup.errorText}</ErrorText>}
        <div className="actions">
          <Button
            disabled={!unlocked || backup.busy}
            onClick={() =>
              void backup.run(async () => {
                const day = new Date().toISOString().slice(0, 10);
                download(await session.exportBackup(), `finance-talks-backup-${day}.ftcar`);
                setDone('set.exported');
              })
            }
          >
            {t('set.export')}
          </Button>
          <Button onClick={() => setDialog('restore')}>{t('set.import')}</Button>
        </div>
      </section>

      <section className="panel">
        <h2>{t('set.erase')}</h2>
        <p className="prose">{t('set.eraseBody')}</p>
        <Button kind="danger" onClick={() => setDialog('erase')}>
          {t('set.eraseAction')}
        </Button>
      </section>

      {dialog === 'change' && <ChangePasswordDialog onClose={close} onDone={finish('pw.changed')} />}
      {dialog === 'restore' && <RestoreDialog onClose={close} onDone={finish('restore.done')} />}
      {dialog === 'erase' && <EraseDialog onClose={close} onDone={finish('set.erased')} />}
    </div>
  );
}
