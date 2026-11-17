/**
 * Types matching the JSONB returned by `public.get_admin_analytics_summary(p_days)`
 * (supabase/migrations/001_stage_analytics.sql, section 12). BIGINT values are
 * serialised by PostgreSQL JSONB as JSON numbers.
 */

export type VerificationStatus = 'UNVERIFIED_DEMO' | 'VERIFIED';
export type AnalyticsPlatformName = 'android' | 'web';
export type TransportModeName = 'walking' | 'driving' | 'motorcycle';

export const PERIOD_OPTIONS = [7, 30, 90, 365] as const;
export type PeriodDays = (typeof PERIOD_OPTIONS)[number];

export interface WindowDefinitions {
  timezone: string;
  identity_note: string;
  active_device_rule: string;
  dau: string;
  dau_rolling_24h: string;
  wau: string;
  mau: string;
  new_devices_in_period: string;
  returning_devices_in_period: string;
}

export interface AnalyticsKpis {
  total_devices: number;
  dau: number;
  dau_rolling_24h: number;
  wau: number;
  mau: number;
  active_devices_in_period: number;
  new_devices_in_period: number;
  returning_devices_in_period: number;
  total_events_in_period: number;
  active_sessions_in_period: number;
  app_opens_in_period: number;
  total_searches_in_period: number;
  stage_selections_in_period: number;
  directions_requested_in_period: number;
  navigation_started_in_period: number;
  navigation_ended_in_period: number;
  navigation_arrived_in_period: number;
}

export interface PlatformBreakdownRow {
  platform: AnalyticsPlatformName;
  total_devices: number;
  active_devices_in_period: number;
  events_in_period: number;
}

export interface TopSearchedDestination {
  destination_key: string;
  destination_label: string;
  corridor_area: string;
  default_route_id: string;
  verification_status: VerificationStatus;
  search_count: number;
  unique_devices: number;
}

export interface TopSelectedStage {
  stage_id: string;
  stage_code: string;
  stage_name: string;
  route_id: string;
  route_number: string;
  destination_name: string;
  destination_area: string;
  verification_status: VerificationStatus;
  selection_count: number;
  unique_devices: number;
}

export interface TransportModeBreakdownRow {
  transport_mode: TransportModeName;
  mode_selected_count: number;
  directions_requested_count: number;
  navigation_started_count: number;
  navigation_ended_count: number;
}

export interface DailyActivityPoint {
  /** UTC calendar day, `YYYY-MM-DD`. */
  day: string;
  active_devices: number;
  new_devices: number;
  total_events: number;
  searches: number;
  stage_selections: number;
  navigations_started: number;
}

export interface AdminAnalyticsSummary {
  generated_at: string;
  period_days: number;
  since_utc: string;
  today_start_utc: string;
  window_definitions: WindowDefinitions;
  kpis: AnalyticsKpis;
  platform_breakdown: PlatformBreakdownRow[];
  top_searched_destinations: TopSearchedDestination[];
  top_selected_stages: TopSelectedStage[];
  transport_mode_breakdown: TransportModeBreakdownRow[];
  daily_activity_trend: DailyActivityPoint[];
}

export type TrendMetricKey = Exclude<keyof DailyActivityPoint, 'day'>;
