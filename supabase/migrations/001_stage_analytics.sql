-- =============================================================================
-- STAGE Nairobi — Anonymous Analytics & Private Admin Dashboard Migration
-- File: supabase/migrations/001_stage_analytics.sql
--
-- Target Environment Assumptions & Re-run Limitations:
-- 1. Assumes a clean Supabase PostgreSQL database (`stage-analytics`) where no
--    prior incompatible `public.analytics_*` tables exist.
-- 2. `CREATE TABLE IF NOT EXISTS` does NOT alter or repair columns/constraints on
--    preexisting tables. Run the read-only preflight check before initial execution.
-- 3. All seeded stage, route, and destination catalog rows mirror the existing
--    `UNVERIFIED_DEMO` dataset in `packages/shared/src/data/nairobiDemoData.ts`
--    and use `ON CONFLICT DO NOTHING` so re-running the migration will never
--    overwrite or downgrade a record that has been manually updated to `VERIFIED`.
--
-- Security, Privacy & Data-Minimization Architecture:
-- 1. Anonymous identifiers (NOT authenticated identities):
--    - `device_id` and `session_id` are client-generated random UUIDs. Because
--      STAGE requires no commuter login, these UUIDs do not prove a unique human
--      and can be reset by app reinstalls, storage clearing, or spoofed by modified
--      clients.
-- 2. Zero PII, zero arbitrary client strings, and zero GPS coordinates stored:
--    - No names, emails, phone numbers, IP addresses, hardware IDs, or lat/lng.
--    - No free-text search queries (`destination_key` references an approved catalog).
--    - No free-text stage or route names stored from clients (`stage_id` and `route_id`
--      reference server-side catalog tables; labels are resolved via SQL joins).
-- 3. True retry idempotency:
--    - Events are keyed by `UNIQUE (device_id, client_event_id)`.
--    - Sessions are tracked in `public.analytics_sessions` keyed by `(device_id, session_id)`.
--    - Duplicate-only retry batches return 0 without modifying `analytics_devices`
--      or `analytics_sessions`.
-- 4. Server-side Edge Function ingestion only:
--    - `public.ingest_analytics_batch` is executable ONLY by `service_role`
--      (`REVOKE ALL FROM PUBLIC, anon, authenticated; GRANT EXECUTE TO service_role`).
--    - Public Android and web clients must send batches to a server-side Edge
--      Function (to be deployed separately), which holds `service_role` on the
--      server and enforces IP/global/device rate limits before calling this RPC.
-- 5. Explicit admin allowlist (`public.analytics_admins`) — ordinary authenticated
--    and anonymous users have zero read access to analytics tables or summaries.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Explicit Admin Allowlist Table (`public.analytics_admins`)
-- -----------------------------------------------------------------------------
-- Only users explicitly listed in this table are treated as analytics admins.
-- Being merely signed in (`authenticated` role) does NOT grant access.
CREATE TABLE IF NOT EXISTS public.analytics_admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT CHECK (email IS NULL OR char_length(email) <= 255),
  notes TEXT CHECK (notes IS NULL OR char_length(notes) <= 255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now()
);

COMMENT ON TABLE public.analytics_admins IS
  'Explicit allowlist of Supabase Auth user IDs authorized to view STAGE analytics. ON DELETE CASCADE removes admin status if the Auth user is deleted.';

-- -----------------------------------------------------------------------------
-- 2. Trusted Boarding Stages Catalog (`public.analytics_approved_stages`)
-- -----------------------------------------------------------------------------
-- Seeded verbatim from `NAIROBI_DEMO_STAGES` in `packages/shared/src/data/nairobiDemoData.ts`.
-- Note: All records are currently `UNVERIFIED_DEMO` data from the STAGE repo and
-- require on-the-ground confirmation before being marked `VERIFIED`.
CREATE TABLE IF NOT EXISTS public.analytics_approved_stages (
  stage_id TEXT PRIMARY KEY CHECK (
    stage_id ~ '^stage-[a-z0-9]+(-[a-z0-9]+)*$'
    AND char_length(stage_id) BETWEEN 7 AND 64
  ),
  stage_code TEXT NOT NULL UNIQUE CHECK (
    stage_code ~ '^STG-[A-Z0-9]{2,8}$'
  ),
  stage_name TEXT NOT NULL CHECK (char_length(stage_name) BETWEEN 2 AND 120),
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED_DEMO' CHECK (
    verification_status IN ('UNVERIFIED_DEMO', 'VERIFIED')
  )
);

COMMENT ON TABLE public.analytics_approved_stages IS
  'Catalog of STAGE Nairobi boarding stages from nairobiDemoData.ts (currently UNVERIFIED_DEMO).';

INSERT INTO public.analytics_approved_stages (
  stage_id,
  stage_code,
  stage_name,
  verification_status
)
VALUES
  ('stage-odeon', 'STG-ODN', 'Odeon Cinema / Latema Road Stage (Demo)', 'UNVERIFIED_DEMO'),
  ('stage-kencom', 'STG-KCM', 'Kencom Bus Stage — Moi Avenue (Demo)', 'UNVERIFIED_DEMO'),
  ('stage-khoja', 'STG-KHJ', 'Khoja Mosque / Moi Avenue Stage (Demo)', 'UNVERIFIED_DEMO'),
  ('stage-archives', 'STG-ARC', 'Archives / Ronald Ngala Stage (Demo)', 'UNVERIFIED_DEMO'),
  ('stage-railways', 'STG-RLW', 'Railways Bus Station Terminus (Demo)', 'UNVERIFIED_DEMO'),
  ('stage-ambassadeur', 'STG-AMB', 'Ambassadeur / Moi Avenue Stage (Demo)', 'UNVERIFIED_DEMO')
ON CONFLICT (stage_id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. Trusted Transit Routes Catalog (`public.analytics_approved_routes`)
-- -----------------------------------------------------------------------------
-- Seeded verbatim from `NAIROBI_DEMO_ROUTES` in `packages/shared/src/data/nairobiDemoData.ts`.
-- Includes `UNIQUE (route_id, boarding_stage_id)` so `analytics_events` can enforce
-- valid route-to-stage associations via a composite foreign key.
CREATE TABLE IF NOT EXISTS public.analytics_approved_routes (
  route_id TEXT PRIMARY KEY CHECK (
    route_id ~ '^route-[a-z0-9]+(-[a-z0-9]+)*$'
    AND char_length(route_id) BETWEEN 7 AND 64
  ),
  route_number TEXT NOT NULL CHECK (
    route_number ~ '^[0-9A-Za-z]{1,8}$'
  ),
  destination_name TEXT NOT NULL CHECK (char_length(destination_name) BETWEEN 2 AND 120),
  destination_area TEXT NOT NULL CHECK (char_length(destination_area) BETWEEN 2 AND 120),
  corridor_name TEXT NOT NULL CHECK (char_length(corridor_name) BETWEEN 2 AND 120),
  boarding_stage_id TEXT NOT NULL REFERENCES public.analytics_approved_stages(stage_id) ON DELETE RESTRICT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED_DEMO' CHECK (
    verification_status IN ('UNVERIFIED_DEMO', 'VERIFIED')
  ),
  CONSTRAINT uq_analytics_approved_routes_route_stage UNIQUE (route_id, boarding_stage_id)
);

COMMENT ON TABLE public.analytics_approved_routes IS
  'Catalog of STAGE Nairobi transit routes and their associated boarding stages from nairobiDemoData.ts (currently UNVERIFIED_DEMO).';

INSERT INTO public.analytics_approved_routes (
  route_id,
  route_number,
  destination_name,
  destination_area,
  corridor_name,
  boarding_stage_id,
  verification_status
)
VALUES
  (
    'route-105-kikuyu',
    '105',
    'Kikuyu',
    'Waiyaki Way / Western Metro',
    'Waiyaki Way Corridor',
    'stage-odeon',
    'UNVERIFIED_DEMO'
  ),
  (
    'route-23-westlands',
    '23',
    'Westlands & Sarit Centre',
    'Westlands / Parklands',
    'Uhuru Highway & Waiyaki Way',
    'stage-khoja',
    'UNVERIFIED_DEMO'
  ),
  (
    'route-111-ngong-karen',
    '111',
    'Karen & Ngong Town',
    'Ngong Road / Karen',
    'Ngong Road Corridor',
    'stage-kencom',
    'UNVERIFIED_DEMO'
  ),
  (
    'route-125-rongai',
    '125',
    'Ongata Rongai & Kiserian',
    'Magadi Road / Southern Metro',
    'Langata Road & Magadi Road',
    'stage-railways',
    'UNVERIFIED_DEMO'
  ),
  (
    'route-45-roysambu',
    '45',
    'Thika Road, Roysambu, Kasarani & Juja Corridor',
    'Thika Superhighway (A2)',
    'Thika Superhighway',
    'stage-archives',
    'UNVERIFIED_DEMO'
  ),
  (
    'route-34-jkia',
    '34',
    'JKIA Airport & Mombasa Road (Cabanas)',
    'Mombasa Road / Airport',
    'Mombasa Road (A109) Corridor',
    'stage-ambassadeur',
    'UNVERIFIED_DEMO'
  ),
  (
    'route-33-embakasi',
    '33',
    'Embakasi, Fedha & Pipeline',
    'Outer Ring / Eastlands South',
    'Jogoo Road & Outer Ring Road',
    'stage-ambassadeur',
    'UNVERIFIED_DEMO'
  ),
  (
    'route-46-kilimani',
    '46',
    'Yaya Centre, Kilimani & Kawangware',
    'Kilimani / Lavington',
    'Valley Road & Argwings Kodhek Road',
    'stage-kencom',
    'UNVERIFIED_DEMO'
  )
ON CONFLICT (route_id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 4. Approved Destinations Catalog (`public.analytics_approved_destinations`)
-- -----------------------------------------------------------------------------
-- Prevents storing arbitrary free-text search queries (which could contain PII).
-- Seeded exclusively from `QUICK_DESTINATION_SUGGESTIONS`, `POPULAR_DESTINATIONS`,
-- `destinationName`, `corridors`, and `popularStops` in `nairobiDemoData.ts`.
-- Note: For corridors/stops mentioned by more than one demo route (e.g. Kangemi on
-- routes 105 & 23, or Nyayo Stadium on routes 125 & 34), `default_route_id` points
-- to the primary corridor route in `nairobiDemoData.ts` (`UNVERIFIED_DEMO`).
CREATE TABLE IF NOT EXISTS public.analytics_approved_destinations (
  destination_key TEXT PRIMARY KEY CHECK (
    destination_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    AND char_length(destination_key) BETWEEN 2 AND 64
  ),
  destination_label TEXT NOT NULL CHECK (char_length(destination_label) BETWEEN 2 AND 80),
  corridor_area TEXT NOT NULL CHECK (char_length(corridor_area) BETWEEN 2 AND 80),
  default_route_id TEXT NOT NULL REFERENCES public.analytics_approved_routes(route_id) ON DELETE RESTRICT,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED_DEMO' CHECK (
    verification_status IN ('UNVERIFIED_DEMO', 'VERIFIED')
  )
);

COMMENT ON TABLE public.analytics_approved_destinations IS
  'Allowlist of canonical Nairobi destinations and stops from nairobiDemoData.ts (currently UNVERIFIED_DEMO). Blocks arbitrary free-text search storage.';

INSERT INTO public.analytics_approved_destinations (
  destination_key,
  destination_label,
  corridor_area,
  default_route_id,
  verification_status
)
VALUES
  -- Primary route destinations, POPULAR_DESTINATIONS & QUICK_DESTINATION_SUGGESTIONS
  ('kikuyu', 'Kikuyu', 'Waiyaki Way / Western Metro', 'route-105-kikuyu', 'UNVERIFIED_DEMO'),
  ('westlands', 'Westlands & Sarit Centre', 'Westlands / Parklands', 'route-23-westlands', 'UNVERIFIED_DEMO'),
  ('karen', 'Karen', 'Ngong Road / Karen', 'route-111-ngong-karen', 'UNVERIFIED_DEMO'),
  ('ngong', 'Ngong Town', 'Ngong Road / Karen', 'route-111-ngong-karen', 'UNVERIFIED_DEMO'),
  ('rongai', 'Ongata Rongai & Kiserian', 'Magadi Road / Southern Metro', 'route-125-rongai', 'UNVERIFIED_DEMO'),
  ('roysambu', 'Thika Road / Roysambu', 'Thika Superhighway (A2)', 'route-45-roysambu', 'UNVERIFIED_DEMO'),
  ('juja', 'Juja', 'Thika Superhighway (A2)', 'route-45-roysambu', 'UNVERIFIED_DEMO'),
  ('jkia', 'JKIA Airport', 'Mombasa Road / Airport', 'route-34-jkia', 'UNVERIFIED_DEMO'),
  ('embakasi', 'Embakasi, Fedha & Pipeline', 'Outer Ring / Eastlands South', 'route-33-embakasi', 'UNVERIFIED_DEMO'),
  ('kilimani', 'Yaya Centre, Kilimani & Kawangware', 'Kilimani / Lavington', 'route-46-kilimani', 'UNVERIFIED_DEMO'),
  -- Route 105 (`route-105-kikuyu`) corridors & popularStops
  ('abc-place', 'ABC Place', 'Waiyaki Way / Western Metro', 'route-105-kikuyu', 'UNVERIFIED_DEMO'),
  ('kangemi', 'Kangemi', 'Waiyaki Way / Western Metro', 'route-105-kikuyu', 'UNVERIFIED_DEMO'),
  ('uthiru', 'Uthiru 87', 'Waiyaki Way / Western Metro', 'route-105-kikuyu', 'UNVERIFIED_DEMO'),
  ('kinoo', 'Kinoo', 'Waiyaki Way / Western Metro', 'route-105-kikuyu', 'UNVERIFIED_DEMO'),
  -- Route 23 (`route-23-westlands`) corridors & popularStops
  ('museum-hill', 'Museum Hill & National Museum', 'Westlands / Parklands', 'route-23-westlands', 'UNVERIFIED_DEMO'),
  ('chiromo', 'Chiromo / GTC', 'Westlands / Parklands', 'route-23-westlands', 'UNVERIFIED_DEMO'),
  ('sarit-centre', 'Sarit Centre', 'Westlands / Parklands', 'route-23-westlands', 'UNVERIFIED_DEMO'),
  -- Route 111 (`route-111-ngong-karen`) corridors & popularStops
  ('knh', 'KNH / Kenyatta', 'Ngong Road / Karen', 'route-111-ngong-karen', 'UNVERIFIED_DEMO'),
  ('prestige', 'Yaya / Prestige', 'Ngong Road / Karen', 'route-111-ngong-karen', 'UNVERIFIED_DEMO'),
  ('adams-arcade', 'Adams Arcade', 'Ngong Road / Karen', 'route-111-ngong-karen', 'UNVERIFIED_DEMO'),
  ('junction-mall', 'Junction Mall', 'Ngong Road / Karen', 'route-111-ngong-karen', 'UNVERIFIED_DEMO'),
  ('lenana', 'Lenana', 'Ngong Road / Karen', 'route-111-ngong-karen', 'UNVERIFIED_DEMO'),
  -- Route 125 (`route-125-rongai`) corridors & popularStops
  ('nyayo-stadium', 'Nyayo Stadium', 'Magadi Road / Southern Metro', 'route-125-rongai', 'UNVERIFIED_DEMO'),
  ('t-mall', 'T-Mall', 'Magadi Road / Southern Metro', 'route-125-rongai', 'UNVERIFIED_DEMO'),
  ('carnivore-langata', 'Carnivore / Langata Link', 'Magadi Road / Southern Metro', 'route-125-rongai', 'UNVERIFIED_DEMO'),
  ('bomas', 'Galleria / Bomas of Kenya', 'Magadi Road / Southern Metro', 'route-125-rongai', 'UNVERIFIED_DEMO'),
  ('maasai-lodge', 'Maasai Lodge Stage', 'Magadi Road / Southern Metro', 'route-125-rongai', 'UNVERIFIED_DEMO'),
  ('kiserian', 'Kiserian', 'Magadi Road / Southern Metro', 'route-125-rongai', 'UNVERIFIED_DEMO'),
  -- Route 45 (`route-45-roysambu`) corridors & popularStops
  ('ngara', 'Ngara', 'Thika Superhighway (A2)', 'route-45-roysambu', 'UNVERIFIED_DEMO'),
  ('pangani', 'Pangani', 'Thika Superhighway (A2)', 'route-45-roysambu', 'UNVERIFIED_DEMO'),
  ('muthaiga', 'Muthaiga', 'Thika Superhighway (A2)', 'route-45-roysambu', 'UNVERIFIED_DEMO'),
  ('survey-of-kenya', 'Survey of Kenya', 'Thika Superhighway (A2)', 'route-45-roysambu', 'UNVERIFIED_DEMO'),
  ('garden-city', 'Garden City Mall', 'Thika Superhighway (A2)', 'route-45-roysambu', 'UNVERIFIED_DEMO'),
  ('kasarani', 'Kasarani', 'Thika Superhighway (A2)', 'route-45-roysambu', 'UNVERIFIED_DEMO'),
  ('githurai', 'Githurai 45', 'Thika Superhighway (A2)', 'route-45-roysambu', 'UNVERIFIED_DEMO'),
  ('ruiru', 'Ruiru', 'Thika Superhighway (A2)', 'route-45-roysambu', 'UNVERIFIED_DEMO'),
  -- Route 34 (`route-34-jkia`) corridors & popularStops
  ('capital-centre', 'Capital Centre', 'Mombasa Road / Airport', 'route-34-jkia', 'UNVERIFIED_DEMO'),
  ('nextgen-mall', 'Nextgen Mall', 'Mombasa Road / Airport', 'route-34-jkia', 'UNVERIFIED_DEMO'),
  ('imara-daima', 'GM / Imara Daima', 'Mombasa Road / Airport', 'route-34-jkia', 'UNVERIFIED_DEMO'),
  ('cabanas', 'Cabanas Stage', 'Mombasa Road / Airport', 'route-34-jkia', 'UNVERIFIED_DEMO'),
  ('mombasa-road', 'Mombasa Road (A109) Corridor', 'Mombasa Road / Airport', 'route-34-jkia', 'UNVERIFIED_DEMO'),
  -- Route 33 (`route-33-embakasi`) corridors & popularStops
  ('city-stadium', 'City Stadium', 'Outer Ring / Eastlands South', 'route-33-embakasi', 'UNVERIFIED_DEMO'),
  ('makadara', 'Makadara', 'Outer Ring / Eastlands South', 'route-33-embakasi', 'UNVERIFIED_DEMO'),
  ('donholm', 'Donholm', 'Outer Ring / Eastlands South', 'route-33-embakasi', 'UNVERIFIED_DEMO'),
  ('taj-mall', 'Taj Mall / North Airport Rd', 'Outer Ring / Eastlands South', 'route-33-embakasi', 'UNVERIFIED_DEMO'),
  ('pipeline', 'Pipeline', 'Outer Ring / Eastlands South', 'route-33-embakasi', 'UNVERIFIED_DEMO'),
  ('fedha', 'Fedha Estate', 'Outer Ring / Eastlands South', 'route-33-embakasi', 'UNVERIFIED_DEMO'),
  -- Route 46 (`route-46-kilimani`) corridors & popularStops
  ('upper-hill', 'Community / Upper Hill', 'Kilimani / Lavington', 'route-46-kilimani', 'UNVERIFIED_DEMO'),
  ('valley-road', 'Silver Springs / Valley Rd', 'Kilimani / Lavington', 'route-46-kilimani', 'UNVERIFIED_DEMO'),
  ('hurlingham', 'Hurlingham', 'Kilimani / Lavington', 'route-46-kilimani', 'UNVERIFIED_DEMO'),
  ('yaya-centre', 'Yaya Centre', 'Kilimani / Lavington', 'route-46-kilimani', 'UNVERIFIED_DEMO'),
  ('valley-arcade', 'Valley Arcade', 'Kilimani / Lavington', 'route-46-kilimani', 'UNVERIFIED_DEMO'),
  ('kawangware', 'Kawangware', 'Kilimani / Lavington', 'route-46-kilimani', 'UNVERIFIED_DEMO')
ON CONFLICT (destination_key) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 5. Anonymous Devices Table (`public.analytics_devices`)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.analytics_devices (
  device_id UUID PRIMARY KEY,
  platform TEXT NOT NULL CHECK (platform IN ('android', 'web')),
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  last_session_id UUID NOT NULL,
  session_count INTEGER NOT NULL DEFAULT 1 CHECK (session_count >= 1),
  app_version TEXT CHECK (
    app_version IS NULL
    OR (
      app_version ~ '^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}(-[a-z0-9.]{1,16})?$'
      AND char_length(app_version) <= 32
    )
  )
);

COMMENT ON TABLE public.analytics_devices IS
  'Anonymous installation/browser records keyed by a client-generated random UUID (unauthenticated identifier). Updated only when >= 1 new event is ingested.';

CREATE INDEX IF NOT EXISTS idx_analytics_devices_first_seen_at
  ON public.analytics_devices (first_seen_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_devices_platform
  ON public.analytics_devices (platform);

-- -----------------------------------------------------------------------------
-- 6. Idempotent Anonymous Sessions Table (`public.analytics_sessions`)
-- -----------------------------------------------------------------------------
-- Tracks unique `(device_id, session_id)` pairs so `analytics_devices.session_count`
-- is incremented if and only if a genuinely new session UUID is seen with at least
-- one new event, even if historical sessions are retried out of order.
CREATE TABLE IF NOT EXISTS public.analytics_sessions (
  device_id UUID NOT NULL REFERENCES public.analytics_devices(device_id) ON DELETE CASCADE,
  session_id UUID NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('android', 'web')),
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  PRIMARY KEY (device_id, session_id)
);

COMMENT ON TABLE public.analytics_sessions IS
  'Idempotent session registry keyed by (device_id, session_id). Ensures accurate session counting across retries.';

CREATE INDEX IF NOT EXISTS idx_analytics_sessions_first_seen_at
  ON public.analytics_sessions (first_seen_at DESC);

-- -----------------------------------------------------------------------------
-- 7. Internal Helpers for Validation (`sanitize_analytics_token`, `is_valid_analytics_metadata`)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sanitize_analytics_token(
  p_input TEXT,
  p_max_length INTEGER
)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v_clean TEXT;
BEGIN
  IF p_input IS NULL THEN
    RETURN NULL;
  END IF;

  v_clean := pg_catalog.lower(pg_catalog.btrim(p_input));

  IF v_clean = '' OR pg_catalog.char_length(v_clean) > p_max_length THEN
    RETURN NULL;
  END IF;

  RETURN v_clean;
END;
$$;

ALTER FUNCTION public.sanitize_analytics_token(TEXT, INTEGER) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.sanitize_analytics_token(TEXT, INTEGER) FROM PUBLIC, anon, authenticated;

-- Immutable metadata schema validator used by both `analytics_events` CHECK constraint
-- and `ingest_analytics_batch` so the two layers cannot diverge.
-- Note: `origin_id` matches the 4 CBD origins in `NAIROBI_CBD_ORIGINS` plus `'origin-gps'`
-- used by `routeFinder.ts` when GPS location is active.
CREATE OR REPLACE FUNCTION public.is_valid_analytics_metadata(
  p_event_type TEXT,
  p_metadata JSONB
)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v_key TEXT;
  v_val JSONB;
  v_int INTEGER;
BEGIN
  IF p_metadata IS NULL OR pg_catalog.jsonb_typeof(p_metadata) <> 'object' THEN
    RETURN FALSE;
  END IF;

  IF pg_catalog.pg_column_size(p_metadata) > 512 THEN
    RETURN FALSE;
  END IF;

  FOR v_key, v_val IN SELECT key, value FROM pg_catalog.jsonb_each(p_metadata)
  LOOP
    CASE v_key
      WHEN 'origin_id' THEN
        IF pg_catalog.jsonb_typeof(v_val) <> 'string'
           OR (v_val #>> '{}') NOT IN (
             'origin-archives',
             'origin-kencom',
             'origin-gpo',
             'origin-railways',
             'origin-gps'
           )
        THEN
          RETURN FALSE;
        END IF;

      WHEN 'source' THEN
        IF pg_catalog.jsonb_typeof(v_val) <> 'string'
           OR (v_val #>> '{}') NOT IN (
             'submit',
             'debounced',
             'popular_chip',
             'nearby_card',
             'route_list',
             'saved_list',
             'place_match'
           )
        THEN
          RETURN FALSE;
        END IF;

      WHEN 'reason' THEN
        IF p_event_type <> 'navigation_ended'
           OR pg_catalog.jsonb_typeof(v_val) <> 'string'
           OR (v_val #>> '{}') NOT IN ('user_stopped', 'arrived')
        THEN
          RETURN FALSE;
        END IF;

      WHEN 'previous_mode' THEN
        IF p_event_type <> 'transport_mode_selected'
           OR pg_catalog.jsonb_typeof(v_val) <> 'string'
           OR (v_val #>> '{}') NOT IN ('walking', 'driving', 'motorcycle')
        THEN
          RETURN FALSE;
        END IF;

      WHEN 'result_count' THEN
        IF p_event_type <> 'destination_search'
           OR pg_catalog.jsonb_typeof(v_val) <> 'number'
           OR (v_val #>> '{}') !~ '^[0-9]{1,3}$'
        THEN
          RETURN FALSE;
        END IF;
        v_int := (v_val #>> '{}')::INTEGER;
        IF v_int < 0 OR v_int > 100 THEN
          RETURN FALSE;
        END IF;

      WHEN 'distance_m' THEN
        IF p_event_type NOT IN ('directions_requested', 'navigation_started', 'navigation_ended')
           OR pg_catalog.jsonb_typeof(v_val) <> 'number'
           OR (v_val #>> '{}') !~ '^[0-9]{1,6}$'
        THEN
          RETURN FALSE;
        END IF;
        v_int := (v_val #>> '{}')::INTEGER;
        IF v_int < 0 OR v_int > 100000 THEN
          RETURN FALSE;
        END IF;

      WHEN 'duration_s' THEN
        IF p_event_type NOT IN ('directions_requested', 'navigation_started', 'navigation_ended')
           OR pg_catalog.jsonb_typeof(v_val) <> 'number'
           OR (v_val #>> '{}') !~ '^[0-9]{1,5}$'
        THEN
          RETURN FALSE;
        END IF;
        v_int := (v_val #>> '{}')::INTEGER;
        IF v_int < 0 OR v_int > 86400 THEN
          RETURN FALSE;
        END IF;

      ELSE
        -- Any unapproved metadata key is rejected
        RETURN FALSE;
    END CASE;
  END LOOP;

  RETURN TRUE;
END;
$$;

ALTER FUNCTION public.is_valid_analytics_metadata(TEXT, JSONB) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.is_valid_analytics_metadata(TEXT, JSONB) FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 8. Anonymous Analytics Events Table (`public.analytics_events`)
-- -----------------------------------------------------------------------------
-- Foreign-key deletion & integrity behavior:
-- - `(device_id, session_id)` -> `analytics_sessions`: ON DELETE CASCADE.
-- - `destination_key` -> `analytics_approved_destinations`: ON DELETE RESTRICT.
-- - `(route_id, stage_id)` -> `analytics_approved_routes(route_id, boarding_stage_id)`:
--   ON DELETE RESTRICT (enforces that `stage_id` is the valid boarding stage for `route_id`).
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  client_event_id UUID NOT NULL,
  device_id UUID NOT NULL REFERENCES public.analytics_devices(device_id) ON DELETE CASCADE,
  session_id UUID NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('android', 'web')),
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'app_open',
      'destination_search',
      'stage_selected',
      'directions_requested',
      'navigation_started',
      'navigation_ended',
      'transport_mode_selected'
    )
  ),
  destination_key TEXT REFERENCES public.analytics_approved_destinations(destination_key) ON DELETE RESTRICT,
  route_id TEXT REFERENCES public.analytics_approved_routes(route_id) ON DELETE RESTRICT,
  stage_id TEXT REFERENCES public.analytics_approved_stages(stage_id) ON DELETE RESTRICT,
  transport_mode TEXT CHECK (
    transport_mode IS NULL OR transport_mode IN ('walking', 'driving', 'motorcycle')
  ),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (
    public.is_valid_analytics_metadata(event_type, metadata)
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  -- Composite foreign key to session registry
  CONSTRAINT fk_analytics_events_session
    FOREIGN KEY (device_id, session_id)
    REFERENCES public.analytics_sessions(device_id, session_id)
    ON DELETE CASCADE,
  -- Composite foreign key enforcing valid (route_id, stage_id) pairing from catalog
  CONSTRAINT fk_analytics_events_route_stage_pair
    FOREIGN KEY (route_id, stage_id)
    REFERENCES public.analytics_approved_routes(route_id, boarding_stage_id)
    ON DELETE RESTRICT,
  -- Event-specific structural integrity constraint (aligned 1:1 with ingest_analytics_batch)
  CONSTRAINT chk_analytics_events_fields_by_type CHECK (
    (
      event_type = 'app_open'
      AND destination_key IS NULL
      AND route_id IS NULL
      AND stage_id IS NULL
      AND transport_mode IS NULL
    )
    OR (
      event_type = 'destination_search'
      AND destination_key IS NOT NULL
      AND route_id IS NULL
      AND stage_id IS NULL
      AND transport_mode IS NULL
    )
    OR (
      event_type = 'stage_selected'
      AND destination_key IS NULL
      AND route_id IS NOT NULL
      AND stage_id IS NOT NULL
      AND transport_mode IS NULL
    )
    OR (
      event_type IN ('directions_requested', 'navigation_started', 'navigation_ended')
      AND destination_key IS NULL
      AND route_id IS NOT NULL
      AND stage_id IS NOT NULL
      AND transport_mode IS NOT NULL
    )
    OR (
      event_type = 'transport_mode_selected'
      AND destination_key IS NULL
      AND route_id IS NULL
      AND stage_id IS NULL
      AND transport_mode IS NOT NULL
    )
  ),
  -- Idempotency constraint so offline queue retries never duplicate events
  CONSTRAINT uq_analytics_events_device_client_event UNIQUE (device_id, client_event_id)
);

COMMENT ON TABLE public.analytics_events IS
  'Sanitized anonymous usage events from STAGE Android and Web clients. Enforces valid route-stage pairs, approved destination keys, and strict metadata allowlisting.';

CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
  ON public.analytics_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_type_created
  ON public.analytics_events (event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_device_created
  ON public.analytics_events (device_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_platform_created
  ON public.analytics_events (platform, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_destination_key
  ON public.analytics_events (destination_key, created_at DESC)
  WHERE event_type = 'destination_search' AND destination_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_analytics_events_stage_selected
  ON public.analytics_events (stage_id, created_at DESC)
  WHERE event_type = 'stage_selected' AND stage_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 9. Admin Authorization Helper (`public.is_analytics_admin`)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_analytics_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.analytics_admins AS a
    WHERE a.user_id = auth.uid()
  );
$$;

COMMENT ON FUNCTION public.is_analytics_admin() IS
  'Returns true only if the current Supabase Auth user is explicitly listed in public.analytics_admins.';

ALTER FUNCTION public.is_analytics_admin() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.is_analytics_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_analytics_admin() TO authenticated;

-- -----------------------------------------------------------------------------
-- 10. Row-Level Security (RLS) & Table Privileges
-- -----------------------------------------------------------------------------
ALTER TABLE public.analytics_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_approved_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_approved_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_approved_destinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Revoke all direct table privileges from PUBLIC, anon, and authenticated roles
REVOKE ALL ON TABLE public.analytics_admins FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.analytics_approved_stages FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.analytics_approved_routes FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.analytics_approved_destinations FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.analytics_devices FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.analytics_sessions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.analytics_events FROM PUBLIC, anon, authenticated;

-- Grant read-only SELECT privilege to `authenticated` (still strictly gated by RLS below).
-- `anon` receives ZERO direct privileges on any table.
GRANT SELECT ON TABLE public.analytics_admins TO authenticated;
GRANT SELECT ON TABLE public.analytics_approved_stages TO authenticated;
GRANT SELECT ON TABLE public.analytics_approved_routes TO authenticated;
GRANT SELECT ON TABLE public.analytics_approved_destinations TO authenticated;
GRANT SELECT ON TABLE public.analytics_devices TO authenticated;
GRANT SELECT ON TABLE public.analytics_sessions TO authenticated;
GRANT SELECT ON TABLE public.analytics_events TO authenticated;

-- Drop policies if re-running migration
DROP POLICY IF EXISTS analytics_admins_select_self ON public.analytics_admins;
DROP POLICY IF EXISTS analytics_approved_stages_admin_select ON public.analytics_approved_stages;
DROP POLICY IF EXISTS analytics_approved_routes_admin_select ON public.analytics_approved_routes;
DROP POLICY IF EXISTS analytics_approved_destinations_admin_select ON public.analytics_approved_destinations;
DROP POLICY IF EXISTS analytics_devices_admin_select ON public.analytics_devices;
DROP POLICY IF EXISTS analytics_sessions_admin_select ON public.analytics_sessions;
DROP POLICY IF EXISTS analytics_events_admin_select ON public.analytics_events;

-- Policy 1: Authenticated users can check whether their own `auth.uid()` is in `analytics_admins`
CREATE POLICY analytics_admins_select_self
  ON public.analytics_admins
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Policy 2: Only allowlisted admins can SELECT from `analytics_approved_stages`
CREATE POLICY analytics_approved_stages_admin_select
  ON public.analytics_approved_stages
  FOR SELECT
  TO authenticated
  USING (public.is_analytics_admin());

-- Policy 3: Only allowlisted admins can SELECT from `analytics_approved_routes`
CREATE POLICY analytics_approved_routes_admin_select
  ON public.analytics_approved_routes
  FOR SELECT
  TO authenticated
  USING (public.is_analytics_admin());

-- Policy 4: Only allowlisted admins can SELECT from `analytics_approved_destinations`
CREATE POLICY analytics_approved_destinations_admin_select
  ON public.analytics_approved_destinations
  FOR SELECT
  TO authenticated
  USING (public.is_analytics_admin());

-- Policy 5: Only allowlisted admins can SELECT from `analytics_devices`
CREATE POLICY analytics_devices_admin_select
  ON public.analytics_devices
  FOR SELECT
  TO authenticated
  USING (public.is_analytics_admin());

-- Policy 6: Only allowlisted admins can SELECT from `analytics_sessions`
CREATE POLICY analytics_sessions_admin_select
  ON public.analytics_sessions
  FOR SELECT
  TO authenticated
  USING (public.is_analytics_admin());

-- Policy 7: Only allowlisted admins can SELECT from `analytics_events`
CREATE POLICY analytics_events_admin_select
  ON public.analytics_events
  FOR SELECT
  TO authenticated
  USING (public.is_analytics_admin());

-- Note: Zero INSERT/UPDATE/DELETE policies or grants exist for `anon` or `authenticated`.
-- Public clients must submit events to a server-side Edge Function, which invokes
-- `public.ingest_analytics_batch` using the server-only `service_role` credential.

-- -----------------------------------------------------------------------------
-- 11. Hardened Idempotent Batch Ingestion RPC (`public.ingest_analytics_batch`)
-- -----------------------------------------------------------------------------
-- Server-Side Edge Function Architecture:
-- - Direct execution by `anon` and `authenticated` is REVOKED.
-- - Execution is granted exclusively to `service_role`.
-- - Mobile and web clients must call a server-side Edge Function (not yet deployed)
--   that enforces IP, global, and per-device rate limits before calling this RPC.
-- Accepted Top-Level Event Object Keys (all other keys are rejected):
--   `client_event_id`, `event_type`, `destination_key`, `route_id`,
--   `stage_id`, `transport_mode`, `metadata`
--
-- Accepted `metadata` Object Keys (all other keys are rejected):
--   `origin_id`, `source`, `reason`, `previous_mode`,
--   `result_count`, `distance_m`, `duration_s`
--
-- True Idempotency & Atomic Batch Semantics:
-- 1. Acquires a transaction-scoped advisory lock per `p_device_id` to serialize
--    concurrent retries from the same device without blocking other devices.
-- 2. Validates every event in `p_events` before performing any table writes.
--    If any event is malformed, `RAISE EXCEPTION` aborts the entire batch.
-- 3. Checks whether each validated event's `(p_device_id, client_event_id)` already
--    exists in `public.analytics_events`.
-- 4. If all events in the batch are duplicates, returns `0` immediately without
--    updating `analytics_devices` or `analytics_sessions`.
-- 5. Only when the first genuinely new event is inserted does the function upsert
--    `analytics_devices` and `analytics_sessions`, incrementing `session_count`
--    if and only if `(p_device_id, p_session_id)` was not already registered in
--    `analytics_sessions`.
CREATE OR REPLACE FUNCTION public.ingest_analytics_batch(
  p_device_id UUID,
  p_session_id UUID,
  p_platform TEXT,
  p_app_version TEXT DEFAULT NULL,
  p_events JSONB DEFAULT '[]'::jsonb
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now TIMESTAMPTZ := pg_catalog.now();
  v_clean_platform TEXT;
  v_clean_version TEXT;
  v_batch_size INTEGER;
  v_item JSONB;
  v_client_event_id_text TEXT;
  v_client_event_id UUID;
  v_event_type TEXT;
  v_destination_key TEXT;
  v_route_id TEXT;
  v_stage_id TEXT;
  v_transport_mode TEXT;
  v_raw_meta JSONB;
  v_origin_id TEXT;
  v_source TEXT;
  v_reason TEXT;
  v_previous_mode TEXT;
  v_result_count INTEGER;
  v_distance_m INTEGER;
  v_duration_s INTEGER;
  v_clean_meta JSONB;
  v_prepared_events JSONB := '[]'::jsonb;
  v_prep_item JSONB;
  v_device_session_touched BOOLEAN := FALSE;
  v_is_new_session BOOLEAN := FALSE;
  v_row_count INTEGER := 0;
  v_inserted_count INTEGER := 0;
BEGIN
  -- 1. Validate top-level arguments and overall payload bounds
  IF p_device_id IS NULL THEN
    RAISE EXCEPTION 'p_device_id is required' USING ERRCODE = '22023';
  END IF;

  IF p_session_id IS NULL THEN
    RAISE EXCEPTION 'p_session_id is required' USING ERRCODE = '22023';
  END IF;

  v_clean_platform := public.sanitize_analytics_token(p_platform, 16);
  IF v_clean_platform IS NULL OR v_clean_platform NOT IN ('android', 'web') THEN
    RAISE EXCEPTION 'Invalid platform: must be android or web' USING ERRCODE = '22023';
  END IF;

  IF p_app_version IS NOT NULL AND pg_catalog.btrim(p_app_version) <> '' THEN
    v_clean_version := public.sanitize_analytics_token(p_app_version, 32);
    IF v_clean_version IS NULL
       OR v_clean_version !~ '^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}(-[a-z0-9.]{1,16})?$'
    THEN
      RAISE EXCEPTION 'Invalid app_version format (expected semver e.g. 1.0.0)'
        USING ERRCODE = '22023';
    END IF;
  ELSE
    v_clean_version := NULL;
  END IF;

  IF p_events IS NULL OR pg_catalog.jsonb_typeof(p_events) <> 'array' THEN
    RAISE EXCEPTION 'p_events must be a JSON array' USING ERRCODE = '22023';
  END IF;

  IF pg_catalog.pg_column_size(p_events) > 16384 THEN
    RAISE EXCEPTION 'Batch payload exceeds maximum allowed size (16384 bytes)'
      USING ERRCODE = '22023';
  END IF;

  v_batch_size := pg_catalog.jsonb_array_length(p_events);
  IF v_batch_size < 1 OR v_batch_size > 25 THEN
    RAISE EXCEPTION 'Batch size must be between 1 and 25 events' USING ERRCODE = '22023';
  END IF;

  -- Serialize concurrent batch submissions for the same anonymous device_id
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_device_id::TEXT, 0)
  );

  -- 2. Pass 1: Strictly validate every event in the batch before any database write
  FOR v_item IN SELECT value FROM pg_catalog.jsonb_array_elements(p_events)
  LOOP
    IF pg_catalog.jsonb_typeof(v_item) <> 'object' THEN
      RAISE EXCEPTION 'Each event item must be a JSON object' USING ERRCODE = '22023';
    END IF;

    IF pg_catalog.pg_column_size(v_item) > 1024 THEN
      RAISE EXCEPTION 'Individual event item exceeds 1024 bytes' USING ERRCODE = '22023';
    END IF;

    -- Reject any unknown top-level event object keys
    IF EXISTS (
      SELECT 1
      FROM pg_catalog.jsonb_object_keys(v_item) AS k(key_name)
      WHERE k.key_name NOT IN (
        'client_event_id',
        'event_type',
        'destination_key',
        'route_id',
        'stage_id',
        'transport_mode',
        'metadata'
      )
    ) THEN
      RAISE EXCEPTION 'Event object contains unsupported top-level key(s)'
        USING ERRCODE = '22023';
    END IF;

    -- Require a valid client_event_id UUID on every event for deterministic retry idempotency
    IF NOT (v_item ? 'client_event_id') OR pg_catalog.jsonb_typeof(v_item->'client_event_id') <> 'string' THEN
      RAISE EXCEPTION 'Each event requires a string UUID in client_event_id'
        USING ERRCODE = '22023';
    END IF;

    v_client_event_id_text := public.sanitize_analytics_token(v_item->>'client_event_id', 36);
    IF v_client_event_id_text IS NULL
       OR v_client_event_id_text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    THEN
      RAISE EXCEPTION 'Each event requires a valid UUID v1-v5 in client_event_id'
        USING ERRCODE = '22023';
    END IF;
    v_client_event_id := v_client_event_id_text::UUID;

    -- Validate event_type allowlist
    IF NOT (v_item ? 'event_type') OR pg_catalog.jsonb_typeof(v_item->'event_type') <> 'string' THEN
      RAISE EXCEPTION 'Each event requires a string event_type'
        USING ERRCODE = '22023';
    END IF;

    v_event_type := public.sanitize_analytics_token(v_item->>'event_type', 40);
    IF v_event_type IS NULL OR v_event_type NOT IN (
      'app_open',
      'destination_search',
      'stage_selected',
      'directions_requested',
      'navigation_started',
      'navigation_ended',
      'transport_mode_selected'
    ) THEN
      RAISE EXCEPTION 'Unsupported event_type: %', COALESCE(v_item->>'event_type', 'NULL')
        USING ERRCODE = '22023';
    END IF;

    -- Reject non-string types on optional identifier fields when not JSON null
    IF (v_item ? 'destination_key') AND v_item->'destination_key' <> 'null'::jsonb AND pg_catalog.jsonb_typeof(v_item->'destination_key') <> 'string' THEN
      RAISE EXCEPTION 'destination_key must be a string when provided' USING ERRCODE = '22023';
    END IF;
    IF (v_item ? 'route_id') AND v_item->'route_id' <> 'null'::jsonb AND pg_catalog.jsonb_typeof(v_item->'route_id') <> 'string' THEN
      RAISE EXCEPTION 'route_id must be a string when provided' USING ERRCODE = '22023';
    END IF;
    IF (v_item ? 'stage_id') AND v_item->'stage_id' <> 'null'::jsonb AND pg_catalog.jsonb_typeof(v_item->'stage_id') <> 'string' THEN
      RAISE EXCEPTION 'stage_id must be a string when provided' USING ERRCODE = '22023';
    END IF;
    IF (v_item ? 'transport_mode') AND v_item->'transport_mode' <> 'null'::jsonb AND pg_catalog.jsonb_typeof(v_item->'transport_mode') <> 'string' THEN
      RAISE EXCEPTION 'transport_mode must be a string when provided' USING ERRCODE = '22023';
    END IF;

    -- Extract candidate identifier tokens
    v_destination_key := public.sanitize_analytics_token(v_item->>'destination_key', 64);
    v_route_id := public.sanitize_analytics_token(v_item->>'route_id', 64);
    v_stage_id := public.sanitize_analytics_token(v_item->>'stage_id', 64);
    v_transport_mode := public.sanitize_analytics_token(v_item->>'transport_mode', 20);

    -- Reject empty/overlong non-null strings
    IF (v_item ? 'destination_key') AND v_item->'destination_key' <> 'null'::jsonb AND v_destination_key IS NULL THEN
      RAISE EXCEPTION 'Malformed destination_key' USING ERRCODE = '22023';
    END IF;
    IF (v_item ? 'route_id') AND v_item->'route_id' <> 'null'::jsonb AND v_route_id IS NULL THEN
      RAISE EXCEPTION 'Malformed route_id' USING ERRCODE = '22023';
    END IF;
    IF (v_item ? 'stage_id') AND v_item->'stage_id' <> 'null'::jsonb AND v_stage_id IS NULL THEN
      RAISE EXCEPTION 'Malformed stage_id' USING ERRCODE = '22023';
    END IF;
    IF (v_item ? 'transport_mode') AND v_item->'transport_mode' <> 'null'::jsonb AND v_transport_mode IS NULL THEN
      RAISE EXCEPTION 'Malformed transport_mode' USING ERRCODE = '22023';
    END IF;

    IF v_transport_mode IS NOT NULL AND v_transport_mode NOT IN ('walking', 'driving', 'motorcycle') THEN
      RAISE EXCEPTION 'Invalid transport_mode: %', v_transport_mode USING ERRCODE = '22023';
    END IF;

    -- Enforce event-specific required & forbidden fields (aligned 1:1 with chk_analytics_events_fields_by_type)
    CASE v_event_type
      WHEN 'app_open' THEN
        IF v_destination_key IS NOT NULL OR v_route_id IS NOT NULL OR v_stage_id IS NOT NULL OR v_transport_mode IS NOT NULL THEN
          RAISE EXCEPTION 'app_open must not include destination_key, route_id, stage_id, or transport_mode'
            USING ERRCODE = '22023';
        END IF;

      WHEN 'destination_search' THEN
        IF v_destination_key IS NULL THEN
          RAISE EXCEPTION 'destination_search requires destination_key'
            USING ERRCODE = '22023';
        END IF;
        IF v_route_id IS NOT NULL OR v_stage_id IS NOT NULL OR v_transport_mode IS NOT NULL THEN
          RAISE EXCEPTION 'destination_search must not include route_id, stage_id, or transport_mode'
            USING ERRCODE = '22023';
        END IF;

      WHEN 'stage_selected' THEN
        IF v_stage_id IS NULL OR v_route_id IS NULL THEN
          RAISE EXCEPTION 'stage_selected requires stage_id and route_id'
            USING ERRCODE = '22023';
        END IF;
        IF v_destination_key IS NOT NULL OR v_transport_mode IS NOT NULL THEN
          RAISE EXCEPTION 'stage_selected must not include destination_key or transport_mode'
            USING ERRCODE = '22023';
        END IF;

      WHEN 'directions_requested', 'navigation_started', 'navigation_ended' THEN
        IF v_stage_id IS NULL OR v_route_id IS NULL OR v_transport_mode IS NULL THEN
          RAISE EXCEPTION '% requires stage_id, route_id, and transport_mode', v_event_type
            USING ERRCODE = '22023';
        END IF;
        IF v_destination_key IS NOT NULL THEN
          RAISE EXCEPTION '% must not include destination_key', v_event_type
            USING ERRCODE = '22023';
        END IF;

      WHEN 'transport_mode_selected' THEN
        IF v_transport_mode IS NULL THEN
          RAISE EXCEPTION 'transport_mode_selected requires transport_mode'
            USING ERRCODE = '22023';
        END IF;
        IF v_destination_key IS NOT NULL OR v_route_id IS NOT NULL OR v_stage_id IS NOT NULL THEN
          RAISE EXCEPTION 'transport_mode_selected must not include destination_key, route_id, or stage_id'
            USING ERRCODE = '22023';
        END IF;
    END CASE;

    -- Validate catalog membership and route-stage pairing
    IF v_destination_key IS NOT NULL AND NOT EXISTS (
      SELECT 1
      FROM public.analytics_approved_destinations AS d
      WHERE d.destination_key = v_destination_key
    ) THEN
      RAISE EXCEPTION 'Unapproved destination_key: %', v_destination_key
        USING ERRCODE = '22023';
    END IF;

    IF v_route_id IS NOT NULL AND v_stage_id IS NOT NULL THEN
      IF NOT EXISTS (
        SELECT 1
        FROM public.analytics_approved_routes AS r
        WHERE r.route_id = v_route_id
      ) THEN
        RAISE EXCEPTION 'Unapproved route_id: %', v_route_id
          USING ERRCODE = '22023';
      END IF;

      IF NOT EXISTS (
        SELECT 1
        FROM public.analytics_approved_stages AS s
        WHERE s.stage_id = v_stage_id
      ) THEN
        RAISE EXCEPTION 'Unapproved stage_id: %', v_stage_id
          USING ERRCODE = '22023';
      END IF;

      IF NOT EXISTS (
        SELECT 1
        FROM public.analytics_approved_routes AS r
        WHERE r.route_id = v_route_id
          AND r.boarding_stage_id = v_stage_id
      ) THEN
        RAISE EXCEPTION 'stage_id (%) is not associated with route_id (%) in analytics_approved_routes',
          v_stage_id, v_route_id
          USING ERRCODE = '22023';
      END IF;
    END IF;

    -- Validate metadata object and reject unknown metadata keys
    IF (v_item ? 'metadata') AND v_item->'metadata' <> 'null'::jsonb AND pg_catalog.jsonb_typeof(v_item->'metadata') <> 'object' THEN
      RAISE EXCEPTION 'metadata must be a JSON object when provided' USING ERRCODE = '22023';
    END IF;

    v_raw_meta := CASE
      WHEN pg_catalog.jsonb_typeof(v_item->'metadata') = 'object' THEN v_item->'metadata'
      ELSE '{}'::jsonb
    END;

    IF EXISTS (
      SELECT 1
      FROM pg_catalog.jsonb_object_keys(v_raw_meta) AS mk(key_name)
      WHERE mk.key_name NOT IN (
        'origin_id',
        'source',
        'reason',
        'previous_mode',
        'result_count',
        'distance_m',
        'duration_s'
      )
    ) THEN
      RAISE EXCEPTION 'Event metadata contains unsupported key(s)'
        USING ERRCODE = '22023';
    END IF;

    -- Reset metadata working variables for this iteration
    v_origin_id := NULL;
    v_source := NULL;
    v_reason := NULL;
    v_previous_mode := NULL;
    v_result_count := NULL;
    v_distance_m := NULL;
    v_duration_s := NULL;

    IF (v_raw_meta ? 'origin_id') AND v_raw_meta->'origin_id' <> 'null'::jsonb THEN
      IF pg_catalog.jsonb_typeof(v_raw_meta->'origin_id') <> 'string' THEN
        RAISE EXCEPTION 'metadata.origin_id must be a string' USING ERRCODE = '22023';
      END IF;
      v_origin_id := public.sanitize_analytics_token(v_raw_meta->>'origin_id', 32);
      IF v_origin_id IS NULL OR v_origin_id NOT IN (
        'origin-archives',
        'origin-kencom',
        'origin-gpo',
        'origin-railways',
        'origin-gps'
      ) THEN
        RAISE EXCEPTION 'Invalid metadata.origin_id' USING ERRCODE = '22023';
      END IF;
    END IF;

    IF (v_raw_meta ? 'source') AND v_raw_meta->'source' <> 'null'::jsonb THEN
      IF pg_catalog.jsonb_typeof(v_raw_meta->'source') <> 'string' THEN
        RAISE EXCEPTION 'metadata.source must be a string' USING ERRCODE = '22023';
      END IF;
      v_source := public.sanitize_analytics_token(v_raw_meta->>'source', 32);
      IF v_source IS NULL OR v_source NOT IN (
        'submit',
        'debounced',
        'popular_chip',
        'nearby_card',
        'route_list',
        'saved_list',
        'place_match'
      ) THEN
        RAISE EXCEPTION 'Invalid metadata.source' USING ERRCODE = '22023';
      END IF;
    END IF;

    IF (v_raw_meta ? 'reason') AND v_raw_meta->'reason' <> 'null'::jsonb THEN
      IF v_event_type <> 'navigation_ended' THEN
        RAISE EXCEPTION 'metadata.reason is only allowed on navigation_ended events'
          USING ERRCODE = '22023';
      END IF;
      IF pg_catalog.jsonb_typeof(v_raw_meta->'reason') <> 'string' THEN
        RAISE EXCEPTION 'metadata.reason must be a string' USING ERRCODE = '22023';
      END IF;
      v_reason := public.sanitize_analytics_token(v_raw_meta->>'reason', 32);
      IF v_reason IS NULL OR v_reason NOT IN ('user_stopped', 'arrived') THEN
        RAISE EXCEPTION 'Invalid metadata.reason' USING ERRCODE = '22023';
      END IF;
    END IF;

    IF (v_raw_meta ? 'previous_mode') AND v_raw_meta->'previous_mode' <> 'null'::jsonb THEN
      IF v_event_type <> 'transport_mode_selected' THEN
        RAISE EXCEPTION 'metadata.previous_mode is only allowed on transport_mode_selected events'
          USING ERRCODE = '22023';
      END IF;
      IF pg_catalog.jsonb_typeof(v_raw_meta->'previous_mode') <> 'string' THEN
        RAISE EXCEPTION 'metadata.previous_mode must be a string' USING ERRCODE = '22023';
      END IF;
      v_previous_mode := public.sanitize_analytics_token(v_raw_meta->>'previous_mode', 20);
      IF v_previous_mode IS NULL OR v_previous_mode NOT IN ('walking', 'driving', 'motorcycle') THEN
        RAISE EXCEPTION 'Invalid metadata.previous_mode' USING ERRCODE = '22023';
      END IF;
    END IF;

    IF (v_raw_meta ? 'result_count') AND v_raw_meta->'result_count' <> 'null'::jsonb THEN
      IF v_event_type <> 'destination_search' THEN
        RAISE EXCEPTION 'metadata.result_count is only allowed on destination_search events'
          USING ERRCODE = '22023';
      END IF;
      IF pg_catalog.jsonb_typeof(v_raw_meta->'result_count') <> 'number'
         OR (v_raw_meta->>'result_count') !~ '^[0-9]{1,3}$'
      THEN
        RAISE EXCEPTION 'Invalid metadata.result_count' USING ERRCODE = '22023';
      END IF;
      v_result_count := (v_raw_meta->>'result_count')::INTEGER;
      IF v_result_count < 0 OR v_result_count > 100 THEN
        RAISE EXCEPTION 'metadata.result_count out of bounds (0..100)' USING ERRCODE = '22023';
      END IF;
    END IF;

    IF (v_raw_meta ? 'distance_m') AND v_raw_meta->'distance_m' <> 'null'::jsonb THEN
      IF v_event_type NOT IN ('directions_requested', 'navigation_started', 'navigation_ended') THEN
        RAISE EXCEPTION 'metadata.distance_m is only allowed on directions/navigation events'
          USING ERRCODE = '22023';
      END IF;
      IF pg_catalog.jsonb_typeof(v_raw_meta->'distance_m') <> 'number'
         OR (v_raw_meta->>'distance_m') !~ '^[0-9]{1,6}$'
      THEN
        RAISE EXCEPTION 'Invalid metadata.distance_m' USING ERRCODE = '22023';
      END IF;
      v_distance_m := (v_raw_meta->>'distance_m')::INTEGER;
      IF v_distance_m < 0 OR v_distance_m > 100000 THEN
        RAISE EXCEPTION 'metadata.distance_m out of bounds (0..100000)' USING ERRCODE = '22023';
      END IF;
    END IF;

    IF (v_raw_meta ? 'duration_s') AND v_raw_meta->'duration_s' <> 'null'::jsonb THEN
      IF v_event_type NOT IN ('directions_requested', 'navigation_started', 'navigation_ended') THEN
        RAISE EXCEPTION 'metadata.duration_s is only allowed on directions/navigation events'
          USING ERRCODE = '22023';
      END IF;
      IF pg_catalog.jsonb_typeof(v_raw_meta->'duration_s') <> 'number'
         OR (v_raw_meta->>'duration_s') !~ '^[0-9]{1,5}$'
      THEN
        RAISE EXCEPTION 'Invalid metadata.duration_s' USING ERRCODE = '22023';
      END IF;
      v_duration_s := (v_raw_meta->>'duration_s')::INTEGER;
      IF v_duration_s < 0 OR v_duration_s > 86400 THEN
        RAISE EXCEPTION 'metadata.duration_s out of bounds (0..86400)' USING ERRCODE = '22023';
      END IF;
    END IF;

    v_clean_meta := pg_catalog.jsonb_strip_nulls(
      pg_catalog.jsonb_build_object(
        'origin_id', v_origin_id,
        'source', v_source,
        'reason', v_reason,
        'previous_mode', v_previous_mode,
        'result_count', v_result_count,
        'distance_m', v_distance_m,
        'duration_s', v_duration_s
      )
    );

    IF NOT public.is_valid_analytics_metadata(v_event_type, v_clean_meta) THEN
      RAISE EXCEPTION 'Constructed metadata failed validation check' USING ERRCODE = '22023';
    END IF;

    v_prepared_events := v_prepared_events || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'client_event_id', v_client_event_id,
        'event_type', v_event_type,
        'destination_key', v_destination_key,
        'route_id', v_route_id,
        'stage_id', v_stage_id,
        'transport_mode', v_transport_mode,
        'metadata', v_clean_meta
      )
    );
  END LOOP;

  -- 3. Pass 2: Insert only genuinely new events; touch device/session tables ONLY if >= 1 new event exists
  FOR v_prep_item IN SELECT value FROM pg_catalog.jsonb_array_elements(v_prepared_events)
  LOOP
    v_client_event_id := (v_prep_item->>'client_event_id')::UUID;

    -- Skip if this (device_id, client_event_id) is already recorded in analytics_events
    IF EXISTS (
      SELECT 1
      FROM public.analytics_events AS ev
      WHERE ev.device_id = p_device_id
        AND ev.client_event_id = v_client_event_id
    ) THEN
      CONTINUE;
    END IF;

    -- First genuinely new event in this batch: upsert device and session records
    IF NOT v_device_session_touched THEN
      v_is_new_session := NOT EXISTS (
        SELECT 1
        FROM public.analytics_sessions AS s
        WHERE s.device_id = p_device_id
          AND s.session_id = p_session_id
      );

      INSERT INTO public.analytics_devices (
        device_id,
        platform,
        first_seen_at,
        last_seen_at,
        last_session_id,
        session_count,
        app_version
      )
      VALUES (
        p_device_id,
        v_clean_platform,
        v_now,
        v_now,
        p_session_id,
        1,
        v_clean_version
      )
      ON CONFLICT (device_id) DO UPDATE
      SET
        platform = EXCLUDED.platform,
        last_seen_at = v_now,
        session_count = public.analytics_devices.session_count + CASE
          WHEN v_is_new_session THEN 1
          ELSE 0
        END,
        last_session_id = EXCLUDED.last_session_id,
        app_version = COALESCE(EXCLUDED.app_version, public.analytics_devices.app_version);

      INSERT INTO public.analytics_sessions (
        device_id,
        session_id,
        platform,
        first_seen_at,
        last_seen_at
      )
      VALUES (
        p_device_id,
        p_session_id,
        v_clean_platform,
        v_now,
        v_now
      )
      ON CONFLICT (device_id, session_id) DO UPDATE
      SET
        platform = EXCLUDED.platform,
        last_seen_at = v_now;

      v_device_session_touched := TRUE;
    END IF;

    INSERT INTO public.analytics_events (
      client_event_id,
      device_id,
      session_id,
      platform,
      event_type,
      destination_key,
      route_id,
      stage_id,
      transport_mode,
      metadata,
      created_at
    )
    VALUES (
      v_client_event_id,
      p_device_id,
      p_session_id,
      v_clean_platform,
      v_prep_item->>'event_type',
      v_prep_item->>'destination_key',
      v_prep_item->>'route_id',
      v_prep_item->>'stage_id',
      v_prep_item->>'transport_mode',
      v_prep_item->'metadata',
      v_now
    )
    ON CONFLICT (device_id, client_event_id) DO NOTHING;

    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_inserted_count := v_inserted_count + v_row_count;
  END LOOP;

  RETURN v_inserted_count;
END;
$$;

COMMENT ON FUNCTION public.ingest_analytics_batch(UUID, UUID, TEXT, TEXT, JSONB) IS
  'Server-side atomic batch ingestion RPC invoked by the STAGE analytics Edge Function (service_role only). Guarantees true retry idempotency (duplicate-only retries do not touch device/session tables).';

ALTER FUNCTION public.ingest_analytics_batch(UUID, UUID, TEXT, TEXT, JSONB) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.ingest_analytics_batch(UUID, UUID, TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_analytics_batch(UUID, UUID, TEXT, TEXT, JSONB) TO service_role;

-- -----------------------------------------------------------------------------
-- 12. Admin Dashboard Summary Function (`public.get_admin_analytics_summary`)
-- -----------------------------------------------------------------------------
-- Explicit UTC Date-Window & Metric Definitions:
-- - `v_today_utc_date`: `(now() AT TIME ZONE 'UTC')::DATE`
-- - `v_today_start_utc`: `(v_today_utc_date::TIMESTAMP) AT TIME ZONE 'UTC'` (`00:00:00Z` today)
-- - `dau`: Distinct devices with >= 1 event where `created_at >= v_today_start_utc`.
-- - `dau_rolling_24h`: Distinct devices with >= 1 event where `created_at >= now() - INTERVAL '24 hours'`.
-- - `wau`: Distinct devices with >= 1 event in the last 7 UTC calendar days inclusive
--   (`created_at >= ((v_today_utc_date - 6)::TIMESTAMP) AT TIME ZONE 'UTC'`).
-- - `mau`: Distinct devices with >= 1 event in the last 30 UTC calendar days inclusive
--   (`created_at >= ((v_today_utc_date - 29)::TIMESTAMP) AT TIME ZONE 'UTC'`).
-- - `active_devices_in_period`: Distinct devices with >= 1 event in the selected `p_days`
--   UTC calendar window (`created_at >= ((v_today_utc_date - (p_days - 1))::TIMESTAMP) AT TIME ZONE 'UTC'`).
-- - `new_devices_in_period`: Active devices in the selected period whose `first_seen_at >= v_since_utc`.
-- - `returning_devices_in_period`: Active devices in the selected period whose `first_seen_at < v_since_utc`.
--   (`new_devices_in_period + returning_devices_in_period = active_devices_in_period`).
CREATE OR REPLACE FUNCTION public.get_admin_analytics_summary(
  p_days INTEGER DEFAULT 30
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now TIMESTAMPTZ := pg_catalog.now();
  v_today_utc_date DATE := (v_now AT TIME ZONE 'UTC')::DATE;
  v_today_start_utc TIMESTAMPTZ := (v_today_utc_date::TIMESTAMP) AT TIME ZONE 'UTC';
  v_wau_start_utc TIMESTAMPTZ := ((v_today_utc_date - 6)::TIMESTAMP) AT TIME ZONE 'UTC';
  v_mau_start_utc TIMESTAMPTZ := ((v_today_utc_date - 29)::TIMESTAMP) AT TIME ZONE 'UTC';
  v_since_utc_date DATE;
  v_since_utc TIMESTAMPTZ;
  v_result JSONB;
BEGIN
  -- 1. Enforce explicit admin authorization
  IF NOT public.is_analytics_admin() THEN
    RAISE EXCEPTION 'Access denied: analytics administrator privileges required.'
      USING ERRCODE = '42501';
  END IF;

  -- 2. Validate date-range parameter (1 to 365 days)
  IF p_days IS NULL OR p_days < 1 OR p_days > 365 THEN
    RAISE EXCEPTION 'Invalid p_days parameter: must be between 1 and 365.'
      USING ERRCODE = '22023';
  END IF;

  v_since_utc_date := v_today_utc_date - (p_days - 1);
  v_since_utc := (v_since_utc_date::TIMESTAMP) AT TIME ZONE 'UTC';

  -- 3. Aggregate dashboard metrics using explicit UTC boundaries and mutually exclusive cohorts
  WITH
  total_registered_devices AS (
    SELECT COUNT(*)::BIGINT AS total_devices
    FROM public.analytics_devices
  ),
  active_device_windows AS (
    SELECT
      COUNT(DISTINCT e.device_id) FILTER (
        WHERE e.created_at >= v_today_start_utc
      )::BIGINT AS dau,
      COUNT(DISTINCT e.device_id) FILTER (
        WHERE e.created_at >= v_now - INTERVAL '24 hours'
      )::BIGINT AS dau_rolling_24h,
      COUNT(DISTINCT e.device_id) FILTER (
        WHERE e.created_at >= v_wau_start_utc
      )::BIGINT AS wau,
      COUNT(DISTINCT e.device_id) FILTER (
        WHERE e.created_at >= v_mau_start_utc
      )::BIGINT AS mau,
      COUNT(DISTINCT e.device_id) FILTER (
        WHERE e.created_at >= v_since_utc
      )::BIGINT AS active_devices_in_period
    FROM public.analytics_events AS e
    WHERE e.created_at >= LEAST(v_since_utc, v_mau_start_utc)
  ),
  period_active_devices AS (
    SELECT DISTINCT e.device_id
    FROM public.analytics_events AS e
    WHERE e.created_at >= v_since_utc
  ),
  new_vs_returning AS (
    SELECT
      COUNT(*) FILTER (WHERE d.first_seen_at >= v_since_utc)::BIGINT AS new_devices_in_period,
      COUNT(*) FILTER (WHERE d.first_seen_at < v_since_utc)::BIGINT AS returning_devices_in_period
    FROM period_active_devices AS pad
    INNER JOIN public.analytics_devices AS d
      ON d.device_id = pad.device_id
  ),
  event_kpis AS (
    SELECT
      COUNT(*)::BIGINT AS total_events_in_period,
      COUNT(DISTINCT (device_id, session_id))::BIGINT AS active_sessions_in_period,
      COUNT(*) FILTER (WHERE event_type = 'app_open')::BIGINT AS app_opens_in_period,
      COUNT(*) FILTER (WHERE event_type = 'destination_search')::BIGINT AS total_searches_in_period,
      COUNT(*) FILTER (WHERE event_type = 'stage_selected')::BIGINT AS stage_selections_in_period,
      COUNT(*) FILTER (WHERE event_type = 'directions_requested')::BIGINT AS directions_requested_in_period,
      COUNT(*) FILTER (WHERE event_type = 'navigation_started')::BIGINT AS navigation_started_in_period,
      COUNT(*) FILTER (WHERE event_type = 'navigation_ended')::BIGINT AS navigation_ended_in_period,
      COUNT(*) FILTER (
        WHERE event_type = 'navigation_ended'
          AND metadata->>'reason' = 'arrived'
      )::BIGINT AS navigation_arrived_in_period
    FROM public.analytics_events
    WHERE created_at >= v_since_utc
  ),
  platform_split AS (
    SELECT
      p.platform,
      COALESCE(d.total_devices, 0)::BIGINT AS total_devices,
      COALESCE(e.active_devices_in_period, 0)::BIGINT AS active_devices_in_period,
      COALESCE(e.events_in_period, 0)::BIGINT AS events_in_period
    FROM (VALUES ('android'), ('web')) AS p(platform)
    LEFT JOIN (
      SELECT
        platform,
        COUNT(*) AS total_devices
      FROM public.analytics_devices
      GROUP BY platform
    ) AS d ON d.platform = p.platform
    LEFT JOIN (
      SELECT
        platform,
        COUNT(DISTINCT device_id) AS active_devices_in_period,
        COUNT(*) AS events_in_period
      FROM public.analytics_events
      WHERE created_at >= v_since_utc
      GROUP BY platform
    ) AS e ON e.platform = p.platform
    ORDER BY p.platform
  ),
  top_destinations AS (
    SELECT
      e.destination_key,
      ad.destination_label,
      ad.corridor_area,
      ad.default_route_id,
      ad.verification_status,
      COUNT(*)::BIGINT AS search_count,
      COUNT(DISTINCT e.device_id)::BIGINT AS unique_devices
    FROM public.analytics_events AS e
    INNER JOIN public.analytics_approved_destinations AS ad
      ON ad.destination_key = e.destination_key
    WHERE e.created_at >= v_since_utc
      AND e.event_type = 'destination_search'
      AND e.destination_key IS NOT NULL
    GROUP BY
      e.destination_key,
      ad.destination_label,
      ad.corridor_area,
      ad.default_route_id,
      ad.verification_status
    ORDER BY search_count DESC, unique_devices DESC, e.destination_key ASC
    LIMIT 15
  ),
  top_stages AS (
    SELECT
      e.stage_id,
      s.stage_code,
      s.stage_name,
      e.route_id,
      r.route_number,
      r.destination_name,
      r.destination_area,
      s.verification_status,
      COUNT(*)::BIGINT AS selection_count,
      COUNT(DISTINCT e.device_id)::BIGINT AS unique_devices
    FROM public.analytics_events AS e
    INNER JOIN public.analytics_approved_stages AS s
      ON s.stage_id = e.stage_id
    INNER JOIN public.analytics_approved_routes AS r
      ON r.route_id = e.route_id
    WHERE e.created_at >= v_since_utc
      AND e.event_type = 'stage_selected'
      AND e.stage_id IS NOT NULL
      AND e.route_id IS NOT NULL
    GROUP BY
      e.stage_id,
      s.stage_code,
      s.stage_name,
      e.route_id,
      r.route_number,
      r.destination_name,
      r.destination_area,
      s.verification_status
    ORDER BY selection_count DESC, unique_devices DESC, e.stage_id ASC, e.route_id ASC
    LIMIT 15
  ),
  transport_modes AS (
    SELECT
      m.mode AS transport_mode,
      COALESCE(e.mode_selected_count, 0)::BIGINT AS mode_selected_count,
      COALESCE(e.directions_count, 0)::BIGINT AS directions_requested_count,
      COALESCE(e.nav_started_count, 0)::BIGINT AS navigation_started_count,
      COALESCE(e.nav_ended_count, 0)::BIGINT AS navigation_ended_count
    FROM (VALUES ('walking'), ('driving'), ('motorcycle')) AS m(mode)
    LEFT JOIN (
      SELECT
        transport_mode,
        COUNT(*) FILTER (WHERE event_type = 'transport_mode_selected') AS mode_selected_count,
        COUNT(*) FILTER (WHERE event_type = 'directions_requested') AS directions_count,
        COUNT(*) FILTER (WHERE event_type = 'navigation_started') AS nav_started_count,
        COUNT(*) FILTER (WHERE event_type = 'navigation_ended') AS nav_ended_count
      FROM public.analytics_events
      WHERE created_at >= v_since_utc
        AND transport_mode IS NOT NULL
      GROUP BY transport_mode
    ) AS e ON e.transport_mode = m.mode
    ORDER BY
      CASE m.mode
        WHEN 'walking' THEN 1
        WHEN 'driving' THEN 2
        WHEN 'motorcycle' THEN 3
        ELSE 4
      END
  ),
  daily_series AS (
    SELECT gs.day_ts::DATE AS day_bucket
    FROM pg_catalog.generate_series(
      v_since_utc_date::TIMESTAMP,
      v_today_utc_date::TIMESTAMP,
      INTERVAL '1 day'
    ) AS gs(day_ts)
  ),
  daily_trend AS (
    SELECT
      pg_catalog.to_char(s.day_bucket, 'YYYY-MM-DD') AS day,
      COALESCE(e.active_devices, 0)::BIGINT AS active_devices,
      COALESCE(d.new_devices, 0)::BIGINT AS new_devices,
      COALESCE(e.total_events, 0)::BIGINT AS total_events,
      COALESCE(e.searches, 0)::BIGINT AS searches,
      COALESCE(e.stage_selections, 0)::BIGINT AS stage_selections,
      COALESCE(e.navigations_started, 0)::BIGINT AS navigations_started
    FROM daily_series AS s
    LEFT JOIN (
      SELECT
        (created_at AT TIME ZONE 'UTC')::DATE AS day_bucket,
        COUNT(DISTINCT device_id) AS active_devices,
        COUNT(*) AS total_events,
        COUNT(*) FILTER (WHERE event_type = 'destination_search') AS searches,
        COUNT(*) FILTER (WHERE event_type = 'stage_selected') AS stage_selections,
        COUNT(*) FILTER (WHERE event_type = 'navigation_started') AS navigations_started
      FROM public.analytics_events
      WHERE created_at >= v_since_utc
      GROUP BY 1
    ) AS e ON e.day_bucket = s.day_bucket
    LEFT JOIN (
      SELECT
        (d_inner.first_seen_at AT TIME ZONE 'UTC')::DATE AS day_bucket,
        COUNT(*) AS new_devices
      FROM public.analytics_devices AS d_inner
      WHERE d_inner.first_seen_at >= v_since_utc
        AND EXISTS (
          SELECT 1
          FROM public.analytics_events AS ev
          WHERE ev.device_id = d_inner.device_id
            AND (ev.created_at AT TIME ZONE 'UTC')::DATE = (d_inner.first_seen_at AT TIME ZONE 'UTC')::DATE
        )
      GROUP BY 1
    ) AS d ON d.day_bucket = s.day_bucket
    ORDER BY s.day_bucket ASC
  )
  SELECT pg_catalog.jsonb_build_object(
    'generated_at', v_now,
    'period_days', p_days,
    'since_utc', v_since_utc,
    'today_start_utc', v_today_start_utc,
    'window_definitions', pg_catalog.jsonb_build_object(
      'timezone', 'UTC',
      'identity_note', 'device_id and session_id are unauthenticated client-generated UUIDs; platform is client-reported.',
      'active_device_rule', 'Distinct device_id with >= 1 valid event in public.analytics_events within the UTC window',
      'dau', 'Current UTC calendar day ([today_start_utc, now])',
      'dau_rolling_24h', 'Trailing 24 hours ([now - 24 hours, now])',
      'wau', 'Last 7 UTC calendar days inclusive ([today_start_utc - 6 days, now])',
      'mau', 'Last 30 UTC calendar days inclusive ([today_start_utc - 29 days, now])',
      'new_devices_in_period', 'Active devices in [since_utc, now] with first_seen_at >= since_utc',
      'returning_devices_in_period', 'Active devices in [since_utc, now] with first_seen_at < since_utc'
    ),
    'kpis', (
      SELECT
        pg_catalog.to_jsonb(trd.*)
        || pg_catalog.to_jsonb(adw.*)
        || pg_catalog.to_jsonb(nvr.*)
        || pg_catalog.to_jsonb(ek.*)
      FROM total_registered_devices AS trd
      CROSS JOIN active_device_windows AS adw
      CROSS JOIN new_vs_returning AS nvr
      CROSS JOIN event_kpis AS ek
    ),
    'platform_breakdown', COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(platform_split.*)) FROM platform_split), '[]'::jsonb),
    'top_searched_destinations', COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(top_destinations.*)) FROM top_destinations), '[]'::jsonb),
    'top_selected_stages', COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(top_stages.*)) FROM top_stages), '[]'::jsonb),
    'transport_mode_breakdown', COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(transport_modes.*)) FROM transport_modes), '[]'::jsonb),
    'daily_activity_trend', COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(daily_trend.*)) FROM daily_trend), '[]'::jsonb)
  )
  INTO v_result;

  RETURN v_result;
END;
$$;

COMMENT ON FUNCTION public.get_admin_analytics_summary(INTEGER) IS
  'Admin-only read-only analytics summary RPC for the STAGE private web dashboard.';

ALTER FUNCTION public.get_admin_analytics_summary(INTEGER) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.get_admin_analytics_summary(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_analytics_summary(INTEGER) TO authenticated;

COMMIT;
