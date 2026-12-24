import type { ReactNode } from 'react';
import { useI18n } from '../i18n';

/** The only external addresses in the app. They open on click and carry nothing. */
const REPO = 'https://github.com/aseemabdelhady7-hub/close-audit-readiness';
const FEEDBACK = `${REPO}/issues/new?template=feedback.yml`;

function External({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer" title={t('about.opens')}>
      {children}
    </a>
  );
}

export function Privacy() {
  const { t } = useI18n();
  return (
    <div className="stack">
      <h1>{t('priv.title')}</h1>
      <p className="prose">{t('priv.lead')}</p>
      <section className="panel">
        <h2>{t('priv.checkTitle')}</h2>
        <div className="checks">
          <div>
            <h3>{t('priv.checkA')}</h3>
            <p>{t('priv.checkABody')}</p>
          </div>
          <div>
            <h3>{t('priv.checkB')}</h3>
            <p>{t('priv.checkBBody')}</p>
          </div>
          <div>
            <h3>{t('priv.checkC')}</h3>
            <p>{t('priv.checkCBody')}</p>
          </div>
        </div>
      </section>
      <section className="panel">
        <h2>{t('priv.howTitle')}</h2>
        <ul className="ticks prose">
          <li>{t('priv.how1')}</li>
          <li>{t('priv.how2')}</li>
          <li>{t('priv.how3')}</li>
          <li>{t('priv.how4')}</li>
        </ul>
      </section>
      <section className="panel">
        <h2>{t('priv.limitsTitle')}</h2>
        <ul className="limits prose">
          <li>{t('priv.limit1')}</li>
          <li>{t('priv.limit2')}</li>
          <li>{t('priv.limit3')}</li>
          <li>{t('priv.limit4')}</li>
        </ul>
      </section>
    </div>
  );
}

export function About() {
  const { t } = useI18n();
  return (
    <div className="stack">
      <h1>{t('about.title')}</h1>
      <p className="prose">{t('about.body')}</p>
      <section className="panel">
        <dl className="facts-list">
          <dt>{t('about.author')}</dt>
          <dd>{t('about.authorName')}</dd>
          <dt>{t('about.version')}</dt>
          <dd>
            <bdi>{__APP_VERSION__}</bdi> ({t('app.preview')})
          </dd>
          <dt>{t('about.license')}</dt>
          <dd>
            <External href={`${REPO}/blob/main/LICENSE`}>Apache-2.0</External>
          </dd>
          <dt>{t('about.thirdParty')}</dt>
          <dd>
            <External href="./THIRD-PARTY-NOTICES.txt">
              <bdi>THIRD-PARTY-NOTICES</bdi>
            </External>
          </dd>
          <dt>{t('about.source')}</dt>
          <dd>
            <External href={REPO}>
              <bdi>{REPO.replace('https://', '')}</bdi>
            </External>
          </dd>
          <dt>{t('about.releases')}</dt>
          <dd>
            <External href={`${REPO}/releases`}>
              <bdi>GitHub Releases</bdi>
            </External>
          </dd>
        </dl>
      </section>
      <section className="panel">
        <h2>{t('about.disclaimerTitle')}</h2>
        <p className="prose">{t('about.disclaimer')}</p>
      </section>
      <section className="panel">
        <h2>{t('about.feedbackTitle')}</h2>
        <p className="prose">
          <strong>{t('about.feedbackWarn')}</strong>
        </p>
        <External href={FEEDBACK} className="button">
          {t('about.feedback')}
        </External>
        <p className="muted small">{t('about.feedbackNote')}</p>
      </section>
    </div>
  );
}
