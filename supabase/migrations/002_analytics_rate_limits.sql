-- =============================================================================
-- STAGE Nairobi — Durable Database-Backed Analytics Rate Limiting Migration
-- File: supabase/migrations/002_analytics_rate_limits.sql
--
-- Purpose:
-- Provides shared, durable, atomic fixed-window rate limiting in PostgreSQL for
-- the `analytics-ingest` Supabase Edge Function so concurrent requests across
-- multiple Edge Function isolates cannot bypass global, per-IP, or per-device
-- request limits.
--
-- Rate-Limit Policy (Fixed 60-Second UTC Windows):
--   1. `global` scope (`bucket_key = 'global'`): max 300 requests / 60s window
--   2. `ip` scope (`bucket_key = <canonical-ip>` or `'unknown-ip'`): max 30 requests / 60s window
--   3. `device` scope (`bucket_key = <device_id>`): max 10 requests / 60s window
--
-- Atomicity & Deadlock-Free Concurrency Model:
-- - Acquires transaction-scoped advisory locks (`pg_advisory_xact_lock`) in a
--   strict, deterministic scope hierarchy (`1: global` -> `2: ip` -> `3: device`)
--   for the active 60-second UTC window before inspecting or mutating rows.
-- - Inspects all three counters before performing any writes.
-- - If ANY scope has reached its limit, the request is rejected immediately and
--   NO counters are incremented (rejected requests never consume quota in other
--   scopes).
-- - Only when all three scopes are below their limits are all three bucket rows
--   atomically upserted/incremented in the same deterministic order.
--
-- Security Model:
-- - `public.analytics_rate_limit_buckets` has Row-Level Security (RLS) enabled
--   with zero policies and all privileges revoked from `PUBLIC`, `anon`, and
--   `authenticated`.
-- - `public.check_analytics_rate_limit` is `SECURITY DEFINER` with
--   `SET search_path = ''` and is executable exclusively by `service_role`.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Private Rate-Limit Storage Table (`public.analytics_rate_limit_buckets`)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.analytics_rate_limit_buckets (
  scope TEXT NOT NULL CHECK (scope IN ('global', 'ip', 'device')),
  bucket_key TEXT NOT NULL CHECK (
    pg_catalog.char_length(pg_catalog.btrim(bucket_key)) BETWEEN 1 AND 128
  ),
  window_start TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  PRIMARY KEY (scope, bucket_key, window_start)
);

COMMENT ON TABLE public.analytics_rate_limit_buckets IS
  'Private fixed-window rate-limit counters for STAGE analytics ingestion (scopes: global, ip, device). Accessible only via SECURITY DEFINER RPC check_analytics_rate_limit (service_role).';

CREATE INDEX IF NOT EXISTS idx_analytics_rate_limit_buckets_window_start
  ON public.analytics_rate_limit_buckets (window_start DESC);

-- Enable RLS and revoke all direct access from PUBLIC, anon, and authenticated
ALTER TABLE public.analytics_rate_limit_buckets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.analytics_rate_limit_buckets FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. Atomic Rate-Limit Enforcement RPC (`public.check_analytics_rate_limit`)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_analytics_rate_limit(
  p_device_id UUID,
  p_client_ip TEXT DEFAULT NULL,
  p_event_count INTEGER DEFAULT 1
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  c_window_seconds CONSTANT BIGINT := 60;
  c_global_limit CONSTANT INTEGER := 300;
  c_ip_limit CONSTANT INTEGER := 30;
  c_device_limit CONSTANT INTEGER := 10;

  v_now TIMESTAMPTZ := pg_catalog.now();
  v_epoch_seconds BIGINT;
  v_window_start_epoch BIGINT;
  v_window_start TIMESTAMPTZ;
  v_retry_after_seconds INTEGER;

  v_device_bucket TEXT;
  v_trimmed_ip TEXT;
  v_parsed_inet pg_catalog.INET;
  v_ip_bucket TEXT;

  v_global_count INTEGER := 0;
  v_ip_count INTEGER := 0;
  v_device_count INTEGER := 0;
BEGIN
  -- 1. Validate p_device_id (must be a non-null UUID v1-v5)
  IF p_device_id IS NULL THEN
    RAISE EXCEPTION 'p_device_id is required' USING ERRCODE = '22023';
  END IF;

  v_device_bucket := pg_catalog.lower(p_device_id::TEXT);
  IF v_device_bucket !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'p_device_id must be a valid UUID (v1-v5)'
      USING ERRCODE = '22023';
  END IF;

  -- 2. Validate p_event_count (must be between 1 and 25 inclusive; kept for
  --    request validation and future tuning, while counters track requests)
  IF p_event_count IS NULL OR p_event_count < 1 OR p_event_count > 25 THEN
    RAISE EXCEPTION 'p_event_count must be between 1 and 25'
      USING ERRCODE = '22023';
  END IF;

  -- 3. Validate and normalize p_client_ip (or map missing IP to shared 'unknown-ip' bucket)
  IF p_client_ip IS NULL OR pg_catalog.btrim(p_client_ip) = '' THEN
    v_ip_bucket := 'unknown-ip';
  ELSE
    v_trimmed_ip := pg_catalog.lower(pg_catalog.btrim(p_client_ip));

    IF pg_catalog.char_length(v_trimmed_ip) > 45
       OR POSITION('/' IN v_trimmed_ip) > 0
       OR POSITION('%' IN v_trimmed_ip) > 0
    THEN
      RAISE EXCEPTION 'Invalid p_client_ip address'
        USING ERRCODE = '22023';
    END IF;

    BEGIN
      v_parsed_inet := v_trimmed_ip::pg_catalog.INET;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE EXCEPTION 'Invalid p_client_ip address'
          USING ERRCODE = '22023';
    END;

    v_ip_bucket := pg_catalog.lower(pg_catalog.host(v_parsed_inet));
  END IF;

  -- 4. Compute fixed 60-second UTC window boundaries and retry_after_seconds
  v_epoch_seconds := pg_catalog.floor(EXTRACT(EPOCH FROM v_now))::BIGINT;
  v_window_start_epoch := (v_epoch_seconds / c_window_seconds) * c_window_seconds;
  v_window_start := pg_catalog.to_timestamp(v_window_start_epoch::DOUBLE PRECISION);
  v_retry_after_seconds := GREATEST(
    1,
    ((v_window_start_epoch + c_window_seconds) - v_epoch_seconds)::INTEGER
  );

  -- 5. Acquire transaction-scoped advisory locks in strict deterministic order:
  --    Lock Class 1 ('global') -> Lock Class 2 ('ip') -> Lock Class 3 ('device').
  --    This guarantees deadlock freedom and serializes concurrent checks even
  --    before bucket rows exist for the current window.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    1,
    pg_catalog.hashtext('global:' || v_window_start_epoch::TEXT)
  );
  PERFORM pg_catalog.pg_advisory_xact_lock(
    2,
    pg_catalog.hashtext('ip:' || v_ip_bucket || ':' || v_window_start_epoch::TEXT)
  );
  PERFORM pg_catalog.pg_advisory_xact_lock(
    3,
    pg_catalog.hashtext('device:' || v_device_bucket || ':' || v_window_start_epoch::TEXT)
  );

  -- 6. Read current request counts for all three scopes in deterministic order
  SELECT b.request_count
    INTO v_global_count
    FROM public.analytics_rate_limit_buckets AS b
   WHERE b.scope = 'global'
     AND b.bucket_key = 'global'
     AND b.window_start = v_window_start
     FOR UPDATE;
  v_global_count := COALESCE(v_global_count, 0);

  SELECT b.request_count
    INTO v_ip_count
    FROM public.analytics_rate_limit_buckets AS b
   WHERE b.scope = 'ip'
     AND b.bucket_key = v_ip_bucket
     AND b.window_start = v_window_start
     FOR UPDATE;
  v_ip_count := COALESCE(v_ip_count, 0);

  SELECT b.request_count
    INTO v_device_count
    FROM public.analytics_rate_limit_buckets AS b
   WHERE b.scope = 'device'
     AND b.bucket_key = v_device_bucket
     AND b.window_start = v_window_start
     FOR UPDATE;
  v_device_count := COALESCE(v_device_count, 0);

  -- 7. Evaluate limits BEFORE mutating any counters (all-or-nothing: a rejected
  --    request never increments counters for scopes that would otherwise pass)
  IF v_global_count >= c_global_limit THEN
    RETURN pg_catalog.jsonb_build_object(
      'allowed', FALSE,
      'retry_after_seconds', v_retry_after_seconds,
      'scope', 'global'
    );
  END IF;

  IF v_ip_count >= c_ip_limit THEN
    RETURN pg_catalog.jsonb_build_object(
      'allowed', FALSE,
      'retry_after_seconds', v_retry_after_seconds,
      'scope', 'ip'
    );
  END IF;

  IF v_device_count >= c_device_limit THEN
    RETURN pg_catalog.jsonb_build_object(
      'allowed', FALSE,
      'retry_after_seconds', v_retry_after_seconds,
      'scope', 'device'
    );
  END IF;

  -- 8. All three scopes passed: atomically upsert and increment all three buckets.
  --    The global transaction-scoped advisory lock serializes calls through this
  --    RPC for the active window before these writes occur.
  INSERT INTO public.analytics_rate_limit_buckets (
    scope,
    bucket_key,
    window_start,
    request_count,
    updated_at
  )
  VALUES
    ('global', 'global', v_window_start, 1, v_now),
    ('ip', v_ip_bucket, v_window_start, 1, v_now),
    ('device', v_device_bucket, v_window_start, 1, v_now)
  ON CONFLICT (scope, bucket_key, window_start) DO UPDATE
  SET
    request_count = public.analytics_rate_limit_buckets.request_count + 1,
    updated_at = v_now;

  RETURN pg_catalog.jsonb_build_object(
    'allowed', TRUE,
    'retry_after_seconds', 0,
    'scope', NULL
  );
END;
$$;

COMMENT ON FUNCTION public.check_analytics_rate_limit(UUID, TEXT, INTEGER) IS
  'Atomic fixed-window (60s UTC) rate limiter for STAGE analytics ingestion. Enforces global (300), ip (30, or unknown-ip), and device (10) request limits without incrementing counters on rejected requests. Executable only by service_role.';

ALTER FUNCTION public.check_analytics_rate_limit(UUID, TEXT, INTEGER) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.check_analytics_rate_limit(UUID, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_analytics_rate_limit(UUID, TEXT, INTEGER) TO service_role;

COMMIT;
