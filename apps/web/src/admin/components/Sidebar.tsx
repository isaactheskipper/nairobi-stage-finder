import { useEffect, useRef } from 'react';
import {
  Activity, Bus, LayoutDashboard, MapPin, PanelLeftClose, PanelLeftOpen, Route, Smartphone, X,
  type IconComponent,
} from '../../components/icons';

export type ViewId = 'overview' | 'traffic' | 'destinations' | 'stages' | 'platforms' | 'transport';

export const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: IconComponent; title: string; description: string }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, title: 'Overview', description: 'The state of STAGE at a glance.' },
  { id: 'traffic', label: 'Traffic Intelligence', icon: Activity, title: 'Traffic Intelligence', description: 'Device activity, growth and event volume over time.' },
  { id: 'destinations', label: 'Destinations', icon: MapPin, title: 'Destination Intelligence', description: 'Where commuters are searching for.' },
  { id: 'stages', label: 'Boarding Stages', icon: Bus, title: 'Boarding Stage Intelligence', description: 'Which stages draw the most interest.' },
  { id: 'platforms', label: 'Platforms', icon: Smartphone, title: 'Platforms', description: 'Android and web activity, as reported by clients.' },
  { id: 'transport', label: 'Transport Insights', icon: Route, title: 'Transport Insights', description: 'Travel modes and navigation events.' },
];

interface Props {
  view: ViewId;
  onSelect: (v: ViewId) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}

export function Sidebar({ view, onSelect, collapsed, onToggleCollapsed, drawerOpen, onCloseDrawer }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseDrawer(); };
    window.addEventListener('keydown', onKey);
    ref.current?.querySelector<HTMLElement>('button')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, onCloseDrawer]);

  return (
    <>
      <div className={drawerOpen ? 'sa-backdrop is-open' : 'sa-backdrop'} onClick={onCloseDrawer} aria-hidden="true" />
      <aside
        ref={ref}
        className={`sa-sidebar${collapsed ? ' is-collapsed' : ''}${drawerOpen ? ' is-open' : ''}`}
        aria-label="Dashboard sections"
      >
        <div className="sa-brand">
          <span className="sa-brand__mark" aria-hidden="true"><span /></span>
          <span className="sa-brand__text">
            <strong>STAGE</strong>
            <small>Nairobi mobility intelligence</small>
          </span>
          <button type="button" className="sa-iconbtn sa-sidebar__close" onClick={onCloseDrawer} aria-label="Close menu">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="sa-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === view;
            return (
              <button
                key={item.id}
                type="button"
                className={active ? 'sa-nav__item is-active' : 'sa-nav__item'}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                onClick={() => { onSelect(item.id); onCloseDrawer(); }}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="sa-nav__label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          className="sa-nav__item sa-sidebar__collapse"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-pressed={collapsed}
        >
          {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
          <span className="sa-nav__label">Collapse</span>
        </button>
      </aside>
    </>
  );
}
