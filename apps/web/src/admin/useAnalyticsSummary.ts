import { useCallback, useEffect, useRef, useState } from 'react';
import { adminSupabase } from './supabaseClient';
import type { AdminAnalyticsSummary, PeriodDays } from './types';

function isSummary(value: unknown): value is AdminAnalyticsSummary {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.generated_at === 'string' &&
    typeof v.period_days === 'number' &&
    !!v.kpis && typeof v.kpis === 'object' &&
    Array.isArray(v.platform_breakdown) &&
    Array.isArray(v.top_searched_destinations) &&
    Array.isArray(v.top_selected_stages) &&
    Array.isArray(v.transport_mode_breakdown) &&
    Array.isArray(v.daily_activity_trend) &&
    !!v.window_definitions && typeof v.window_definitions === 'object'
  );
}

/** Fetches analytics via the admin-only RPC. Call only after admin verification. */
export function useAnalyticsSummary(days: PeriodDays, enabled: boolean) {
  const [data, setData] = useState<AdminAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(
    async (clear: boolean) => {
      if (!adminSupabase || !enabled) return;
      const id = ++requestId.current;
      setLoading(true);
      setError(null);
      if (clear) setData(null);
      const { data: result, error: rpcError } = await adminSupabase.rpc(
        'get_admin_analytics_summary',
        { p_days: days }
      );
      if (id !== requestId.current) return; // superseded by a newer request
      if (rpcError) {
        setError('Could not load analytics. Please try again.');
      } else if (!isSummary(result)) {
        setError('Analytics returned an unexpected response.');
      } else {
        setData(result);
      }
      setLoading(false);
    },
    [days, enabled]
  );

  useEffect(() => {
    if (!enabled) {
      requestId.current++;
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }
    void load(true);
    return () => {
      requestId.current++;
    };
  }, [load, enabled]);

  const refresh = useCallback(() => load(false), [load]);

  return { data, loading, error, refresh };
}
