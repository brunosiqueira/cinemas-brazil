import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  aggregateAnnualStatuses,
  type AnnualStatusCounts,
} from './data/annual-status';
import {
  aggregateDistributorRevenue,
  type DistributorRevenueDataset,
} from './data/distributor-revenue';
import {
  DatasetValidationError,
  type DatasetValidationCode,
} from './data/validation-error';

const AnnualChart = lazy(() => import('./components/AnnualChart'));
const CountryRevenueChart = lazy(() => import('./components/CountryRevenueChart'));
const WorldGlobe = lazy(() => import('./components/WorldGlobe'));
const dataUrl = `${import.meta.env.BASE_URL}data/complexos-cinematograficos-evolucao-anual.json`;
const distributorRevenueUrl = `${import.meta.env.BASE_URL}data/lancamentos-comerciais-por-distribuidoras.json`;

function getRoute(): 'overview' | 'world' {
  const baseUrl = import.meta.env.BASE_URL;
  const routeQuery = new URLSearchParams(window.location.search).get('route');
  let pathname = window.location.pathname;

  if (baseUrl !== '/' && pathname.startsWith(baseUrl)) {
    pathname = pathname.slice(baseUrl.length);
    pathname = pathname ? `/${pathname.replace(/^\/+/, '')}` : '/';
  }

  if (routeQuery) pathname = `/${routeQuery.replace(/^\/+/, '')}`;
  return pathname.replace(/\/+$/, '') === '/overview' ? 'overview' : 'world';
}

function navigateTo(path: 'overview' | 'world') {
  const baseUrl = import.meta.env.BASE_URL;
  const nextPath = path === 'world'
    ? baseUrl
    : `${baseUrl}overview`;
  window.history.pushState({}, '', nextPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

type LoadError = {
  key:
    | 'errors.annualLoad'
    | 'errors.annualHttp'
    | 'errors.revenueLoad'
    | 'errors.revenueHttp'
    | `errors.${DatasetValidationCode}`;
  values?: { row?: number; status?: number };
};

function App() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? 'pt-BR';
  const [counts, setCounts] = useState<AnnualStatusCounts[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LoadError | null>(null);
  const [distributorDataset, setDistributorDataset] = useState<DistributorRevenueDataset | null>(null);
  const [distributorLoading, setDistributorLoading] = useState(true);
  const [distributorError, setDistributorError] = useState<LoadError | null>(null);
  const [selectedCountry, setSelectedCountry] = useState('BRASIL');
  const [route, setRoute] = useState(getRoute);
  const [worldInfoOpen, setWorldInfoOpen] = useState(false);

  useEffect(() => {
    const handleRouteChange = () => setRoute(getRoute());
    window.addEventListener('popstate', handleRouteChange);
    return () => window.removeEventListener('popstate', handleRouteChange);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = route === 'world' ? t('world.title') : t('app.documentTitle');
    document.querySelector('meta[name="description"]')?.setAttribute(
      'content',
      t('app.metaDescription'),
    );
  }, [locale, route, t]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      try {
        const response = await fetch(dataUrl, { signal: controller.signal });
        if (!response.ok) {
          setError({ key: 'errors.annualHttp', values: { status: response.status } });
          return;
        }
        const payload: unknown = await response.json();
        setCounts(aggregateAnnualStatuses(payload));
      } catch (cause) {
        if (controller.signal.aborted) return;
        setError(
          cause instanceof DatasetValidationError
            ? { key: `errors.${cause.code}`, values: { row: cause.row } }
            : { key: 'errors.annualLoad' },
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadData();
    return () => controller.abort();
  }, [i18n]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDistributorData() {
      try {
        const response = await fetch(distributorRevenueUrl, { signal: controller.signal });
        if (!response.ok) {
          setDistributorError({
            key: 'errors.revenueHttp',
            values: { status: response.status },
          });
          return;
        }
        const payload: unknown = await response.json();
        setDistributorDataset(aggregateDistributorRevenue(payload));
      } catch (cause) {
        if (controller.signal.aborted) return;
        setDistributorError(
          cause instanceof DatasetValidationError
            ? { key: `errors.${cause.code}`, values: { row: cause.row } }
            : { key: 'errors.revenueLoad' },
        );
      } finally {
        if (!controller.signal.aborted) setDistributorLoading(false);
      }
    }

    void loadDistributorData();
    return () => controller.abort();
  }, [i18n]);

  if (route === 'world') {
    return (
      <main className={worldInfoOpen ? 'world-page world-info-open' : 'world-page'}>
        <div className="world-toolbar">
          <nav className="route-nav" aria-label={t('app.routeLabel')}>
            <button
              type="button"
              className="route-link active"
              aria-current="page"
              onClick={() => navigateTo('world')}
            >
              {t('app.worldRoute')}
            </button>
            <button
              type="button"
              className="route-link"
              onClick={() => navigateTo('overview')}
            >
              {t('app.overviewRoute')}
            </button>
          </nav>
          <header className="world-page-title">
            <p className="eyebrow">{t('world.eyebrow')}</p>
            <h1>{t('world.title')}</h1>
            <section
              id="world-data-info"
              className="world-page-description"
              aria-labelledby="world-info-toggle"
              hidden={!worldInfoOpen}
            >
              {t('world.intro')}
            </section>
          </header>
          <div className="world-top-right-controls">
            {import.meta.env.DEV && (
              <div className="dev-language-control">
                <label>
                  <span>{t('app.languagePreview')}</span>
                  <select
                    value={locale}
                    onChange={(event) => void i18n.changeLanguage(event.target.value)}
                  >
                    <option value="pt-BR">{t('app.portugueseOption')}</option>
                    <option value="en-US">{t('app.englishOption')}</option>
                  </select>
                </label>
              </div>
            )}
            <button
              type="button"
              id="world-info-toggle"
              className="world-info-toggle"
              aria-label={t('world.infoButton')}
              aria-expanded={worldInfoOpen}
              aria-controls="world-data-info"
              title={t('world.infoButton')}
              onClick={() => setWorldInfoOpen((open) => !open)}
            >
              ?
            </button>
          </div>
        </div>
        <div className="world-stage">
          {distributorError ? (
            <div className="message error-message" role="alert">
              <strong>{t('world.errorTitle')}</strong>
              <span>{t(distributorError.key, distributorError.values ?? {})}</span>
            </div>
          ) : distributorLoading ? (
            <div className="message" role="status">{t('world.loading')}</div>
          ) : distributorDataset ? (
            <Suspense fallback={<div className="message" role="status">{t('world.loading')}</div>}>
              <WorldGlobe dataset={distributorDataset} />
            </Suspense>
          ) : null}
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell">
      {import.meta.env.DEV && (
        <div className="dev-language-control">
          <label>
            <span>{t('app.languagePreview')}</span>
            <select
              value={locale}
              onChange={(event) => void i18n.changeLanguage(event.target.value)}
            >
              <option value="pt-BR">{t('app.portugueseOption')}</option>
              <option value="en-US">{t('app.englishOption')}</option>
            </select>
          </label>
        </div>
      )}
      <nav className="route-nav" aria-label={t('app.routeLabel')}>
        <button
          type="button"
          className="route-link"
          onClick={() => navigateTo('world')}
        >
          {t('app.worldRoute')}
        </button>
        <button
          type="button"
          className="route-link active"
          aria-current="page"
          onClick={() => navigateTo('overview')}
        >
          {t('app.overviewRoute')}
        </button>
      </nav>
      <header className="page-header">
        <p className="eyebrow">{t('app.overviewEyebrow')}</p>
        <h1>{t('app.title')}</h1>
        <p className="page-intro">{t('app.intro')}</p>
      </header>

      <section className="chart-card" aria-labelledby="chart-title">
        <div className="chart-heading">
          <div>
            <p className="eyebrow">{t('annual.eyebrow')}</p>
            <h2 id="chart-title">{t('annual.title')}</h2>
          </div>
          {counts.length > 0 && (
            <p className="year-range">
              {counts[0].year}–{counts[counts.length - 1].year}
            </p>
          )}
        </div>

        {error ? (
          <div className="message error-message" role="alert">
            <strong>{t('annual.errorTitle')}</strong>
            <span>{t(error.key, error.values ?? {})}</span>
          </div>
        ) : loading ? (
          <div className="message" role="status">{t('annual.loading')}</div>
        ) : counts.length === 0 ? (
          <div className="message" role="status">{t('annual.empty')}</div>
        ) : (
          <div className="chart-wrap" role="img" aria-label={t('annual.chartAria')}>
            <Suspense fallback={<div className="message" role="status">{t('annual.chartLoading')}</div>}>
              <AnnualChart counts={counts} />
            </Suspense>
          </div>
        )}

        <p className="chart-note">{t('annual.note')}</p>
      </section>

      <section className="chart-card secondary-chart-card" aria-labelledby="revenue-title">
        <div className="chart-heading">
          <div>
            <p className="eyebrow">{t('revenue.eyebrow')}</p>
            <h2 id="revenue-title">{t('revenue.title')}</h2>
          </div>
        </div>
        <p className="section-intro">{t('revenue.intro')}</p>

        {distributorError ? (
          <div className="message error-message" role="alert">
            <strong>{t('revenue.errorTitle')}</strong>
            <span>{t(distributorError.key, distributorError.values ?? {})}</span>
          </div>
        ) : distributorLoading ? (
          <div className="message" role="status">{t('revenue.loading')}</div>
        ) : distributorDataset ? (
          <Suspense fallback={<div className="message" role="status">{t('revenue.chartLoading')}</div>}>
            <CountryRevenueChart
              dataset={distributorDataset}
              selectedCountry={selectedCountry}
              onSelectCountry={setSelectedCountry}
            />
          </Suspense>
        ) : null}
      </section>

      <footer className="page-footer">
        <span>{t('annual.source')}</span>
        <span>{t('annual.interpretation')}</span>
      </footer>
    </main>
  );
}

export default App;
