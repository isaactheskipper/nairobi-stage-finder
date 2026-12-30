import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Moon, Sun, type IconComponent } from '../../components/icons';
import { useAdminTheme } from '../theme';
import type { VerificationStatus, AdminAnalyticsSummary } from '../types';
import { formatUtc, formatUtcDate } from '../format';

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const verified = status === 'VERIFIED';
  return (
    <span className={`sa-badge ${verified ? 'sa-badge--ok' : 'sa-badge--warn'}`}>
      {verified ? 'Verified' : 'Unverified demo'}
    </span>
  );
}

export function Panel({
  title, note, index = 0, children, className = '', action,
}: {
  title: string;
  note?: string;
  index?: number;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <motion.section
      className={`sa-panel ${className}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.05, ease: [0.22, 1, 0.36, 1] }}
    >
      <header className="sa-panel__head">
        <div>
          <h2>{title}</h2>
          {note && <p className="sa-muted">{note}</p>}
        </div>
        {action}
      </header>
      {children}
    </motion.section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="sa-empty">{children}</p>;
}

export function KpiCard({
  icon: Icon, label, value, hint, index = 0, featured = false,
}: { icon: IconComponent; label: string; value: string; hint: string; index?: number; featured?: boolean }) {
  return (
    <motion.div
      className={featured ? 'sa-kpi sa-kpi--featured' : 'sa-kpi'}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="sa-kpi__top">
        <span className="sa-kpi__label">{label}</span>
        <span className="sa-kpi__icon" aria-hidden="true"><Icon size={16} strokeWidth={2} /></span>
      </div>
      <strong className="sa-kpi__value">{value}</strong>
      <span className="sa-kpi__hint">{hint}</span>
    </motion.div>
  );
}

export function StatList({ items }: { items: Array<[string, string]> }) {
  return (
    <dl className="sa-stats">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useAdminTheme();
  return (
    <div className="sa-theme" role="radiogroup" aria-label="Colour theme">
      {(['dark', 'light'] as const).map((t) => {
        const Icon = t === 'dark' ? Moon : Sun;
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={theme === t}
            aria-label={`${t === 'dark' ? 'Dark' : 'Light'} theme`}
            title={`${t === 'dark' ? 'Dark' : 'Light'} theme`}
            className={theme === t ? 'is-active' : ''}
            onClick={() => setTheme(t)}
          >
            <Icon size={15} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

export function DataNotice({ data }: { data: AdminAnalyticsSummary }) {
  return (
    <aside className="sa-notice" aria-label="About these numbers">
      <strong>About these numbers.</strong> Device figures count anonymous, client-generated
      identifiers, so they are estimates of devices, not verified users or people. Event figures are
      recorded analytics events, not passengers. Platform is client-reported. All windows use{' '}
      <strong>UTC</strong>: last {data.period_days} days ({formatUtcDate(data.since_utc)} to today),
      generated {formatUtc(data.generated_at)}. Items marked “Unverified demo” come from demo
      transport data that has not been confirmed on the ground.
    </aside>
  );
}
