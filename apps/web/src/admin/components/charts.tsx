import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { formatDayLabel, formatInt } from '../format';

/* ----------------------------- helpers / hooks ---------------------------- */

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

interface Pt { x: number; y: number }

/** Monotone cubic interpolation: smooth, never overshoots the data. */
function smoothPath(pts: Pt[]): string {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M${pts[0].x},${pts[0].y}`;
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x;
    m[i] = (pts[i + 1].y - pts[i].y) / dx[i];
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  t[n - 1] = m[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i];
    const b = t[i + 1] / m[i];
    const s = a * a + b * b;
    if (s > 9) {
      const tau = 3 / Math.sqrt(s);
      t[i] = tau * a * m[i];
      t[i + 1] = tau * b * m[i];
    }
  }
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i].x + h},${pts[i].y + t[i] * h} ${pts[i + 1].x - h},${pts[i + 1].y - t[i + 1] * h} ${pts[i + 1].x},${pts[i + 1].y}`;
  }
  return d;
}

/* ------------------------------- Trend chart ------------------------------ */

export interface TrendPoint { day: string; value: number }

export function TrendChart({ points, label }: { points: TrendPoint[]; label: string }) {
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId().replace(/:/g, '');
  const height = width && width < 520 ? 220 : 288;
  const pad = { l: 44, r: 16, t: 16, b: 30 };
  const n = points.length;
  const max = Math.max(1, ...points.map((p) => p.value));
  const niceMax = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const innerW = Math.max(10, width - pad.l - pad.r);
  const innerH = height - pad.t - pad.b;
  const xAt = (i: number) => pad.l + (n <= 1 ? innerW / 2 : (i * innerW) / (n - 1));
  const yAt = (v: number) => pad.t + innerH - (v / niceMax) * innerH;
  const pts = points.map((p, i) => ({ x: xAt(i), y: yAt(p.value) }));
  const line = smoothPath(pts);
  const area = n > 1 ? `${line} L${pts[n - 1].x},${pad.t + innerH} L${pts[0].x},${pad.t + innerH} Z` : '';
  const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(innerW / 64))));
  const total = points.reduce((s, p) => s + p.value, 0);

  const indexFromEvent = (clientX: number, el: Element) => {
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left - pad.l;
    return Math.min(n - 1, Math.max(0, Math.round(n <= 1 ? 0 : (x / innerW) * (n - 1))));
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); setHover((h) => Math.min(n - 1, (h ?? -1) + 1)); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setHover((h) => Math.max(0, (h ?? n) - 1)); }
    else if (e.key === 'Escape') setHover(null);
  };

  const active = hover !== null ? points[hover] : null;
  const tipLeft = hover !== null ? Math.min(Math.max(pts[hover].x, 70), width - 70) : 0;

  return (
    <div className="sa-trend" ref={wrapRef}>
      {width > 0 && (
        <div
          className="sa-trend__plot"
          tabIndex={0}
          role="group"
          aria-label={`${label} per day. Use left and right arrow keys to inspect days.`}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
        >
          <svg width={width} height={height} aria-hidden="true">
            <defs>
              <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--sa-c1)" stopOpacity="0.22" />
                <stop offset="85%" stopColor="var(--sa-c1)" stopOpacity="0.02" />
                <stop offset="100%" stopColor="var(--sa-c1)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const y = pad.t + innerH * (1 - f);
              return (
                <g key={f}>
                  <line x1={pad.l} x2={width - pad.r} y1={y} y2={y} className="sa-grid" />
                  <text x={pad.l - 8} y={y + 4} textAnchor="end" className="sa-tick">
                    {formatInt(Math.round(niceMax * f))}
                  </text>
                </g>
              );
            })}
            {points.map((p, i) =>
              i % step === 0 ? (
                <text key={p.day} x={xAt(i)} y={height - 8} textAnchor="middle" className="sa-tick">
                  {formatDayLabel(p.day)}
                </text>
              ) : null
            )}
            {area && <path d={area} fill={`url(#g${uid})`} className="sa-trend__area" key={`a-${label}-${n}`} />}
            {n > 1 ? (
              <path d={line} pathLength={1} className="sa-trend__line" key={`l-${label}-${n}`} />
            ) : (
              n === 1 && <circle cx={pts[0].x} cy={pts[0].y} r={4} className="sa-trend__dot" />
            )}
            {hover !== null && (
              <g>
                <line x1={pts[hover].x} x2={pts[hover].x} y1={pad.t} y2={pad.t + innerH} className="sa-trend__cursor" />
                <circle cx={pts[hover].x} cy={pts[hover].y} r={5} className="sa-trend__dot" />
              </g>
            )}
            <rect
              x={pad.l}
              y={pad.t}
              width={innerW}
              height={innerH}
              fill="transparent"
              onPointerMove={(e) => setHover(indexFromEvent(e.clientX, e.currentTarget))}
              onPointerLeave={() => setHover(null)}
            />
          </svg>
          {active && hover !== null && (
            <div className="sa-tooltip" style={{ left: tipLeft, top: Math.max(0, pts[hover].y - 54) }} role="presentation">
              <span className="sa-tooltip__day">{formatDayLabel(active.day)}</span>
              <strong>{formatInt(active.value)}</strong>
              <span className="sa-tooltip__label">{label}</span>
            </div>
          )}
        </div>
      )}
      <p className="sa-trend__caption" aria-live="polite">
        {active
          ? `${formatDayLabel(active.day)} · ${label}: ${formatInt(active.value)}`
          : `${label} · total ${formatInt(total)} across ${n} day${n === 1 ? '' : 's'} (UTC)`}
      </p>
    </div>
  );
}

/* --------------------------------- Donut ---------------------------------- */

export interface DonutSegment { key: string; label: string; value: number; color: string }

export function DonutChart({
  segments, centerLabel, ariaLabel,
}: { segments: DonutSegment[]; centerLabel: string; ariaLabel: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 52;
  const C = 2 * Math.PI * r;
  let offset = 0;
  const shown = hover ? segments.find((s) => s.key === hover) : null;

  return (
    <div className="sa-donut">
      <svg viewBox="0 0 140 140" role="img" aria-label={ariaLabel} className="sa-donut__svg">
        <circle cx="70" cy="70" r={r} className="sa-donut__track" />
        {total > 0 &&
          segments.map((s) => {
            const len = (s.value / total) * C;
            const dash = Math.max(0, len - (segments.length > 1 && len > 3 ? 2 : 0));
            const el = (
              <circle
                key={s.key}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={hover === s.key ? 16 : 13}
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 70 70)"
                className="sa-donut__seg"
                onPointerEnter={() => setHover(s.key)}
                onPointerLeave={() => setHover(null)}
              >
                <title>{`${s.label}: ${formatInt(s.value)} (${Math.round((s.value / total) * 100)}%)`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
        <text x="70" y="68" textAnchor="middle" className="sa-donut__value">
          {formatInt(shown ? shown.value : total)}
        </text>
        <text x="70" y="85" textAnchor="middle" className="sa-donut__label">
          {shown ? shown.label : centerLabel}
        </text>
      </svg>
      <ul className="sa-legend">
        {segments.map((s) => (
          <li
            key={s.key}
            onPointerEnter={() => setHover(s.key)}
            onPointerLeave={() => setHover(null)}
            className={hover === s.key ? 'is-active' : ''}
          >
            <span className="sa-legend__dot" style={{ background: s.color }} aria-hidden="true" />
            <span className="sa-legend__name">{s.label}</span>
            <span className="sa-legend__value">{formatInt(s.value)}</span>
            <span className="sa-legend__pct">{total ? `${Math.round((s.value / total) * 100)}%` : '—'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------- Bar list -------------------------------- */

export interface BarItem {
  key: string;
  label: string;
  sublabel?: string;
  value: number;
  meta?: string;
  badge?: React.ReactNode;
}

export function BarList({ items, valueNoun }: { items: BarItem[]; valueNoun: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ol className="sa-bars">
      {items.map((item, idx) => (
        <li key={item.key} className="sa-bars__row">
          <span className="sa-bars__rank" aria-hidden="true">{idx + 1}</span>
          <div className="sa-bars__body">
            <div className="sa-bars__top">
              <span className="sa-bars__label">
                {item.label}
                {item.sublabel && <span className="sa-bars__sub">{item.sublabel}</span>}
              </span>
              <span className="sa-bars__value" title={`${formatInt(item.value)} ${valueNoun}`}>
                {formatInt(item.value)}
              </span>
            </div>
            <div
              className="sa-bars__track"
              role="img"
              aria-label={`${item.label}: ${formatInt(item.value)} ${valueNoun}`}
            >
              <span className="sa-bars__fill" style={{ width: `${Math.max(2, (item.value / max) * 100)}%`, animationDelay: `${idx * 40}ms` }} />
            </div>
            {(item.meta || item.badge) && (
              <div className="sa-bars__foot">
                {item.meta && <span>{item.meta}</span>}
                {item.badge}
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
