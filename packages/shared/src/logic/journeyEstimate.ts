import type { SearchMatchResult, TransitRoute } from '../types/transport';

/**
 * Derives honest, deterministic journey estimates from the static demo dataset.
 * These are NOT live vehicle arrivals and must always be labelled as estimates.
 */

export interface ClockLabel {
  /** e.g. "04:15" */
  time: string;
  /** e.g. "PM" */
  period: string;
  /** e.g. "04:15 PM" */
  full: string;
}

export interface JourneyEstimates {
  walkMinutes: number;
  /** Average travel minutes parsed from route.travelTimeSummary, or null if unavailable. */
  travelMinutes: number | null;
  totalMinutes: number;
  departAt: Date;
  arriveAt: Date;
  departureLabel: ClockLabel;
  arrivalLabel: ClockLabel;
  hasTravelEstimate: boolean;
}

/** Parse ranges such as "35–55 mins depending on traffic" or "12 mins" / "1 hr 10 mins". */
export function parseTravelMinutes(summary: string): number | null {
  if (!summary) return null;
  const range = summary.match(/(\d+)\s*(?:[–—-]|to)\s*(\d+)\s*(?:mins?|minutes?)/i);
  if (range) {
    const a = Number(range[1]);
    const b = Number(range[2]);
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return Math.max(1, Math.round((a + b) / 2));
    }
  }
  const hours = summary.match(/(\d+)\s*(?:hrs?|hours?)/i);
  const mins = summary.match(/(\d+)\s*(?:mins?|minutes?)/i);
  if (hours || mins) {
    const h = hours ? Number(hours[1]) : 0;
    const m = mins ? Number(mins[1]) : 0;
    const total = h * 60 + m;
    if (Number.isFinite(total) && total > 0) return total;
  }
  return null;
}

export function formatClockLabel(date: Date): ClockLabel {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const paddedMinutes = minutes < 10 ? `0${minutes}` : String(minutes);
  const paddedHours = h12 < 10 ? `0${h12}` : String(h12);
  const time = `${paddedHours}:${paddedMinutes}`;
  return { time, period, full: `${time} ${period}` };
}

export function formatDurationMinutes(totalMinutes: number): string {
  const rounded = Math.max(1, Math.round(totalMinutes));
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (mins === 0) return `${hours} hr`;
  return `${hours} hr ${mins} min`;
}

export function getJourneyEstimates(
  match: Pick<SearchMatchResult, 'route' | 'walking'>,
  now: Date = new Date()
): JourneyEstimates {
  const walkMinutes = Math.max(0, Math.round(match.walking.estimatedMinutes));
  const travelMinutes = parseTravelMinutes(match.route.travelTimeSummary);
  const totalMinutes = walkMinutes + (travelMinutes ?? 0);
  const departAt = new Date(now.getTime() + walkMinutes * 60_000);
  const arriveAt = new Date(now.getTime() + totalMinutes * 60_000);
  return {
    walkMinutes,
    travelMinutes,
    totalMinutes,
    departAt,
    arriveAt,
    departureLabel: formatClockLabel(departAt),
    arrivalLabel: formatClockLabel(arriveAt),
    hasTravelEstimate: travelMinutes !== null,
  };
}

/** Compact vehicle label for badges, e.g. "Matatu (14-Seater)" → "Matatu". */
export function getVehicleShortLabel(vehicleType: TransitRoute['vehicleType']): string {
  if (vehicleType.startsWith('City Bus')) return 'City Bus';
  if (vehicleType.startsWith('Matatu')) return 'Matatu';
  if (vehicleType.toLowerCase().includes('shuttle')) return 'Shuttle';
  return vehicleType;
}

/** Remove any "(Demo)" / "(Unverified Demo)" suffix from a display label. */
export function cleanDemoLabel(label: string): string {
  return label.replace(/\s*\((?:Unverified\s+)?Demo\)/gi, '').trim();
}

/** Remove the "(Demo)" suffix from stage names for display. */
export function cleanStageName(name: string): string {
  return cleanDemoLabel(name);
}

/**
 * Returns a displayable fare only when the route data is verified.
 * The current demo dataset is entirely unverified, so this returns null.
 */
export function getVerifiedFareLabel(route: TransitRoute): string | null {
  if (route.verificationStatus !== 'UNVERIFIED_DEMO') {
    return null;
  }
  return null;
}
