import { useEffect, useRef, useState } from 'react';
import { useI18n } from './i18n';
import { Home } from './pages/Home';
import { About, Privacy } from './pages/Info';
import { Lock } from './pages/Lock';
import { Settings } from './pages/Settings';
import { prefs } from './state/prefs';
import { session } from './state/session';
import { useStore } from './state/store';
import { updates } from './state/updates';
import { Button, Notice } from './ui/kit';
import { CreateVaultDialog } from './ui/vault-dialogs';

const ROUTES = ['home', 'settings', 'privacy', 'about'] as const;
type Route = (typeof ROUTES)[number];

function currentRoute(): Route {
  const name = location.hash.replace(/^#\//, '');
  return ROUTES.find((r) => r === name) ?? 'home';
}

function useRoute(): Route {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const update = () => setRoute(currentRoute());
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  return route;
}

function useAutoLock() {
  useEffect(() => {
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];
    for (const name of events) addEventListener(name, session.touch, { passive: true });
    document.addEventListener('visibilitychange', session.checkIdle);
    const timer = setInterval(session.checkIdle, 5_000);
    return () => {
      for (const name of events) removeEventListener(name, session.touch);
      document.removeEventListener('visibilitychange', session.checkIdle);
      clearInterval(timer);
    };
  }, []);
}

/** Asks before closing the page while something on screen is not stored yet. */
function useCloseGuard(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    const guard = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener('beforeunload', guard);
    return () => removeEventListener('beforeunload', guard);
  }, [unsaved]);
}

function Mark() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M4 7h26M4 14h12M4 21h7M4 28h7" strokeWidth="2" opacity="0.45" />
      <path d="M14 22l5 6 11-15" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SaveState() {
  const { t } = useI18n();
  const { status, hasVault, workspaces, save } = useStore(session);
  if (status === 'loading' || (!hasVault && workspaces.length === 0)) return null;
  const [tone, text] =
    status === 'locked'
      ? (['', t('state.locked')] as const)
      : !hasVault
        ? (['warn', t('state.memory')] as const)
        : save === 'failed'
          ? (['bad', t('state.failed')] as const)
          : save === 'saving'
            ? (['', t('state.saving')] as const)
            : (['good', t('state.saved')] as const);
  return (
    <span className="save-state" data-tone={tone} role="status">
      {text}
    </span>
  );
}

export function App() {
  const { t, lang } = useI18n();
  const route = useRoute();
  const { status, hasVault, workspaces, save } = useStore(session);
  const { ready: updateReady } = useStore(updates);
  const [saving, setSaving] = useState(false);
  const main = useRef<HTMLElement>(null);
  const inMemory = status === 'open' && !hasVault && workspaces.length > 0;
  const unsaved = inMemory || save !== 'idle';
  useAutoLock();
  useCloseGuard(unsaved);

  const title = `${t(`nav.${route}`)} · ${t('app.name')}`;
  useEffect(() => {
    document.title = title;
  }, [title]);

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) firstRender.current = false;
    else {
      main.current?.focus();
      scrollTo(0, 0);
    }
  }, [route]);

  return (
    <div className="shell">
      <a
        className="skip"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        {t('app.skip')}
      </a>
      <aside className="rail">
        <div className="brand">
          <Mark />
          <div>
            <strong>{t('app.name')}</strong>
            <span>{t('app.tagline')}</span>
          </div>
        </div>
        <nav aria-label={t('nav.label')}>
          <ul className="nav">
            {ROUTES.map((name) => (
              <li key={name}>
                <a href={`#/${name}`} aria-current={name === route ? 'page' : undefined}>
                  {t(`nav.${name}`)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="rail-foot">
          <bdi>v{__APP_VERSION__}</bdi>
          <br />
          {t('app.preview')}
        </p>
      </aside>
      <div className="main">
        <header className="topbar">
          <SaveState />
          {hasVault && status === 'open' && (
            <Button kind="quiet" onClick={() => void session.lock()}>
              {t('state.lock')}
            </Button>
          )}
          <Button
            kind="quiet"
            lang={lang === 'ar' ? 'en' : 'ar'}
            onClick={() => prefs.update({ lang: lang === 'ar' ? 'en' : 'ar' })}
          >
            {t('nav.language')}
          </Button>
        </header>
        <main className="content stack" ref={main} tabIndex={-1}>
          {updateReady && (
            <Notice
              action={
                <Button disabled={unsaved} onClick={() => updates.apply()}>
                  {t('update.apply')}
                </Button>
              }
            >
              {t('update.ready')} {unsaved && t('update.unsaved')}
            </Notice>
          )}
          {inMemory && (
            <Notice
              tone="warn"
              title={t('memory.title')}
              action={
                <Button kind="primary" onClick={() => setSaving(true)}>
                  {t('memory.action')}
                </Button>
              }
            >
              {t('memory.body')}
            </Notice>
          )}
          {save === 'failed' && (
            <Notice
              tone="bad"
              title={t('state.failed')}
              action={<Button onClick={() => void session.retrySave()}>{t('common.retry')}</Button>}
            >
              {t('failed.body')}
            </Notice>
          )}
          {route === 'privacy' ? (
            <Privacy />
          ) : route === 'about' ? (
            <About />
          ) : status === 'loading' ? (
            <p className="muted">{t('app.loading')}</p>
          ) : status === 'locked' ? (
            <Lock />
          ) : route === 'settings' ? (
            <Settings />
          ) : (
            <Home />
          )}
        </main>
        <footer className="disclaimer">{t('app.disclaimer')}</footer>
      </div>
      {saving && inMemory && <CreateVaultDialog onClose={() => setSaving(false)} />}
    </div>
  );
}
