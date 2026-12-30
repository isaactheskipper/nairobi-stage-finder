import { useState } from 'react';
import {
  Activity, Bus, CalendarClock, Footprints, MapPin, MousePointerClick,
  Repeat, Search, Smartphone, UserPlus,
} from '../../components/icons';
import type {
  AdminAnalyticsSummary, AnalyticsKpis, TrendMetricKey, TransportModeName,
} from '../types';
import { formatInt, percent } from '../format';
import { BarList, DonutChart, TrendChart, type BarItem, type DonutSegment } from './charts';
import { DataNotice, Empty, KpiCard, Panel, StatList, VerificationBadge } from './ui';

type Props = { data: AdminAnalyticsSummary };

const TREND_METRICS: Array<{ key: TrendMetricKey; label: string }> = [
  { key: 'active_devices', label: 'Active devices' },
  { key: 'new_devices', label: 'New devices' },
  { key: 'total_events', label: 'Total events' },
  { key: 'searches', label: 'Searches' },
  { key: 'stage_selections', label: 'Stage selections' },
  { key: 'navigations_started', label: 'Navigation starts' },
];

const PLATFORM_LABEL = { android: 'Android', web: 'Web' } as const;
const MODE_LABEL: Record<TransportModeName, string> = {
  walking: 'Walking', driving: 'Driving', motorcycle: 'Motorcycle',
};
const SERIES = ['var(--sa-c1)', 'var(--sa-c2)', 'var(--sa-c3)'];

/* ------------------------------ shared blocks ----------------------------- */

function TrendPanel({ data, index = 0 }: Props & { index?: number }) {
  const [metric, setMetric] = useState<TrendMetricKey>('active_devices');
  const label = TREND_METRICS.find((m) => m.key === metric)?.label ?? '';
  const points = data.daily_activity_trend.map((p) => ({ day: p.day, value: p[metric] }));
  const hasData = points.some((p) => p.value > 0);
  return (
    <Panel
      title="Activity over time"
      note="Daily buckets, UTC calendar days."
      index={index}
      className="sa-panel--chart"
      action={
        <div className="sa-segmented" role="group" aria-label="Trend metric">
          {TREND_METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              className={m.key === metric ? 'is-active' : ''}
              aria-pressed={m.key === metric}
              onClick={() => setMetric(m.key)}
            >
              {m.label}
            </button>
          ))}
        </div>
      }
    >
      {!hasData ? (
        <Empty>No {label.toLowerCase()} recorded in this period.</Empty>
      ) : (
        <TrendChart points={points} label={label} />
      )}
    </Panel>
  );
}

function destinationItems(data: AdminAnalyticsSummary, limit: number): BarItem[] {
  return data.top_searched_destinations.slice(0, limit).map((d) => ({
    key: d.destination_key,
    label: d.destination_label,
    sublabel: d.corridor_area,
    value: d.search_count,
    meta: `${formatInt(d.unique_devices)} devices`,
    badge: <VerificationBadge status={d.verification_status} />,
  }));
}

function stageItems(data: AdminAnalyticsSummary, limit: number): BarItem[] {
  return data.top_selected_stages.slice(0, limit).map((s) => ({
    key: `${s.stage_id}:${s.route_id}`,
    label: s.stage_name,
    sublabel: `${s.stage_code} · Route ${s.route_number} to ${s.destination_name}`,
    value: s.selection_count,
    meta: `${formatInt(s.unique_devices)} devices`,
    badge: <VerificationBadge status={s.verification_status} />,
  }));
}

function platformSegments(data: AdminAnalyticsSummary, pick: 'active_devices_in_period' | 'events_in_period' | 'total_devices'): DonutSegment[] {
  return data.platform_breakdown.map((p, i) => ({
    key: p.platform, label: PLATFORM_LABEL[p.platform] ?? p.platform, value: p[pick], color: SERIES[i % 3],
  }));
}

function modeSegments(data: AdminAnalyticsSummary): DonutSegment[] {
  return data.transport_mode_breakdown.map((m, i) => ({
    key: m.transport_mode, label: MODE_LABEL[m.transport_mode] ?? m.transport_mode,
    value: m.mode_selected_count, color: SERIES[i % 3],
  }));
}

function PlatformDonut({ data, index }: Props & { index?: number }) {
  const segs = platformSegments(data, 'active_devices_in_period');
  const any = segs.some((s) => s.value > 0);
  return (
    <Panel title="Platform split" note="Active devices in period. Platform is client-reported." index={index}>
      {any ? (
        <DonutChart segments={segs} centerLabel="devices" ariaLabel="Active devices by platform" />
      ) : (
        <Empty>No platform activity in this period.</Empty>
      )}
    </Panel>
  );
}

function ModeDonut({ data, index }: Props & { index?: number }) {
  const segs = modeSegments(data);
  const any = segs.some((s) => s.value > 0);
  return (
    <Panel title="Transport modes" note="Mode selections (events), not unique devices." index={index}>
      {any ? (
        <DonutChart segments={segs} centerLabel="selections" ariaLabel="Transport mode selections" />
      ) : (
        <Empty>No transport mode selections in this period.</Empty>
      )}
    </Panel>
  );
}

function NavEvents({ kpis, index }: { kpis: AnalyticsKpis; index?: number }) {
  const rows: Array<[string, number]> = [
    ['Directions requested', kpis.directions_requested_in_period],
    ['Navigation started', kpis.navigation_started_in_period],
    ['Navigation ended', kpis.navigation_ended_in_period],
    ['Ended: arrived', kpis.navigation_arrived_in_period],
  ];
  const max = Math.max(1, ...rows.map(([, v]) => v));
  const empty = rows.every(([, v]) => v === 0);
  return (
    <Panel title="Navigation events" note="Event totals shown side by side." index={index}>
      {empty ? (
        <Empty>No navigation events in this period.</Empty>
      ) : (
        <ul className="sa-hbars">
          {rows.map(([label, value]) => (
            <li key={label}>
              <span>{label}</span>
              <span className="sa-hbars__track" aria-hidden="true">
                <span className="sa-hbars__fill" style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
              </span>
              <strong>{formatInt(value)}</strong>
            </li>
          ))}
        </ul>
      )}
      <p className="sa-muted sa-small">
        These are event totals, not unique users, and not a conversion funnel: a directions request
        need not lead to a navigation session. Arrivals are{' '}
        {percent(kpis.navigation_arrived_in_period, kpis.navigation_ended_in_period)} of navigation-ended
        events.
      </p>
    </Panel>
  );
}

/* --------------------------------- Views ---------------------------------- */

export function OverviewView({ data }: Props) {
  const k = data.kpis;
  return (
    <>
      <div className="sa-kpis">
        <KpiCard index={0} featured icon={Smartphone} label="Active devices" value={formatInt(k.active_devices_in_period)} hint={`Estimate, last ${data.period_days} days`} />
        <KpiCard index={1} icon={Activity} label="Total events" value={formatInt(k.total_events_in_period)} hint="Recorded analytics events" />
        <KpiCard index={2} icon={Search} label="Destination searches" value={formatInt(k.total_searches_in_period)} hint="Approved destinations only" />
        <KpiCard index={3} icon={Bus} label="Stage selections" value={formatInt(k.stage_selections_in_period)} hint="Boarding stage interest" />
      </div>
      <TrendPanel data={data} index={2} />
      <div className="sa-grid-2">
        <Panel title="Top destinations" note="Most searched in this period." index={3}>
          {data.top_searched_destinations.length === 0 ? <Empty>No destination searches in this period.</Empty> : <BarList items={destinationItems(data, 5)} valueNoun="searches" />}
        </Panel>
        <Panel title="Top boarding stages" note="Most selected in this period." index={4}>
          {data.top_selected_stages.length === 0 ? <Empty>No stage selections in this period.</Empty> : <BarList items={stageItems(data, 5)} valueNoun="selections" />}
        </Panel>
      </div>
      <div className="sa-grid-3">
        <PlatformDonut data={data} index={5} />
        <ModeDonut data={data} index={6} />
        <NavEvents kpis={k} index={7} />
      </div>
      <Panel title="Device activity" note="Distinct anonymous devices with at least one event." index={8}>
        <StatList
          items={[
            ['Registered devices', formatInt(k.total_devices)],
            ['Today (UTC)', formatInt(k.dau)],
            ['Rolling 24 hours', formatInt(k.dau_rolling_24h)],
            ['Last 7 days', formatInt(k.wau)],
            ['Last 30 days', formatInt(k.mau)],
            ['Active sessions', formatInt(k.active_sessions_in_period)],
          ]}
        />
      </Panel>
      <DataNotice data={data} />
    </>
  );
}

export function TrafficView({ data }: Props) {
  const k = data.kpis;
  const w = data.window_definitions;
  const total = k.new_devices_in_period + k.returning_devices_in_period;
  return (
    <>
      <div className="sa-kpis">
        <KpiCard index={0} featured icon={CalendarClock} label="Today (UTC)" value={formatInt(k.dau)} hint="Daily active devices" />
        <KpiCard index={1} icon={Activity} label="Rolling 24 hours" value={formatInt(k.dau_rolling_24h)} hint="Trailing 24 hours" />
        <KpiCard index={2} icon={MousePointerClick} label="Weekly active" value={formatInt(k.wau)} hint="Last 7 UTC days" />
        <KpiCard index={3} icon={Smartphone} label="Monthly active" value={formatInt(k.mau)} hint="Last 30 UTC days" />
      </div>
      <TrendPanel data={data} index={2} />
      <div className="sa-grid-2">
        <Panel title="New vs returning devices" note={w.new_devices_in_period} index={3}>
          {total === 0 ? (
            <Empty>No active devices in this period.</Empty>
          ) : (
            <>
              <div className="sa-split" role="img" aria-label={`${formatInt(k.new_devices_in_period)} new and ${formatInt(k.returning_devices_in_period)} returning devices`}>
                <span style={{ width: `${(k.new_devices_in_period / total) * 100}%`, background: 'var(--sa-c1)' }} />
                <span style={{ width: `${(k.returning_devices_in_period / total) * 100}%`, background: 'var(--sa-c2)' }} />
              </div>
              <ul className="sa-legend sa-legend--static">
                <li><span className="sa-legend__dot" style={{ background: 'var(--sa-c1)' }} /><span className="sa-legend__name"><UserPlus size={13} aria-hidden="true" /> New</span><span className="sa-legend__value">{formatInt(k.new_devices_in_period)}</span><span className="sa-legend__pct">{percent(k.new_devices_in_period, total)}</span></li>
                <li><span className="sa-legend__dot" style={{ background: 'var(--sa-c2)' }} /><span className="sa-legend__name"><Repeat size={13} aria-hidden="true" /> Returning</span><span className="sa-legend__value">{formatInt(k.returning_devices_in_period)}</span><span className="sa-legend__pct">{percent(k.returning_devices_in_period, total)}</span></li>
              </ul>
            </>
          )}
        </Panel>
        <Panel title="Volume" note="Totals for the selected period." index={4}>
          <StatList
            items={[
              ['Total events', formatInt(k.total_events_in_period)],
              ['Active sessions', formatInt(k.active_sessions_in_period)],
              ['App opens', formatInt(k.app_opens_in_period)],
              ['Registered devices (all time)', formatInt(k.total_devices)],
            ]}
          />
        </Panel>
      </div>
      <Panel title="How active devices are counted" index={5}>
        <p className="sa-muted sa-small">{w.active_device_rule}. {w.identity_note}</p>
      </Panel>
      <DataNotice data={data} />
    </>
  );
}

export function DestinationsView({ data }: Props) {
  const rows = data.top_searched_destinations;
  const listed = rows.reduce((s, r) => s + r.search_count, 0);
  return (
    <>
      <Panel title="Most searched destinations" note="Ranked by search count (top 15 approved destinations)." index={0}>
        {rows.length === 0 ? <Empty>No destination searches in this period.</Empty> : <BarList items={destinationItems(data, 15)} valueNoun="searches" />}
      </Panel>
      <Panel title="Destination detail" note="Share is relative to the searches listed here, not to all activity." index={1}>
        {rows.length === 0 ? <Empty>No destination searches in this period.</Empty> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead>
                <tr>
                  <th scope="col">#</th><th scope="col">Destination</th><th scope="col">Corridor area</th>
                  <th scope="col" className="num">Searches</th><th scope="col" className="num">Share</th>
                  <th scope="col" className="num">Unique devices</th><th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.destination_key}>
                    <td className="num">{i + 1}</td>
                    <th scope="row">{r.destination_label}</th>
                    <td>{r.corridor_area}</td>
                    <td className="num">{formatInt(r.search_count)}</td>
                    <td className="num">{percent(r.search_count, listed)}</td>
                    <td className="num">{formatInt(r.unique_devices)}</td>
                    <td><VerificationBadge status={r.verification_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Panel title="Geographic view" index={2}>
        <p className="sa-muted sa-small">
          <MapPin size={14} aria-hidden="true" className="sa-inline-icon" /> A map is not available:
          the analytics data records approved destination keys and corridor names only, with no
          coordinates, so none are shown rather than inventing them.
        </p>
      </Panel>
      <DataNotice data={data} />
    </>
  );
}

export function StagesView({ data }: Props) {
  const rows = data.top_selected_stages;
  return (
    <>
      <Panel title="Most selected boarding stages" note="Ranked by selection events, not passenger counts." index={0}>
        {rows.length === 0 ? <Empty>No stage selections in this period.</Empty> : <BarList items={stageItems(data, 15)} valueNoun="selections" />}
      </Panel>
      <Panel title="Stage detail" note="Each row is a stage and route pairing." index={1}>
        {rows.length === 0 ? <Empty>No stage selections in this period.</Empty> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead>
                <tr>
                  <th scope="col">#</th><th scope="col">Stage</th><th scope="col">Code</th><th scope="col">Route</th>
                  <th scope="col">Destination</th><th scope="col" className="num">Selections</th>
                  <th scope="col" className="num">Unique devices</th><th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.stage_id}:${r.route_id}`}>
                    <td className="num">{i + 1}</td>
                    <th scope="row">{r.stage_name}</th>
                    <td className="mono">{r.stage_code}</td>
                    <td className="mono">{r.route_number}</td>
                    <td>{r.destination_name}<span className="sa-sub">{r.destination_area}</span></td>
                    <td className="num">{formatInt(r.selection_count)}</td>
                    <td className="num">{formatInt(r.unique_devices)}</td>
                    <td><VerificationBadge status={r.verification_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <DataNotice data={data} />
    </>
  );
}

export function PlatformsView({ data }: Props) {
  const rows = data.platform_breakdown;
  return (
    <>
      <div className="sa-grid-3">
        {(['total_devices', 'active_devices_in_period', 'events_in_period'] as const).map((pick, i) => {
          const titles = { total_devices: 'Registered devices', active_devices_in_period: 'Active devices', events_in_period: 'Events' };
          const segs = platformSegments(data, pick);
          return (
            <Panel key={pick} title={titles[pick]} note={pick === 'total_devices' ? 'All time' : 'Selected period'} index={i}>
              {segs.some((s) => s.value > 0) ? (
                <DonutChart segments={segs} centerLabel={pick === 'events_in_period' ? 'events' : 'devices'} ariaLabel={`${titles[pick]} by platform`} />
              ) : <Empty>No data.</Empty>}
            </Panel>
          );
        })}
      </div>
      <Panel title="Platform detail" note="Platform is reported by the client and is not verified." index={3}>
        {rows.length === 0 ? <Empty>No platform data available.</Empty> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead>
                <tr><th scope="col">Platform</th><th scope="col" className="num">Total devices</th><th scope="col" className="num">Active in period</th><th scope="col" className="num">Events in period</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.platform}>
                    <th scope="row">{PLATFORM_LABEL[r.platform] ?? r.platform}</th>
                    <td className="num">{formatInt(r.total_devices)}</td>
                    <td className="num">{formatInt(r.active_devices_in_period)}</td>
                    <td className="num">{formatInt(r.events_in_period)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <DataNotice data={data} />
    </>
  );
}

export function TransportView({ data }: Props) {
  const rows = data.transport_mode_breakdown;
  return (
    <>
      <div className="sa-grid-2">
        <ModeDonut data={data} index={0} />
        <NavEvents kpis={data.kpis} index={1} />
      </div>
      <Panel title="Mode detail" note="Event counts per mode, not unique devices." index={2}>
        <div className="sa-table-wrap">
          <table className="sa-table">
            <thead>
              <tr>
                <th scope="col">Mode</th><th scope="col" className="num">Mode selections</th>
                <th scope="col" className="num">Directions requested</th>
                <th scope="col" className="num">Navigation started</th><th scope="col" className="num">Navigation ended</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.transport_mode}>
                  <th scope="row"><Footprints size={13} aria-hidden="true" className="sa-inline-icon" /> {MODE_LABEL[r.transport_mode] ?? r.transport_mode}</th>
                  <td className="num">{formatInt(r.mode_selected_count)}</td>
                  <td className="num">{formatInt(r.directions_requested_count)}</td>
                  <td className="num">{formatInt(r.navigation_started_count)}</td>
                  <td className="num">{formatInt(r.navigation_ended_count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <DataNotice data={data} />
    </>
  );
}
