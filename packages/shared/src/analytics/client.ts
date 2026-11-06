export type AnalyticsPlatform = 'android' | 'web';
export type AnalyticsTransportMode = 'walking' | 'driving' | 'motorcycle';

export interface AnalyticsStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export interface AnalyticsEvent {
  event_type:
    | 'app_open'
    | 'destination_search'
    | 'stage_selected'
    | 'directions_requested'
    | 'navigation_started'
    | 'navigation_ended'
    | 'transport_mode_selected';
  destination_key?: string;
  route_id?: string;
  stage_id?: string;
  transport_mode?: AnalyticsTransportMode;
  metadata?: {
    origin_id?: string;
    source?: 'submit' | 'debounced' | 'popular_chip' | 'nearby_card' | 'route_list' | 'saved_list' | 'place_match';
    reason?: 'user_stopped' | 'arrived';
    previous_mode?: AnalyticsTransportMode;
    result_count?: number;
    distance_m?: number;
    duration_s?: number;
  };
}

const DEVICE_KEY = 'stage.analytics.device.v1';
const MAX_BATCH = 25;
const MAX_QUEUE = 100;
const MAX_REQUESTS_PER_MINUTE = 10;

const ROUTE_STAGES: Record<string, string> = {
  'route-105-kikuyu': 'stage-odeon',
  'route-23-westlands': 'stage-khoja',
  'route-111-ngong-karen': 'stage-kencom',
  'route-125-rongai': 'stage-railways',
  'route-45-roysambu': 'stage-archives',
  'route-34-jkia': 'stage-ambassadeur',
  'route-33-embakasi': 'stage-ambassadeur',
  'route-46-kilimani': 'stage-kencom',
};

const DESTINATIONS = new Set([
  'kikuyu', 'westlands', 'karen', 'ngong', 'rongai', 'roysambu',
  'juja', 'jkia', 'embakasi', 'kilimani', 'abc-place', 'kangemi',
  'uthiru', 'kinoo', 'museum-hill', 'chiromo', 'sarit-centre', 'knh',
  'prestige', 'adams-arcade', 'junction-mall', 'lenana', 'nyayo-stadium',
  't-mall', 'carnivore-langata', 'bomas', 'maasai-lodge', 'kiserian',
  'ngara', 'pangani', 'muthaiga', 'survey-of-kenya', 'garden-city',
  'kasarani', 'githurai', 'ruiru', 'capital-centre', 'nextgen-mall',
  'imara-daima', 'cabanas', 'mombasa-road', 'city-stadium', 'makadara',
  'donholm', 'taj-mall', 'pipeline', 'fedha', 'upper-hill', 'valley-road',
  'hurlingham', 'yaya-centre', 'valley-arcade', 'kawangware',
]);

const DESTINATION_ALIASES: Record<string, string> = {
  'ongata rongai': 'rongai',
  'sarit centre': 'sarit-centre',
  'sarit center': 'sarit-centre',
  'abc place': 'abc-place',
  'museum hill': 'museum-hill',
  'adams arcade': 'adams-arcade',
  'junction mall': 'junction-mall',
  'nyayo stadium': 'nyayo-stadium',
  't mall': 't-mall',
  'carnivore langata': 'carnivore-langata',
  'maasai lodge': 'maasai-lodge',
  'survey of kenya': 'survey-of-kenya',
  'garden city': 'garden-city',
  'capital centre': 'capital-centre',
  'nextgen mall': 'nextgen-mall',
  'imara daima': 'imara-daima',
  'mombasa road': 'mombasa-road',
  'city stadium': 'city-stadium',
  'taj mall': 'taj-mall',
  'upper hill': 'upper-hill',
  'valley road': 'valley-road',
  'yaya centre': 'yaya-centre',
  'valley arcade': 'valley-arcade',
};

export function canonicalDestinationKey(value: string): string | null {
  const normalized = value.trim().toLowerCase().replace(/\s+/g, ' ');
  const key = DESTINATION_ALIASES[normalized] ?? normalized.replace(/\s+/g, '-');
  return DESTINATIONS.has(key) ? key : null;
}

function isValidUuid(uuid: string): boolean {
  const re = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return re.test(uuid);
}

function isValidEvent(event: AnalyticsEvent): boolean {
  const { event_type, destination_key, route_id, stage_id, transport_mode, metadata } = event;
  const modeValid = (mode?: string) =>
    mode === 'walking' || mode === 'driving' || mode === 'motorcycle';

  if (metadata?.origin_id && ![
    'origin-archives', 'origin-kencom', 'origin-gpo', 'origin-railways', 'origin-gps',
  ].includes(metadata.origin_id)) return false;

  if (metadata?.result_count !== undefined &&
      (!Number.isInteger(metadata.result_count) || metadata.result_count < 0 || metadata.result_count > 100)) return false;

  if (metadata?.distance_m !== undefined &&
      (!Number.isInteger(metadata.distance_m) || metadata.distance_m < 0 || metadata.distance_m > 100000)) return false;

  if (metadata?.duration_s !== undefined &&
      (!Number.isInteger(metadata.duration_s) || metadata.duration_s < 0 || metadata.duration_s > 86400)) return false;

  switch (event_type) {
    case 'app_open':
      return !destination_key && !route_id && !stage_id && !transport_mode && !metadata;
    case 'destination_search':
      return !!destination_key && DESTINATIONS.has(destination_key) &&
        !route_id && !stage_id && !transport_mode &&
        (!metadata?.source || ['submit', 'debounced', 'popular_chip', 'nearby_card', 'route_list', 'saved_list', 'place_match'].includes(metadata.source)) &&
        metadata?.reason === undefined && metadata?.previous_mode === undefined &&
        metadata?.distance_m === undefined && metadata?.duration_s === undefined;
    case 'stage_selected':
      return !!route_id && ROUTE_STAGES[route_id] === stage_id &&
        !destination_key && !transport_mode &&
        !metadata?.reason && !metadata?.previous_mode &&
        metadata?.result_count === undefined &&
        metadata?.distance_m === undefined && metadata?.duration_s === undefined;
    case 'directions_requested':
    case 'navigation_started':
    case 'navigation_ended':
      return !!route_id && ROUTE_STAGES[route_id] === stage_id &&
        !destination_key && modeValid(transport_mode) &&
        (!metadata?.reason || (event_type === 'navigation_ended' &&
          ['user_stopped', 'arrived'].includes(metadata.reason))) &&
        metadata?.source === undefined && metadata?.result_count === undefined &&
        metadata?.previous_mode === undefined;
    case 'transport_mode_selected':
      return modeValid(transport_mode) && !destination_key && !route_id && !stage_id &&
        (!metadata?.previous_mode || modeValid(metadata.previous_mode)) &&
        metadata?.reason === undefined && metadata?.source === undefined &&
        metadata?.result_count === undefined && metadata?.distance_m === undefined &&
        metadata?.duration_s === undefined && metadata?.origin_id === undefined;
    default:
      return false;
  }
}

export type UuidGenerator = () => string;

export function createStageAnalytics(options: {
  endpoint?: string;
  platform: AnalyticsPlatform;
  appVersion: string;
  storage: AnalyticsStorage;
  uuidGenerator: UuidGenerator;
}) {
  const { endpoint, platform, appVersion, storage, uuidGenerator } = options;

  // Returns a validated UUID, or null if secure generation fails. Never falls back to a weak source.
  const safeUuid = (): string | null => {
    try {
      const id = uuidGenerator();
      return typeof id === 'string' && isValidUuid(id) ? id.toLowerCase() : null;
    } catch {
      return null;
    }
  };

  let sessionId: string | null = safeUuid();
  const queue: Array<{ client_event_id: string } & AnalyticsEvent> = [];
  const requestTimes: number[] = [];
  let deviceIdPromise: Promise<string | null> | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let flushing: Promise<void> | null = null;
  let appOpenTracked = false;

  const getDeviceId = (): Promise<string | null> => {
    if (!deviceIdPromise) {
      deviceIdPromise = (async () => {
        let saved: string | null = null;
        try {
          saved = await storage.getItem(DEVICE_KEY);
        } catch {
          saved = null;
        }
        if (saved && isValidUuid(saved)) return saved.toLowerCase();
        const id = safeUuid();
        if (!id) return null;
        try {
          await storage.setItem(DEVICE_KEY, id);
        } catch {
          // Persistence failed; use the ID for this session only.
        }
        return id;
      })().then((id) => {
        if (!id) deviceIdPromise = null; // allow retry later
        return id;
      });
    }
    return deviceIdPromise;
  };

  const schedule = (delay = 1500) => {
    if (!endpoint || timer || queue.length === 0) return;
    timer = setTimeout(() => {
      timer = null;
      void flush();
    }, delay);
  };

  const flush = async (): Promise<void> => {
    if (!endpoint || queue.length === 0) return;
    if (flushing) return flushing;

    const now = Date.now();
    while (requestTimes.length && now - requestTimes[0] >= 60000) requestTimes.shift();

    if (requestTimes.length >= MAX_REQUESTS_PER_MINUTE) {
      schedule(Math.max(1000, 60000 - (now - requestTimes[0])));
      return;
    }

    const batch = queue.splice(0, MAX_BATCH);
    requestTimes.push(now);

    flushing = (async () => {
      try {
        const deviceId = await getDeviceId();
        if (!sessionId) sessionId = safeUuid();
        // Without valid identifiers the batch is dropped rather than sent malformed.
        if (!deviceId || !sessionId) return;
        await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            device_id: deviceId,
            session_id: sessionId,
            platform,
            app_version: appVersion,
            events: batch,
          }),
        });
      } catch {
        // Analytics is deliberately fail-open.
      } finally {
        flushing = null;
        if (queue.length) schedule();
      }
    })();

    return flushing;
  };

  return {
    track(event: AnalyticsEvent): void {
      try {
        if (!endpoint || !isValidEvent(event)) return;
        const clientEventId = safeUuid();
        if (!clientEventId) return;
        if (event.event_type === 'app_open') {
          if (appOpenTracked) return;
          appOpenTracked = true;
        }
        if (queue.length >= MAX_QUEUE) queue.shift();
        queue.push({ client_event_id: clientEventId, ...event });
        schedule();
      } catch {
        // Never let analytics affect the app.
      }
    },
    flush,
  };
}
