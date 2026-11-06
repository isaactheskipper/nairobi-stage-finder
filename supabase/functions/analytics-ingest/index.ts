// =============================================================================
// STAGE Nairobi — Anonymous Analytics Ingestion Edge Function
// File: supabase/functions/analytics-ingest/index.ts
//
// Responsibilities:
// 1. Accept anonymous batch analytics events from STAGE Android and web clients
//    without requiring commuter accounts or login (`verify_jwt = false`).
// 2. Enforce HTTP method (`POST`, `OPTIONS`), `Content-Type: application/json`,
//    and strict 16 KB raw request body byte limits before parsing JSON.
// 3. Validate the complete request envelope, event batch (1..25 events), UUIDs,
//    platform, semver app_version, event-specific required/forbidden fields,
//    approved catalog identifiers, and metadata rules in 1:1 alignment with
//    `supabase/migrations/001_stage_analytics.sql`.
// 4. Safely extract forwarded client IP headers and expose a clean, pluggable
//    interface for shared global/IP/device rate limiting (without claiming that
//    ephemeral in-memory isolate counters provide distributed enforcement).
// 5. Invoke `public.ingest_analytics_batch` via PostgREST RPC using
//    `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` exclusively on the server.
// 6. Return sanitized JSON responses without leaking database errors, stack
//    traces, or credentials, and without logging sensitive identifiers/payloads.
// =============================================================================

declare const Deno:
  | {
      env: {
        get(key: string): string | undefined;
      };
      serve?: (handler: (req: Request) => Response | Promise<Response>) => void;
    }
  | undefined;

// -----------------------------------------------------------------------------
// 1. Payload & Contract Constants (Aligned 1:1 with 001_stage_analytics.sql)
// -----------------------------------------------------------------------------
export const MAX_RAW_BODY_BYTES = 16_384;
export const MAX_EVENT_ITEM_BYTES = 1_024;
export const MAX_METADATA_BYTES = 512;
export const MIN_BATCH_EVENTS = 1;
export const MAX_BATCH_EVENTS = 25;
export const RPC_TIMEOUT_MS = 8_000;

const UUID_V1_TO_V5_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const APP_VERSION_REGEX =
  /^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}(-[a-z0-9.]{1,16})?$/;
const STAGE_ID_REGEX = /^stage-[a-z0-9]+(-[a-z0-9]+)*$/;
const ROUTE_ID_REGEX = /^route-[a-z0-9]+(-[a-z0-9]+)*$/;
const DESTINATION_KEY_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const UNSIGNED_INT_3_DIGITS = /^[0-9]{1,3}$/;
const UNSIGNED_INT_5_DIGITS = /^[0-9]{1,5}$/;
const UNSIGNED_INT_6_DIGITS = /^[0-9]{1,6}$/;
const JSON_CONTENT_TYPE_REGEX = /^application\/json(?:\s*;.*)?$/i;
const IPV4_OCTET_REGEX = /^(?:0|[1-9][0-9]{0,2})$/;
const IPV6_HEXTET_REGEX = /^[0-9a-fA-F]{1,4}$/;

const ALLOWED_PLATFORMS = new Set<string>(['android', 'web']);

const ALLOWED_EVENT_TYPES = new Set<string>([
  'app_open',
  'destination_search',
  'stage_selected',
  'directions_requested',
  'navigation_started',
  'navigation_ended',
  'transport_mode_selected',
]);

const ALLOWED_TRANSPORT_MODES = new Set<string>([
  'walking',
  'driving',
  'motorcycle',
]);

const ALLOWED_TOP_LEVEL_REQUEST_KEYS = new Set<string>([
  'device_id',
  'session_id',
  'platform',
  'app_version',
  'events',
]);

const ALLOWED_EVENT_OBJECT_KEYS = new Set<string>([
  'client_event_id',
  'event_type',
  'destination_key',
  'route_id',
  'stage_id',
  'transport_mode',
  'metadata',
]);

const ALLOWED_METADATA_KEYS = new Set<string>([
  'origin_id',
  'source',
  'reason',
  'previous_mode',
  'result_count',
  'distance_m',
  'duration_s',
]);

const ALLOWED_ORIGIN_IDS = new Set<string>([
  'origin-archives',
  'origin-kencom',
  'origin-gpo',
  'origin-railways',
  'origin-gps',
]);

const ALLOWED_SOURCES = new Set<string>([
  'submit',
  'debounced',
  'popular_chip',
  'nearby_card',
  'route_list',
  'saved_list',
  'place_match',
]);

const ALLOWED_NAVIGATION_END_REASONS = new Set<string>([
  'user_stopped',
  'arrived',
]);

// Seeded catalog from `001_stage_analytics.sql`
const APPROVED_STAGES = new Set<string>([
  'stage-odeon',
  'stage-kencom',
  'stage-khoja',
  'stage-archives',
  'stage-railways',
  'stage-ambassadeur',
]);

const APPROVED_ROUTE_STAGE_MAP: Readonly<Record<string, string>> = Object.freeze({
  'route-105-kikuyu': 'stage-odeon',
  'route-23-westlands': 'stage-khoja',
  'route-111-ngong-karen': 'stage-kencom',
  'route-125-rongai': 'stage-railways',
  'route-45-roysambu': 'stage-archives',
  'route-34-jkia': 'stage-ambassadeur',
  'route-33-embakasi': 'stage-ambassadeur',
  'route-46-kilimani': 'stage-kencom',
});

const APPROVED_DESTINATIONS = new Set<string>([
  'kikuyu',
  'westlands',
  'karen',
  'ngong',
  'rongai',
  'roysambu',
  'juja',
  'jkia',
  'embakasi',
  'kilimani',
  'abc-place',
  'kangemi',
  'uthiru',
  'kinoo',
  'museum-hill',
  'chiromo',
  'sarit-centre',
  'knh',
  'prestige',
  'adams-arcade',
  'junction-mall',
  'lenana',
  'nyayo-stadium',
  't-mall',
  'carnivore-langata',
  'bomas',
  'maasai-lodge',
  'kiserian',
  'ngara',
  'pangani',
  'muthaiga',
  'survey-of-kenya',
  'garden-city',
  'kasarani',
  'githurai',
  'ruiru',
  'capital-centre',
  'nextgen-mall',
  'imara-daima',
  'cabanas',
  'mombasa-road',
  'city-stadium',
  'makadara',
  'donholm',
  'taj-mall',
  'pipeline',
  'fedha',
  'upper-hill',
  'valley-road',
  'hurlingham',
  'yaya-centre',
  'valley-arcade',
  'kawangware',
]);

/**
 * Local development CORS origins ONLY.
 *
 * PRODUCTION REQUIREMENT:
 * Before production deployment, set the `ANALYTICS_ALLOWED_ORIGINS` secret in
 * Supabase Edge Functions to the exact origin(s) of the deployed STAGE web app
 * (scheme + hostname + optional port, comma-separated if multiple, with no
 * trailing slashes and never wildcard `*`).
 *
 * Note:
 * - Native Android clients (`apps/mobile`) typically omit the `Origin` header,
 *   which is permitted without emitting `Access-Control-Allow-Origin`.
 * - Browser requests carrying an unapproved `Origin` header are rejected.
 * - CORS is a browser cross-origin control only and is never treated as client
 *   authentication.
 */
const DEFAULT_ALLOWED_ORIGINS = Object.freeze([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
]);

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

// -----------------------------------------------------------------------------
// 2. Types & Rate-Limiting Interface
// -----------------------------------------------------------------------------
export type EnvGetter = (key: string) => string | undefined;

export interface SanitizedAnalyticsMetadata {
  origin_id?: string;
  source?: string;
  reason?: string;
  previous_mode?: string;
  result_count?: number;
  distance_m?: number;
  duration_s?: number;
}

export interface SanitizedAnalyticsEvent {
  client_event_id: string;
  event_type: string;
  destination_key: string | null;
  route_id: string | null;
  stage_id: string | null;
  transport_mode: string | null;
  metadata: SanitizedAnalyticsMetadata;
}

export interface ValidatedBatchPayload {
  p_device_id: string;
  p_session_id: string;
  p_platform: 'android' | 'web';
  p_app_version: string | null;
  p_events: SanitizedAnalyticsEvent[];
}

export interface RateLimitContext {
  /**
   * Validated client IP extracted from a trusted proxy header (`null` if absent,
   * untrusted, or malformed). Never use as an authentication boundary; when
   * `null`, a durable rate limiter must still enforce global and per-device
   * limits (plus a shared `unknown-ip` bucket if desired).
   */
  clientIp: string | null;
  /** Validated client-generated anonymous device UUID (unauthenticated). */
  deviceId: string;
  /** Number of events in the current batch (1..25). */
  eventCount: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds?: number;
  scope?: 'global' | 'ip' | 'device';
}

/**
 * Pluggable interface for shared, durable distributed rate limiting (e.g.,
 * backed by Upstash Redis, Cloudflare WAF Rate Limiting, or a dedicated SQL
 * rate-limit store).
 *
 * IMPORTANT ARCHITECTURAL NOTE:
 * - In-memory isolate counters are intentionally NOT used because Supabase Edge
 *   Function isolates scale horizontally and recycle frequently, so per-isolate
 *   memory cannot enforce reliable global, per-IP, or per-device rate limits.
 * - A production implementation of `AnalyticsRateLimiter` must enforce shared,
 *   durable limits across:
 *   1. `global`: overall request/event throughput ceiling across all traffic.
 *   2. `ip`: per-IP window when `context.clientIp !== null` (and a shared
 *      unidentified-IP bucket when `context.clientIp === null`).
 *   3. `device`: per-`deviceId` window as a secondary guard against single-client bursts.
 */
export interface AnalyticsRateLimiter {
  /**
   * Optional flag identifying a development-only no-op placeholder so the
   * request handler can unconditionally fail closed if a no-op limiter is
   * ever injected.
   */
  readonly isDevelopmentNoop?: boolean;
  checkLimit(context: RateLimitContext): Promise<RateLimitDecision>;
}

/**
 * DEVELOPMENT-ONLY NO-OP PLACEHOLDER (`noopRateLimiter`).
 *
 * WARNING: This implementation provides ZERO protection against request
 * flooding or distributed abuse. `handleAnalyticsIngestRequest` unconditionally
 * rejects any rate limiter with `isDevelopmentNoop === true` (returning HTTP 500)
 * so unprotected ingestion can never occur.
 */
export const noopRateLimiter: AnalyticsRateLimiter = {
  isDevelopmentNoop: true,
  async checkLimit(_context: RateLimitContext): Promise<RateLimitDecision> {
    return { allowed: true };
  },
};

// -----------------------------------------------------------------------------
// 3. Helper Utilities (Env, IP Validation & Extraction, CORS, Sanitization)
// -----------------------------------------------------------------------------
function defaultGetEnv(key: string): string | undefined {
  if (typeof Deno !== 'undefined' && Deno?.env) {
    return Deno.env.get(key);
  }
  return undefined;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.prototype.toString.call(value) === '[object Object]'
  );
}

function utf8ByteLength(input: string): number {
  return textEncoder.encode(input).byteLength;
}

/**
 * Mirrors `public.sanitize_analytics_token(p_input, p_max_length)` in
 * `supabase/migrations/001_stage_analytics.sql`.
 */
function sanitizeToken(input: unknown, maxLength: number): string | null {
  if (typeof input !== 'string') {
    return null;
  }
  const clean = input.trim().toLowerCase();
  if (clean.length === 0 || clean.length > maxLength) {
    return null;
  }
  return clean;
}

/**
 * Strictly validates an IPv4 address in dotted-quad decimal notation (`0.0.0.0`
 * to `255.255.255.255`), rejecting leading zeros, non-decimal tokens, or extra segments.
 */
export function isValidIpv4(candidate: string): boolean {
  if (candidate.length < 7 || candidate.length > 15) {
    return false;
  }
  const parts = candidate.split('.');
  if (parts.length !== 4) {
    return false;
  }
  for (const part of parts) {
    if (!IPV4_OCTET_REGEX.test(part)) {
      return false;
    }
    const octet = Number(part);
    if (octet < 0 || octet > 255) {
      return false;
    }
  }
  return true;
}

/**
 * Strictly validates an IPv6 address (standard 8-hextet, RFC 5952 `::`
 * zero-compressed, or IPv4-embedded e.g. `::ffff:192.0.2.1`). Zone indices
 * (`%eth0`), ports, brackets, and malformed colon sequences are rejected.
 */
export function isValidIpv6(candidate: string): boolean {
  if (
    candidate.length < 2 ||
    candidate.length > 45 ||
    !candidate.includes(':') ||
    candidate.includes('%')
  ) {
    return false;
  }

  // Reject triple-or-more colons (`:::`) or leading/trailing single colon
  if (
    candidate.includes(':::') ||
    (candidate.startsWith(':') && !candidate.startsWith('::')) ||
    (candidate.endsWith(':') && !candidate.endsWith('::'))
  ) {
    return false;
  }

  const doubleColonParts = candidate.split('::');
  if (doubleColonParts.length > 2) {
    // At most one `::` zero-compression marker is valid in IPv6
    return false;
  }

  const hasCompression = doubleColonParts.length === 2;
  const leftRaw = doubleColonParts[0] ?? '';
  const rightRaw = hasCompression ? (doubleColonParts[1] ?? '') : '';

  const leftGroups = leftRaw.length > 0 ? leftRaw.split(':') : [];
  const rightGroups = rightRaw.length > 0 ? rightRaw.split(':') : [];

  let ipv4GroupEquivalent = 0;

  // Check if the final segment is an embedded IPv4 address (e.g. `::ffff:192.0.2.1`)
  const trailingSegmentList = hasCompression
    ? rightGroups.length > 0
      ? rightGroups
      : null
    : leftGroups.length > 0
      ? leftGroups
      : null;

  if (trailingSegmentList !== null) {
    const lastSegment = trailingSegmentList[trailingSegmentList.length - 1];
    if (lastSegment !== undefined && lastSegment.includes('.')) {
      if (!isValidIpv4(lastSegment)) {
        return false;
      }
      trailingSegmentList.pop();
      ipv4GroupEquivalent = 2; // An embedded IPv4 address occupies 32 bits (2 hextets)
    }
  }

  for (const group of leftGroups) {
    if (!IPV6_HEXTET_REGEX.test(group)) {
      return false;
    }
  }

  for (const group of rightGroups) {
    if (!IPV6_HEXTET_REGEX.test(group)) {
      return false;
    }
  }

  const totalHextets =
    leftGroups.length + rightGroups.length + ipv4GroupEquivalent;

  if (hasCompression) {
    // `::` must compress at least one 16-bit group, so explicit groups must be <= 7
    return totalHextets >= 0 && totalHextets <= 7;
  }

  return totalHextets === 8;
}

/**
 * Validates that a candidate string is a well-formed IPv4 or IPv6 address.
 */
export function isValidIpAddress(candidate: string): boolean {
  return isValidIpv4(candidate) || isValidIpv6(candidate);
}

/**
 * Extracts a validated client IP address for advisory rate-limiting context.
 *
 * Proxy Trust Model & Deployment Assumptions:
 * 1. `cf-connecting-ip` (Trusted by default on Supabase Edge Functions):
 *    In the hosted Supabase Edge Runtime, Cloudflare terminates the incoming
 *    connection and overwrites `cf-connecting-ip` with the connecting client IP.
 * 2. `x-real-ip` / `x-forwarded-for` (NOT trusted by default):
 *    Unauthenticated clients can send arbitrary `X-Forwarded-For` or `X-Real-IP`
 *    headers unless a trusted reverse proxy strips or overwrites them. Taking the
 *    leftmost hop of an untrusted `X-Forwarded-For` header allows trivial IP
 *    spoofing. Therefore, these headers are ignored unless the operator
 *    explicitly sets `ANALYTICS_TRUST_PROXY_HEADERS=true` behind a proxy that
 *    sanitizes them (in which case `x-real-ip` or the rightmost proxy-appended
 *    hop of `x-forwarded-for` is inspected).
 * 3. Never a security boundary:
 *    Client IP is never used for authentication or authorization, and is never
 *    logged or persisted. If a valid IP cannot be established from a trusted
 *    header, `null` is returned safely without throwing.
 */
export function extractClientIp(
  req: Request,
  getEnv: EnvGetter = defaultGetEnv
): string | null {
  try {
    const cfIp = req.headers.get('cf-connecting-ip');
    if (cfIp !== null) {
      const trimmed = cfIp.trim();
      if (isValidIpAddress(trimmed)) {
        return trimmed.toLowerCase();
      }
      // If `cf-connecting-ip` is present but malformed, do not fall back to
      // potentially spoofed headers.
      return null;
    }

    const trustProxyHeaders =
      (getEnv('ANALYTICS_TRUST_PROXY_HEADERS') ?? '').trim().toLowerCase() ===
      'true';
    if (!trustProxyHeaders) {
      return null;
    }

    const realIp = req.headers.get('x-real-ip');
    if (realIp !== null) {
      const trimmed = realIp.trim();
      if (isValidIpAddress(trimmed)) {
        return trimmed.toLowerCase();
      }
    }

    const forwardedFor = req.headers.get('x-forwarded-for');
    if (forwardedFor !== null) {
      const hops = forwardedFor
        .split(',')
        .map((hop) => hop.trim())
        .filter((hop) => hop.length > 0);
      // Use the rightmost hop appended by the immediate trusted proxy rather than
      // the client-controlled leftmost hop.
      const trustedHop = hops.length > 0 ? hops[hops.length - 1] : undefined;
      if (trustedHop && isValidIpAddress(trustedHop)) {
        return trustedHop.toLowerCase();
      }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves the allowlist of browser `Origin` values from `ANALYTICS_ALLOWED_ORIGINS`.
 *
 * Production Configuration:
 * - Set `ANALYTICS_ALLOWED_ORIGINS` in Supabase Edge Function secrets to the
 *   exact origin(s) of the deployed STAGE web application before production use.
 * - Wildcard `*` entries and origins with paths/trailing slashes are ignored.
 * - Falls back to `DEFAULT_ALLOWED_ORIGINS` (`localhost` / `127.0.0.1` ports
 *   5173 and 4173) only when `ANALYTICS_ALLOWED_ORIGINS` is unset.
 */
function resolveAllowedOrigins(getEnv: EnvGetter): Set<string> {
  const configured = getEnv('ANALYTICS_ALLOWED_ORIGINS');
  if (!configured || configured.trim().length === 0) {
    return new Set<string>(DEFAULT_ALLOWED_ORIGINS);
  }
  const parsed = configured
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0 && origin !== '*');
  return new Set<string>(parsed.length > 0 ? parsed : DEFAULT_ALLOWED_ORIGINS);
}

interface CorsResolution {
  originAllowed: boolean;
  headers: Record<string, string>;
}

/**
 * Resolves CORS headers for a request.
 * - Native mobile clients typically omit the `Origin` header (`origin === null`),
 *   which is permitted without emitting `Access-Control-Allow-Origin`.
 * - Browser clients send an `Origin` header, which must match the configured
 *   allowlist (`ANALYTICS_ALLOWED_ORIGINS`). Wildcard `*` is never emitted.
 */
function evaluateCors(req: Request, getEnv: EnvGetter): CorsResolution {
  const originHeader = req.headers.get('origin');
  const baseHeaders: Record<string, string> = {
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  };

  if (originHeader === null) {
    return {
      originAllowed: true,
      headers: baseHeaders,
    };
  }

  const normalizedOrigin = originHeader.trim();
  const allowedOrigins = resolveAllowedOrigins(getEnv);
  if (!allowedOrigins.has(normalizedOrigin)) {
    return {
      originAllowed: false,
      headers: baseHeaders,
    };
  }

  return {
    originAllowed: true,
    headers: {
      ...baseHeaders,
      'Access-Control-Allow-Origin': normalizedOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers':
        'content-type, apikey, authorization, x-client-info',
      'Access-Control-Max-Age': '86400',
    },
  };
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

// -----------------------------------------------------------------------------
// 4. Bounded Raw Request Body Reader (16 KB Enforced Before Parsing)
// -----------------------------------------------------------------------------
type ReadBodyResult =
  | { ok: true; text: string }
  | { ok: false; status: 400 | 413; message: string };

async function readBoundedRequestBody(
  req: Request,
  maxBytes: number
): Promise<ReadBodyResult> {
  const contentLengthHeader = req.headers.get('content-length');
  if (contentLengthHeader !== null && contentLengthHeader.trim() !== '') {
    const trimmedLen = contentLengthHeader.trim();
    if (!/^[0-9]+$/.test(trimmedLen)) {
      return {
        ok: false,
        status: 400,
        message: 'Malformed Content-Length header.',
      };
    }
    const declaredBytes = Number(trimmedLen);
    if (!Number.isSafeInteger(declaredBytes) || declaredBytes < 0) {
      return {
        ok: false,
        status: 400,
        message: 'Invalid Content-Length header.',
      };
    }
    if (declaredBytes > maxBytes) {
      return {
        ok: false,
        status: 413,
        message: `Request body exceeds maximum size of ${maxBytes} bytes.`,
      };
    }
  }

  if (!req.body) {
    return {
      ok: false,
      status: 400,
      message: 'Request body is required.',
    };
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (value && value.byteLength > 0) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          try {
            await reader.cancel();
          } catch {
            // Ignore stream cancel errors
          }
          return {
            ok: false,
            status: 413,
            message: `Request body exceeds maximum size of ${maxBytes} bytes.`,
          };
        }
        chunks.push(value);
      }
    }
  } catch {
    return {
      ok: false,
      status: 400,
      message: 'Failed to read request body stream.',
    };
  }

  if (totalBytes === 0) {
    return {
      ok: false,
      status: 400,
      message: 'Request body must not be empty.',
    };
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const decoded = textDecoder.decode(merged);
    if (decoded.trim().length === 0) {
      return {
        ok: false,
        status: 400,
        message: 'Request body must not be empty.',
      };
    }
    return { ok: true, text: decoded };
  } catch {
    return {
      ok: false,
      status: 400,
      message: 'Request body must be valid UTF-8 encoded JSON.',
    };
  }
}

// -----------------------------------------------------------------------------
// 5. Strict Request & Event Batch Validation (1:1 Match with SQL Contract)
// -----------------------------------------------------------------------------
type ValidationResult =
  | { ok: true; value: ValidatedBatchPayload }
  | { ok: false; message: string };

/**
 * Strictly validates the parsed JSON body against the contract of
 * `public.ingest_analytics_batch` in `supabase/migrations/001_stage_analytics.sql`.
 */
export function validateAnalyticsBatchPayload(
  rawPayload: unknown
): ValidationResult {
  if (!isPlainObject(rawPayload)) {
    return { ok: false, message: 'Request body must be a JSON object.' };
  }

  // Reject any unexpected top-level request keys
  for (const key of Object.keys(rawPayload)) {
    if (!ALLOWED_TOP_LEVEL_REQUEST_KEYS.has(key)) {
      return {
        ok: false,
        message: 'Request body contains unsupported top-level key(s).',
      };
    }
  }

  // 1. Validate device_id (UUID v1-v5)
  const deviceId = sanitizeToken(rawPayload.device_id, 36);
  if (!deviceId || !UUID_V1_TO_V5_REGEX.test(deviceId)) {
    return {
      ok: false,
      message: 'device_id must be a valid UUID (v1-v5).',
    };
  }

  // 2. Validate session_id (UUID v1-v5)
  const sessionId = sanitizeToken(rawPayload.session_id, 36);
  if (!sessionId || !UUID_V1_TO_V5_REGEX.test(sessionId)) {
    return {
      ok: false,
      message: 'session_id must be a valid UUID (v1-v5).',
    };
  }

  // 3. Validate platform ('android' | 'web')
  const platform = sanitizeToken(rawPayload.platform, 16);
  if (!platform || !ALLOWED_PLATFORMS.has(platform)) {
    return {
      ok: false,
      message: 'platform must be "android" or "web".',
    };
  }

  // 4. Validate optional app_version (semver or null)
  let appVersion: string | null = null;
  if (rawPayload.app_version !== undefined && rawPayload.app_version !== null) {
    if (typeof rawPayload.app_version !== 'string') {
      return {
        ok: false,
        message: 'app_version must be a string or null when provided.',
      };
    }
    if (rawPayload.app_version.trim() !== '') {
      const cleanVersion = sanitizeToken(rawPayload.app_version, 32);
      if (!cleanVersion || !APP_VERSION_REGEX.test(cleanVersion)) {
        return {
          ok: false,
          message: 'Invalid app_version format (expected semver e.g. 1.0.0).',
        };
      }
      appVersion = cleanVersion;
    }
  }

  // 5. Validate events array (1..25 items)
  if (!Array.isArray(rawPayload.events)) {
    return {
      ok: false,
      message: 'events must be a JSON array.',
    };
  }

  if (
    rawPayload.events.length < MIN_BATCH_EVENTS ||
    rawPayload.events.length > MAX_BATCH_EVENTS
  ) {
    return {
      ok: false,
      message: `Batch size must be between ${MIN_BATCH_EVENTS} and ${MAX_BATCH_EVENTS} events.`,
    };
  }

  const sanitizedEvents: SanitizedAnalyticsEvent[] = [];

  for (let i = 0; i < rawPayload.events.length; i++) {
    const item = rawPayload.events[i];
    if (!isPlainObject(item)) {
      return {
        ok: false,
        message: `Event at index ${i} must be a JSON object.`,
      };
    }

    if (utf8ByteLength(JSON.stringify(item)) > MAX_EVENT_ITEM_BYTES) {
      return {
        ok: false,
        message: `Event at index ${i} exceeds ${MAX_EVENT_ITEM_BYTES} bytes.`,
      };
    }

    // Reject unknown top-level event keys (e.g. arbitrary fields or client timestamps)
    for (const key of Object.keys(item)) {
      if (!ALLOWED_EVENT_OBJECT_KEYS.has(key)) {
        return {
          ok: false,
          message: `Event at index ${i} contains unsupported top-level key(s).`,
        };
      }
    }

    // Validate client_event_id (UUID v1-v5)
    const clientEventId = sanitizeToken(item.client_event_id, 36);
    if (!clientEventId || !UUID_V1_TO_V5_REGEX.test(clientEventId)) {
      return {
        ok: false,
        message: `Event at index ${i} requires a valid UUID (v1-v5) in client_event_id.`,
      };
    }

    // Validate event_type
    const eventType = sanitizeToken(item.event_type, 40);
    if (!eventType || !ALLOWED_EVENT_TYPES.has(eventType)) {
      return {
        ok: false,
        message: `Event at index ${i} has an unsupported event_type.`,
      };
    }

    // Validate optional identifier fields (must be string when present and not null)
    const optionalStringFields = [
      { key: 'destination_key', maxLen: 64 },
      { key: 'route_id', maxLen: 64 },
      { key: 'stage_id', maxLen: 64 },
      { key: 'transport_mode', maxLen: 20 },
    ] as const;

    const extractedTokens: Record<
      'destination_key' | 'route_id' | 'stage_id' | 'transport_mode',
      string | null
    > = {
      destination_key: null,
      route_id: null,
      stage_id: null,
      transport_mode: null,
    };

    for (const field of optionalStringFields) {
      const rawVal = item[field.key];
      if (rawVal !== undefined && rawVal !== null) {
        if (typeof rawVal !== 'string') {
          return {
            ok: false,
            message: `${field.key} at event index ${i} must be a string when provided.`,
          };
        }
        const token = sanitizeToken(rawVal, field.maxLen);
        if (token === null) {
          return {
            ok: false,
            message: `Malformed ${field.key} at event index ${i}.`,
          };
        }
        extractedTokens[field.key] = token;
      }
    }

    const destinationKey = extractedTokens.destination_key;
    const routeId = extractedTokens.route_id;
    const stageId = extractedTokens.stage_id;
    const transportMode = extractedTokens.transport_mode;

    if (
      transportMode !== null &&
      !ALLOWED_TRANSPORT_MODES.has(transportMode)
    ) {
      return {
        ok: false,
        message: `Invalid transport_mode at event index ${i}.`,
      };
    }

    // Enforce event-specific required & forbidden fields (aligned 1:1 with chk_analytics_events_fields_by_type)
    switch (eventType) {
      case 'app_open': {
        if (
          destinationKey !== null ||
          routeId !== null ||
          stageId !== null ||
          transportMode !== null
        ) {
          return {
            ok: false,
            message: `app_open at event index ${i} must not include destination_key, route_id, stage_id, or transport_mode.`,
          };
        }
        break;
      }

      case 'destination_search': {
        if (destinationKey === null) {
          return {
            ok: false,
            message: `destination_search at event index ${i} requires destination_key.`,
          };
        }
        if (routeId !== null || stageId !== null || transportMode !== null) {
          return {
            ok: false,
            message: `destination_search at event index ${i} must not include route_id, stage_id, or transport_mode.`,
          };
        }
        break;
      }

      case 'stage_selected': {
        if (stageId === null || routeId === null) {
          return {
            ok: false,
            message: `stage_selected at event index ${i} requires stage_id and route_id.`,
          };
        }
        if (destinationKey !== null || transportMode !== null) {
          return {
            ok: false,
            message: `stage_selected at event index ${i} must not include destination_key or transport_mode.`,
          };
        }
        break;
      }

      case 'directions_requested':
      case 'navigation_started':
      case 'navigation_ended': {
        if (stageId === null || routeId === null || transportMode === null) {
          return {
            ok: false,
            message: `${eventType} at event index ${i} requires stage_id, route_id, and transport_mode.`,
          };
        }
        if (destinationKey !== null) {
          return {
            ok: false,
            message: `${eventType} at event index ${i} must not include destination_key.`,
          };
        }
        break;
      }

      case 'transport_mode_selected': {
        if (transportMode === null) {
          return {
            ok: false,
            message: `transport_mode_selected at event index ${i} requires transport_mode.`,
          };
        }
        if (destinationKey !== null || routeId !== null || stageId !== null) {
          return {
            ok: false,
            message: `transport_mode_selected at event index ${i} must not include destination_key, route_id, or stage_id.`,
          };
        }
        break;
      }
    }

    // Validate catalog membership & route-stage pairing
    if (destinationKey !== null) {
      if (
        destinationKey.length < 2 ||
        destinationKey.length > 64 ||
        !DESTINATION_KEY_REGEX.test(destinationKey) ||
        !APPROVED_DESTINATIONS.has(destinationKey)
      ) {
        return {
          ok: false,
          message: `Unapproved destination_key at event index ${i}.`,
        };
      }
    }

    if (routeId !== null && stageId !== null) {
      if (
        routeId.length < 7 ||
        routeId.length > 64 ||
        !ROUTE_ID_REGEX.test(routeId) ||
        !(routeId in APPROVED_ROUTE_STAGE_MAP)
      ) {
        return {
          ok: false,
          message: `Unapproved route_id at event index ${i}.`,
        };
      }

      if (
        stageId.length < 7 ||
        stageId.length > 64 ||
        !STAGE_ID_REGEX.test(stageId) ||
        !APPROVED_STAGES.has(stageId)
      ) {
        return {
          ok: false,
          message: `Unapproved stage_id at event index ${i}.`,
        };
      }

      if (APPROVED_ROUTE_STAGE_MAP[routeId] !== stageId) {
        return {
          ok: false,
          message: `stage_id is not associated with route_id at event index ${i}.`,
        };
      }
    }

    // Validate metadata object
    const rawMeta = item.metadata;
    if (rawMeta !== undefined && rawMeta !== null && !isPlainObject(rawMeta)) {
      return {
        ok: false,
        message: `metadata at event index ${i} must be a JSON object when provided.`,
      };
    }

    const metaObj: Record<string, unknown> = isPlainObject(rawMeta)
      ? rawMeta
      : {};

    for (const metaKey of Object.keys(metaObj)) {
      if (!ALLOWED_METADATA_KEYS.has(metaKey)) {
        return {
          ok: false,
          message: `Event metadata at index ${i} contains unsupported key(s).`,
        };
      }
    }

    const cleanMeta: SanitizedAnalyticsMetadata = {};

    if (metaObj.origin_id !== undefined && metaObj.origin_id !== null) {
      if (typeof metaObj.origin_id !== 'string') {
        return {
          ok: false,
          message: `metadata.origin_id at event index ${i} must be a string.`,
        };
      }
      const originId = sanitizeToken(metaObj.origin_id, 32);
      if (!originId || !ALLOWED_ORIGIN_IDS.has(originId)) {
        return {
          ok: false,
          message: `Invalid metadata.origin_id at event index ${i}.`,
        };
      }
      cleanMeta.origin_id = originId;
    }

    if (metaObj.source !== undefined && metaObj.source !== null) {
      if (typeof metaObj.source !== 'string') {
        return {
          ok: false,
          message: `metadata.source at event index ${i} must be a string.`,
        };
      }
      const source = sanitizeToken(metaObj.source, 32);
      if (!source || !ALLOWED_SOURCES.has(source)) {
        return {
          ok: false,
          message: `Invalid metadata.source at event index ${i}.`,
        };
      }
      cleanMeta.source = source;
    }

    if (metaObj.reason !== undefined && metaObj.reason !== null) {
      if (eventType !== 'navigation_ended') {
        return {
          ok: false,
          message: `metadata.reason at event index ${i} is only allowed on navigation_ended events.`,
        };
      }
      if (typeof metaObj.reason !== 'string') {
        return {
          ok: false,
          message: `metadata.reason at event index ${i} must be a string.`,
        };
      }
      const reason = sanitizeToken(metaObj.reason, 32);
      if (!reason || !ALLOWED_NAVIGATION_END_REASONS.has(reason)) {
        return {
          ok: false,
          message: `Invalid metadata.reason at event index ${i}.`,
        };
      }
      cleanMeta.reason = reason;
    }

    if (
      metaObj.previous_mode !== undefined &&
      metaObj.previous_mode !== null
    ) {
      if (eventType !== 'transport_mode_selected') {
        return {
          ok: false,
          message: `metadata.previous_mode at event index ${i} is only allowed on transport_mode_selected events.`,
        };
      }
      if (typeof metaObj.previous_mode !== 'string') {
        return {
          ok: false,
          message: `metadata.previous_mode at event index ${i} must be a string.`,
        };
      }
      const previousMode = sanitizeToken(metaObj.previous_mode, 20);
      if (!previousMode || !ALLOWED_TRANSPORT_MODES.has(previousMode)) {
        return {
          ok: false,
          message: `Invalid metadata.previous_mode at event index ${i}.`,
        };
      }
      cleanMeta.previous_mode = previousMode;
    }

    if (metaObj.result_count !== undefined && metaObj.result_count !== null) {
      if (eventType !== 'destination_search') {
        return {
          ok: false,
          message: `metadata.result_count at event index ${i} is only allowed on destination_search events.`,
        };
      }
      if (
        typeof metaObj.result_count !== 'number' ||
        !Number.isInteger(metaObj.result_count) ||
        !UNSIGNED_INT_3_DIGITS.test(String(metaObj.result_count)) ||
        metaObj.result_count < 0 ||
        metaObj.result_count > 100
      ) {
        return {
          ok: false,
          message: `Invalid metadata.result_count at event index ${i} (expected integer 0..100).`,
        };
      }
      cleanMeta.result_count = metaObj.result_count;
    }

    if (metaObj.distance_m !== undefined && metaObj.distance_m !== null) {
      if (
        eventType !== 'directions_requested' &&
        eventType !== 'navigation_started' &&
        eventType !== 'navigation_ended'
      ) {
        return {
          ok: false,
          message: `metadata.distance_m at event index ${i} is only allowed on directions/navigation events.`,
        };
      }
      if (
        typeof metaObj.distance_m !== 'number' ||
        !Number.isInteger(metaObj.distance_m) ||
        !UNSIGNED_INT_6_DIGITS.test(String(metaObj.distance_m)) ||
        metaObj.distance_m < 0 ||
        metaObj.distance_m > 100_000
      ) {
        return {
          ok: false,
          message: `Invalid metadata.distance_m at event index ${i} (expected integer 0..100000).`,
        };
      }
      cleanMeta.distance_m = metaObj.distance_m;
    }

    if (metaObj.duration_s !== undefined && metaObj.duration_s !== null) {
      if (
        eventType !== 'directions_requested' &&
        eventType !== 'navigation_started' &&
        eventType !== 'navigation_ended'
      ) {
        return {
          ok: false,
          message: `metadata.duration_s at event index ${i} is only allowed on directions/navigation events.`,
        };
      }
      if (
        typeof metaObj.duration_s !== 'number' ||
        !Number.isInteger(metaObj.duration_s) ||
        !UNSIGNED_INT_5_DIGITS.test(String(metaObj.duration_s)) ||
        metaObj.duration_s < 0 ||
        metaObj.duration_s > 86_400
      ) {
        return {
          ok: false,
          message: `Invalid metadata.duration_s at event index ${i} (expected integer 0..86400).`,
        };
      }
      cleanMeta.duration_s = metaObj.duration_s;
    }

    if (utf8ByteLength(JSON.stringify(cleanMeta)) > MAX_METADATA_BYTES) {
      return {
        ok: false,
        message: `metadata at event index ${i} exceeds ${MAX_METADATA_BYTES} bytes.`,
      };
    }

    sanitizedEvents.push({
      client_event_id: clientEventId,
      event_type: eventType,
      destination_key: destinationKey,
      route_id: routeId,
      stage_id: stageId,
      transport_mode: transportMode,
      metadata: cleanMeta,
    });
  }

  if (utf8ByteLength(JSON.stringify(sanitizedEvents)) > MAX_RAW_BODY_BYTES) {
    return {
      ok: false,
      message: `Normalized events payload exceeds ${MAX_RAW_BODY_BYTES} bytes.`,
    };
  }

  return {
    ok: true,
    value: {
      p_device_id: deviceId,
      p_session_id: sessionId,
      p_platform: platform as 'android' | 'web',
      p_app_version: appVersion,
      p_events: sanitizedEvents,
    },
  };
}

// -----------------------------------------------------------------------------
// 6. Server-Side RPC Invocations (`check_analytics_rate_limit` & `ingest_analytics_batch`)
// -----------------------------------------------------------------------------
const ALLOWED_RATE_LIMIT_SCOPES = new Set<string>(['global', 'ip', 'device']);

/**
 * Production database-backed rate limiter that invokes
 * `public.check_analytics_rate_limit` via PostgREST RPC using `service_role`.
 *
 * Enforces fixed 60-second UTC window limits atomically in PostgreSQL:
 * - `global`: 300 requests / 60s
 * - `ip`: 30 requests / 60s (uses shared `'unknown-ip'` bucket when `clientIp` is `null`)
 * - `device`: 10 requests / 60s
 *
 * Throws a sanitized error if the RPC fails, times out, or returns an unexpected
 * payload so the caller fails closed with HTTP 500.
 */
export function createDatabaseRateLimiter(
  supabaseUrl: string,
  serviceRoleKey: string,
  fetchImpl: typeof fetch = fetch
): AnalyticsRateLimiter {
  const cleanBaseUrl = supabaseUrl.trim().replace(/\/+$/, '');
  const rpcEndpoint = `${cleanBaseUrl}/rest/v1/rpc/check_analytics_rate_limit`;

  return {
    isDevelopmentNoop: false,
    async checkLimit(context: RateLimitContext): Promise<RateLimitDecision> {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), RPC_TIMEOUT_MS);

      try {
        const response = await fetchImpl(rpcEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
          body: JSON.stringify({
            p_device_id: context.deviceId,
            p_client_ip: context.clientIp,
            p_event_count: context.eventCount,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Rate-limit RPC returned non-OK status.');
        }

        const rawData: unknown = await response.json();
        if (!isPlainObject(rawData)) {
          throw new Error('Malformed rate-limit RPC response.');
        }

        const allowed = rawData.allowed;
        const retryAfter = rawData.retry_after_seconds;
        const scope = rawData.scope;

        if (typeof allowed !== 'boolean') {
          throw new Error('Invalid allowed field in rate-limit RPC response.');
        }

        if (
          typeof retryAfter !== 'number' ||
          !Number.isSafeInteger(retryAfter)
        ) {
          throw new Error(
            'Invalid retry_after_seconds field in rate-limit RPC response.'
          );
        }

        if (allowed) {
          if (retryAfter < 0 || retryAfter > 60 || scope !== null) {
            throw new Error(
              'Inconsistent allowed rate-limit RPC response fields.'
            );
          }
          return {
            allowed: true,
            retryAfterSeconds: retryAfter,
          };
        }

        if (
          retryAfter < 1 ||
          retryAfter > 60 ||
          typeof scope !== 'string' ||
          !ALLOWED_RATE_LIMIT_SCOPES.has(scope)
        ) {
          throw new Error(
            'Inconsistent denied rate-limit RPC response fields.'
          );
        }

        return {
          allowed: false,
          retryAfterSeconds: retryAfter,
          scope: scope as 'global' | 'ip' | 'device',
        };
      } finally {
        clearTimeout(timeoutId);
      }
    },
  };
}

type RpcCallResult =
  | { ok: true; insertedCount: number }
  | { ok: false; status: 400 | 500; message: string };

async function callIngestAnalyticsBatchRpc(
  supabaseUrl: string,
  serviceRoleKey: string,
  payload: ValidatedBatchPayload,
  fetchImpl: typeof fetch
): Promise<RpcCallResult> {
  const cleanBaseUrl = supabaseUrl.trim().replace(/\/+$/, '');
  const rpcEndpoint = `${cleanBaseUrl}/rest/v1/rpc/ingest_analytics_batch`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), RPC_TIMEOUT_MS);

  try {
    const response = await fetchImpl(rpcEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      // Inspect SQLSTATE code if JSON error body is returned, but NEVER expose
      // raw database error messages, details, hints, or credentials to clients.
      let sqlStateCode: string | null = null;
      try {
        const errJson: unknown = await response.json();
        if (isPlainObject(errJson) && typeof errJson.code === 'string') {
          sqlStateCode = errJson.code;
        }
      } catch {
        // Ignore non-JSON upstream error bodies
      }

      if (sqlStateCode === '22023') {
        return {
          ok: false,
          status: 400,
          message: 'Invalid analytics batch payload.',
        };
      }

      return {
        ok: false,
        status: 500,
        message: 'Analytics ingestion service unavailable.',
      };
    }

    let resultData: unknown;
    try {
      resultData = await response.json();
    } catch {
      return {
        ok: false,
        status: 500,
        message: 'Analytics ingestion service unavailable.',
      };
    }

    if (
      typeof resultData !== 'number' ||
      !Number.isSafeInteger(resultData) ||
      resultData < 0 ||
      resultData > payload.p_events.length
    ) {
      return {
        ok: false,
        status: 500,
        message: 'Analytics ingestion service unavailable.',
      };
    }

    return {
      ok: true,
      insertedCount: resultData,
    };
  } catch {
    return {
      ok: false,
      status: 500,
      message: 'Analytics ingestion service unavailable.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

// -----------------------------------------------------------------------------
// 7. Main HTTP Request Handler
// -----------------------------------------------------------------------------
export interface HandlerDependencies {
  getEnv?: EnvGetter;
  fetchImpl?: typeof fetch;
  rateLimiter?: AnalyticsRateLimiter;
}

export async function handleAnalyticsIngestRequest(
  req: Request,
  deps: HandlerDependencies = {}
): Promise<Response> {
  const getEnv = deps.getEnv ?? defaultGetEnv;
  const fetchImpl = deps.fetchImpl ?? fetch;

  const cors = evaluateCors(req, getEnv);

  // 1. Handle OPTIONS preflight requests
  if (req.method === 'OPTIONS') {
    if (!cors.originAllowed) {
      return jsonResponse(
        400,
        { ok: false, error: 'Request origin is not permitted.' },
        cors.headers
      );
    }
    return jsonResponse(200, { ok: true }, cors.headers);
  }

  // 2. Reject unsupported HTTP methods
  if (req.method !== 'POST') {
    return jsonResponse(
      405,
      { ok: false, error: 'Method not allowed. Only POST and OPTIONS are supported.' },
      {
        ...cors.headers,
        Allow: 'POST, OPTIONS',
      }
    );
  }

  // 3. Reject disallowed browser origins on POST
  if (!cors.originAllowed) {
    return jsonResponse(
      400,
      { ok: false, error: 'Request origin is not permitted.' },
      cors.headers
    );
  }

  // 4. Require Content-Type: application/json
  const contentType = req.headers.get('content-type') ?? '';
  if (!JSON_CONTENT_TYPE_REGEX.test(contentType.trim())) {
    return jsonResponse(
      415,
      {
        ok: false,
        error: 'Unsupported content type. Expected application/json.',
      },
      cors.headers
    );
  }

  // 5. Enforce 16 KB raw body size limit before parsing JSON
  const rawBodyResult = await readBoundedRequestBody(req, MAX_RAW_BODY_BYTES);
  if (!rawBodyResult.ok) {
    return jsonResponse(
      rawBodyResult.status,
      { ok: false, error: rawBodyResult.message },
      cors.headers
    );
  }

  // 6. Parse JSON safely
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBodyResult.text);
  } catch {
    return jsonResponse(
      400,
      { ok: false, error: 'Malformed JSON request body.' },
      cors.headers
    );
  }

  // 7. Strictly validate complete request before calling rate limiter or database
  const validation = validateAnalyticsBatchPayload(parsedJson);
  if (!validation.ok) {
    return jsonResponse(
      400,
      { ok: false, error: validation.message },
      cors.headers
    );
  }

  const validatedPayload = validation.value;

  // 8. Read server-only Supabase credentials from environment before rate-limit
  //    and ingestion RPC calls. Fail closed with 500 if missing.
  const supabaseUrl = getEnv('SUPABASE_URL');
  const serviceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (
    !supabaseUrl ||
    supabaseUrl.trim().length === 0 ||
    !serviceRoleKey ||
    serviceRoleKey.trim().length === 0
  ) {
    return jsonResponse(
      500,
      { ok: false, error: 'Analytics ingestion service unavailable.' },
      cors.headers
    );
  }

  // 9. Enforce shared, durable database-backed rate limiter by default.
  //    Reject any injected development no-op limiter (`isDevelopmentNoop === true`)
  //    unconditionally and fail closed with HTTP 500.
  const rateLimiter =
    deps.rateLimiter ??
    createDatabaseRateLimiter(supabaseUrl, serviceRoleKey, fetchImpl);

  if (rateLimiter.isDevelopmentNoop === true) {
    return jsonResponse(
      500,
      { ok: false, error: 'Analytics ingestion service unavailable.' },
      cors.headers
    );
  }

  const clientIp = extractClientIp(req, getEnv);
  try {
    const rateDecision = await rateLimiter.checkLimit({
      clientIp,
      deviceId: validatedPayload.p_device_id,
      eventCount: validatedPayload.p_events.length,
    });

    if (!rateDecision.allowed) {
      const rateHeaders: Record<string, string> = { ...cors.headers };
      if (
        typeof rateDecision.retryAfterSeconds === 'number' &&
        Number.isFinite(rateDecision.retryAfterSeconds) &&
        rateDecision.retryAfterSeconds > 0
      ) {
        rateHeaders['Retry-After'] = String(
          Math.ceil(rateDecision.retryAfterSeconds)
        );
      }
      return jsonResponse(
        429,
        { ok: false, error: 'Too many requests. Please retry later.' },
        rateHeaders
      );
    }
  } catch {
    return jsonResponse(
      500,
      { ok: false, error: 'Analytics ingestion service unavailable.' },
      cors.headers
    );
  }

  // 10. Invoke `public.ingest_analytics_batch` using service_role (never reached
  //     if the rate-limit check failed or rejected the request)
  const rpcResult = await callIngestAnalyticsBatchRpc(
    supabaseUrl,
    serviceRoleKey,
    validatedPayload,
    fetchImpl
  );

  if (!rpcResult.ok) {
    return jsonResponse(
      rpcResult.status,
      { ok: false, error: rpcResult.message },
      cors.headers
    );
  }

  return jsonResponse(
    200,
    {
      ok: true,
      inserted_count: rpcResult.insertedCount,
    },
    cors.headers
  );
}

// Register the Edge Function handler when running in the Supabase Deno runtime
if (typeof Deno !== 'undefined' && typeof Deno?.serve === 'function') {
  Deno.serve((req: Request) => handleAnalyticsIngestRequest(req));
}

