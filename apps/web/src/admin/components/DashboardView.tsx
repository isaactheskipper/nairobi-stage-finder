import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { LogOut, Menu, RefreshCw } from '../../components/icons';
import type { AdminAnalyticsSummary, PeriodDays } from '../types';
import { PERIOD_OPTIONS } from '../types';
import { formatUtc, formatUtcDate } from '../format';
import { NAV_ITEMS, Sidebar, type ViewId } from './Sidebar';
import { ThemeToggle } from './ui';
import {
  DestinationsView, OverviewView, PlatformsView, StagesView, TrafficView, TransportView,
} from './views';

interface Props {
  email: string | undefined;
  days: PeriodDays;
  onDaysChange: (d: PeriodDays) => void;
  data: AdminAnalyticsSummary | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onSignOut: () => void;
}

const SIDEBAR_KEY = 'stage.admin.sidebar.v1';

function viewFromHash(): ViewId {
  const id = window.location.hash.replace('#', '');
  return NAV_ITEMS.some((n) => n.id === id) ? (id as ViewId) : 'overview';
}

function Skeleton() {
  return (
    <div className="sa-skeleton" aria-hidden="true">
      <div className="sa-skeleton__row">
        {[0, 1, 2, 3].map((i) => <div className="sa-skeleton__block" key={i} />)}
      </div>
      <div className="sa-skeleton__block sa-skeleton__block--tall" />
      <div className="sa-skeleton__row sa-skeleton__row--2">
        <div className="sa-skeleton__block sa-skeleton__block--mid" />
        <div className="sa-skeleton__block sa-skeleton__block--mid" />
      </div>
    </div>
  );
}

export function DashboardView({
  email, days, onDaysChange, data, loading, error, onRefresh, onSignOut,
}: Props) {
  const [view, setView] = useState<ViewId>(viewFromHash);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { return window.localStorage.getItem(SIDEBAR_KEY) === '1'; } catch { return false; }
  });

  useEffect(() => {
    const onHash = () => setView(viewFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const select = useCallback((v: ViewId) => {
    setView(v);
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${v}`);
    window.scrollTo({ top: 0 });
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((c) => {
      try { window.localStorage.setItem(SIDEBAR_KEY, c ? '0' : '1'); } catch { /* ignore */ }
      return !c;
    });
  }, []);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const current = NAV_ITEMS.find((n) => n.id === view) ?? NAV_ITEMS[0];

  const renderView = (d: AdminAnalyticsSummary) => {
    switch (view) {
      case 'traffic': return <TrafficView data={d} />;
      case 'destinations': return <DestinationsView data={d} />;
      case 'stages': return <StagesView data={d} />;
      case 'platforms': return <PlatformsView data={d} />;
      case 'transport': return <TransportView data={d} />;
      default: return <OverviewView data={d} />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={`sa-app${collapsed ? ' is-collapsed' : ''}`}>
        <Sidebar
          view={view}
          onSelect={select}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          drawerOpen={drawerOpen}
          onCloseDrawer={closeDrawer}
        />

        <div className="sa-main">
          <header className="sa-header">
            <div className="sa-header__row">
              <button type="button" className="sa-iconbtn sa-menu" onClick={() => setDrawerOpen(true)} aria-label="Open menu">
                <Menu size={20} aria-hidden="true" />
              </button>
              <div className="sa-header__titles">
                <h1>{current.title}</h1>
                <p className="sa-muted">{current.description}</p>
              </div>
              <div className="sa-header__actions">
                <ThemeToggle />
                <button type="button" className="sa-btn" onClick={onRefresh} disabled={loading} aria-label="Refresh data">
                  <RefreshCw size={15} aria-hidden="true" className={loading ? 'is-spinning' : ''} />
                  <span className="sa-btn__text">{loading ? 'Refreshing' : 'Refresh'}</span>
                </button>
                <div className="sa-user">
                  {email && <span className="sa-user__email" title={email}>{email}</span>}
                  <button type="button" className="sa-btn sa-btn--ghost" onClick={onSignOut}>
                    <LogOut size={15} aria-hidden="true" />
                    <span className="sa-btn__text">Sign out</span>
                  </button>
                </div>
              </div>
            </div>
            <div className="sa-header__row sa-header__row--meta">
              <div className="sa-segmented" role="group" aria-label="Reporting period">
                {PERIOD_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={d === days ? 'is-active' : ''}
                    aria-pressed={d === days}
                    onClick={() => onDaysChange(d)}
                  >
                    {d} days
                  </button>
                ))}
              </div>
              <p className="sa-meta" aria-live="polite">
                {data ? (
                  <>
                    <span>Last {data.period_days} days · {formatUtcDate(data.since_utc)} to today</span>
                    <span>Refreshed {formatUtc(data.generated_at)}</span>
                  </>
                ) : (
                  <span>Reporting window: UTC</span>
                )}
              </p>
            </div>
          </header>

          <main className="sa-page" aria-busy={loading} id="sa-main">
            {error && (
              <div className="sa-alert" role="alert">
                <span>{error}</span>
                <button type="button" className="sa-btn" onClick={onRefresh}>Retry</button>
              </div>
            )}
            {!data && loading && <Skeleton />}
            {!data && !loading && !error && <p className="sa-empty">No analytics available.</p>}
            {data && (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={view}
                  className={loading ? 'sa-view is-stale' : 'sa-view'}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                >
                  {renderView(data)}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
