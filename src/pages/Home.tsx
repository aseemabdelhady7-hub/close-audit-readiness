import { useState } from 'react';
import { monthName, useI18n } from '../i18n';
import {
  checkDetails,
  CURRENCIES,
  type DetailsProblem,
  type Workspace,
  type WorkspaceDetails,
} from '../model/workspace';
import { session } from '../state/session';
import { useStore } from '../state/store';
import { Button, Dialog, ErrorText, Field, Select } from '../ui/kit';
import { RestoreDialog } from '../ui/vault-dialogs';

type Open = { kind: 'form'; workspace?: Workspace } | { kind: 'delete'; workspace: Workspace } | { kind: 'restore' };

export function Home() {
  const { workspaces } = useStore(session);
  const [dialog, setDialog] = useState<Open | null>(null);
  const close = () => setDialog(null);
  return (
    <>
      {workspaces.length === 0 ? (
        <Welcome onCreate={() => setDialog({ kind: 'form' })} onRestore={() => setDialog({ kind: 'restore' })} />
      ) : (
        <WorkspaceList workspaces={workspaces} onOpen={setDialog} />
      )}
      {dialog?.kind === 'form' && <WorkspaceForm workspace={dialog.workspace} onClose={close} />}
      {dialog?.kind === 'delete' && <DeleteDialog workspace={dialog.workspace} onClose={close} />}
      {dialog?.kind === 'restore' && <RestoreDialog onClose={close} onDone={close} />}
    </>
  );
}

function Welcome(props: { onCreate(): void; onRestore(): void }) {
  const { t } = useI18n();
  return (
    <div className="stack">
      <section className="welcome">
        <h1>{t('welcome.title')}</h1>
        <p className="prose">{t('welcome.body')}</p>
        <div className="actions">
          <Button kind="primary" onClick={props.onCreate}>
            {t('welcome.start')}
          </Button>
          <Button onClick={props.onRestore}>{t('welcome.restore')}</Button>
        </div>
        <ul className="facts">
          <li>{t('welcome.fact1')}</li>
          <li>{t('welcome.fact2')}</li>
          <li>{t('welcome.fact3')}</li>
          <li>
            <a href="#/privacy">{t('welcome.how')}</a>
          </li>
        </ul>
      </section>
      <section className="panel">
        <h2>{t('welcome.nextTitle')}</h2>
        <p className="prose muted">{t('welcome.nextBody')}</p>
      </section>
    </div>
  );
}

function WorkspaceList(props: { workspaces: Workspace[]; onOpen(dialog: Open): void }) {
  const { t, lang } = useI18n();
  return (
    <div className="stack">
      <div className="head">
        <h1>{t('ws.listTitle')}</h1>
        <Button kind="primary" onClick={() => props.onOpen({ kind: 'form' })}>
          {t('ws.new')}
        </Button>
      </div>
      <ul className="rows">
        {props.workspaces.map((workspace) => (
          <li key={workspace.id}>
            <div>
              <h2>{workspace.name}</h2>
              <p className="muted small facts">
                <span>{workspace.currency}</span>
                <span>{t('ws.entityCount', { count: workspace.entities.length })}</span>
                <span>{t('ws.yearStarts', { month: monthName(lang, workspace.fiscalYearStart) })}</span>
              </p>
            </div>
            <div className="actions">
              <Button onClick={() => props.onOpen({ kind: 'form', workspace })}>{t('ws.edit')}</Button>
              <Button kind="danger" onClick={() => props.onOpen({ kind: 'delete', workspace })}>
                {t('ws.delete')}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <section className="panel">
        <h2>{t('welcome.nextTitle')}</h2>
        <p className="prose muted">{t('welcome.nextBody')}</p>
      </section>
    </div>
  );
}

function WorkspaceForm({ workspace, onClose }: { workspace?: Workspace; onClose(): void }) {
  const { t, lang } = useI18n();
  const [details, setDetails] = useState<WorkspaceDetails>(
    () =>
      workspace ?? {
        name: '',
        currency: 'SAR',
        fiscalYearStart: 1,
        entities: [{ id: crypto.randomUUID(), code: '01', name: t('ws.entityDefault') }],
      },
  );
  const [problem, setProblem] = useState<DetailsProblem | null>(null);
  const { name, currency, fiscalYearStart, entities } = details;
  const patch = (change: Partial<WorkspaceDetails>) => setDetails({ ...details, ...change });

  const submit = () => {
    const found = checkDetails(details);
    setProblem(found);
    if (found) return;
    const clean: WorkspaceDetails = {
      name: name.trim(),
      currency,
      fiscalYearStart,
      entities: entities.map((e) => ({ id: e.id, code: e.code.trim(), name: e.name.trim() })),
    };
    if (workspace) session.updateWorkspace(workspace.id, clean);
    else session.addWorkspace(clean);
    onClose();
  };

  return (
    <Dialog title={workspace ? workspace.name : t('ws.new')} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field label={t('ws.name')} value={name} onChange={(e) => patch({ name: e.target.value })} />
        <div className="field-row">
          <Select
            label={t('ws.currency')}
            value={currency}
            options={CURRENCIES.map((c) => ({ value: c, label: c }))}
            onChange={(value) => patch({ currency: value })}
          />
          <Select
            label={t('ws.fiscalStart')}
            value={fiscalYearStart}
            options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: monthName(lang, i + 1) }))}
            onChange={(value) => patch({ fiscalYearStart: value })}
          />
        </div>
        <fieldset className="stack-tight">
          <legend className="legend">{t('ws.entities')}</legend>
          <p className="muted small">{t('ws.entitiesHelp')}</p>
          {entities.map((entity) => {
            const edit = (change: { code?: string; name?: string }) =>
              patch({ entities: entities.map((e) => (e.id === entity.id ? { ...e, ...change } : e)) });
            return (
              <div className="entity" key={entity.id}>
                <Field label={t('ws.entityCode')} value={entity.code} onChange={(e) => edit({ code: e.target.value })} />
                <Field label={t('ws.entityName')} value={entity.name} onChange={(e) => edit({ name: e.target.value })} />
                <Button
                  kind="danger"
                  disabled={entities.length === 1}
                  aria-label={t('ws.entityRemove', { name: entity.name || entity.code })}
                  onClick={() => patch({ entities: entities.filter((e) => e.id !== entity.id) })}
                >
                  {t('ws.delete')}
                </Button>
              </div>
            );
          })}
          <div>
            <Button
              onClick={() => patch({ entities: [...entities, { id: crypto.randomUUID(), code: '', name: '' }] })}
            >
              {t('ws.entityAdd')}
            </Button>
          </div>
        </fieldset>
        {problem && <ErrorText>{t(`ws.problem.${problem}`)}</ErrorText>}
        <div className="actions">
          <Button kind="primary" type="submit">
            {workspace ? t('common.saveChanges') : t('ws.create')}
          </Button>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
        </div>
      </form>
    </Dialog>
  );
}

function DeleteDialog({ workspace, onClose }: { workspace: Workspace; onClose(): void }) {
  const { t } = useI18n();
  return (
    <Dialog title={t('ws.deleteTitle', { name: workspace.name })} onClose={onClose}>
      <p>{t('ws.deleteBody')}</p>
      <div className="actions">
        <Button
          kind="danger"
          onClick={() => {
            session.removeWorkspace(workspace.id);
            onClose();
          }}
        >
          {t('ws.deleteConfirm')}
        </Button>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
      </div>
    </Dialog>
  );
}
