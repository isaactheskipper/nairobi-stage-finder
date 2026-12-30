import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Bus,
  ExternalLink,
  Loader2,
  Minus,
  Navigation,
  Plus,
  Shield,
  TrendingUp,
} from './icons';
import {
  buildGoogleMapsWalkingUrl,
  cleanDemoLabel,
  cleanStageName,
  Coordinates,
  fetchMultiModeRoute,
  formatClockLabel,
  formatDurationMinutes,
  getJourneyEstimates,
  getOpenFreeMapStyleUrl,
  getVehicleShortLabel,
  getVerifiedFareLabel,
  isValidCoordinates,
  SearchMatchResult,
} from '@stage/shared';
import {
  mountStageMapLibre,
  StageMapController,
  StageMapApplyMessage,
} from '../utils/webMapLibre';
import { JourneyMapSheet } from './journey/JourneyMapSheet';
import { JourneyTimeline } from './journey/JourneyTimeline';
import { ServiceAlertCard } from './journey/ServiceAlertCard';
import { TransportModeIndicator } from './journey/TransportModeIndicator';

interface MobileJourneyTrackingProps {
  match: SearchMatchResult;
  isDarkTheme: boolean;
  isGpsActive: boolean;
  userCoords: Coordinates | null;
  saved: boolean;
  onToggleSave: () => void;
  onBack: () => void;
  onStartWalkingNav: () => void;
}

function formatWalkDistance(meters: number): string {
  return meters >= 1000
    ? `${(meters / 1000).toFixed(1)} km`
    : `${Math.round(meters)} m`;
}

/** Vector schematic shown beneath / in place of the MapLibre canvas. */
const JourneyMapSchematic: React.FC<{ startLabel: string; stageLabel: string }> = ({
  startLabel,
  stageLabel,
}) => (
  <svg
    className="sm-journey__schematic"
    viewBox="0 0 400 300"
    preserveAspectRatio="xMidYMid slice"
    role="img"
    aria-label={`Schematic walking route from ${startLabel} to ${stageLabel}`}
  >
    <rect width="400" height="300" fill="var(--stage-map-canvas)" />
    {[38, 86, 132, 182, 232, 278].map((y) => (
      <path
        key={`h-${y}`}
        d={`M-10 ${y} C 90 ${y - 12}, 220 ${y + 14}, 410 ${y - 4}`}
        stroke="var(--stage-map-grid)"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
      />
    ))}
    {[56, 124, 196, 262, 332].map((x) => (
      <path
        key={`v-${x}`}
        d={`M${x} -10 C ${x + 14} 80, ${x - 12} 200, ${x + 6} 310`}
        stroke="var(--stage-map-grid)"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
      />
    ))}
    <path
      d="M-10 205 C 80 190, 130 160, 190 150 C 250 140, 300 98, 410 86"
      stroke="var(--stage-map-corridor)"
      strokeWidth="18"
      fill="none"
      opacity="0.65"
      strokeLinecap="round"
    />
    <path
      d="M98 224 C 128 186, 154 174, 196 148 C 232 126, 262 112, 296 86"
      stroke="#16E065"
      strokeWidth="5"
      fill="none"
      strokeLinecap="round"
      strokeDasharray="1 0"
    />
    <circle cx="98" cy="224" r="13" fill="rgba(0, 184, 76, 0.18)" />
    <circle cx="98" cy="224" r="7" fill="#0E7544" stroke="#FFFFFF" strokeWidth="3" />
    <circle cx="296" cy="86" r="14" fill="rgba(14, 117, 68, 0.16)" />
    <circle cx="296" cy="86" r="8" fill="#00B84C" stroke="#FFFFFF" strokeWidth="3" />
  </svg>
);

export const MobileJourneyTracking: React.FC<MobileJourneyTrackingProps> = ({
  match,
  isDarkTheme,
  isGpsActive,
  userCoords,
  saved,
  onToggleSave,
  onBack,
  onStartWalkingNav,
}) => {
  const { route, stage, origin, walking } = match;
  const now = useMemo(() => new Date(), [route.id]);
  const estimates = useMemo(
    () => getJourneyEstimates(match, now),
    [match, now]
  );

  const stageShort = cleanStageName(stage.name);
  const vehicleLabel = getVehicleShortLabel(route.vehicleType);
  const fareLabel = getVerifiedFareLabel(route);
  const walkDist = formatWalkDistance(walking.totalDistanceMeters);
  const operators = route.saccoExamples.slice(0, 2).join(' · ');
  const stops = route.popularStops;
  const alightStop = cleanStageName(
    stops.length > 0 ? stops[stops.length - 1] : route.destinationName
  );
  const travelLabel =
    estimates.travelMinutes !== null
      ? formatDurationMinutes(estimates.travelMinutes)
      : 'Estimate unavailable';

  const startCoords: Coordinates = useMemo(
    () =>
      userCoords && isValidCoordinates(userCoords)
        ? userCoords
        : origin.coordinates,
    [userCoords, origin.coordinates]
  );
  const usingGps = isGpsActive && Boolean(userCoords);
  const startLabel = usingGps ? 'Your location' : origin.shortName;
  const startFullLabel = usingGps ? 'Your current location' : origin.name;

  const [stopsOpen, setStopsOpen] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [routeLine, setRouteLine] = useState<Coordinates[]>(() => [
    startCoords,
    stage.coordinates,
  ]);
  const [routingState, setRoutingState] = useState<'loading' | 'ready' | 'fallback'>(
    'loading'
  );

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapCtrlRef = useRef<StageMapController | null>(null);
  const lineRef = useRef(routeLine);
  lineRef.current = routeLine;

  const startLat = startCoords.lat;
  const startLng = startCoords.lng;

  // OSRM walking path to the boarding stage (same provider used by walking-nav).
  useEffect(() => {
    let cancelled = false;
    setRoutingState('loading');
    setRouteLine([startCoords, stage.coordinates]);
    fetchMultiModeRoute(startCoords, stage.coordinates, stage.name, 'walking')
      .then((res) => {
        if (cancelled) return;
        const option = res.quickestRoute ?? res.routes[0] ?? null;
        if (option && option.polyline.length >= 2) {
          setRouteLine(option.polyline);
          setRoutingState('ready');
        } else {
          setRoutingState('fallback');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setRoutingState('fallback');
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startLat, startLng, stage.id]);

  // Mount MapLibre once per stage / theme; route updates are applied imperatively.
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;
    setMapReady(false);
    setMapFailed(false);

    const ctrl = mountStageMapLibre({
      container: el,
      styleUrl: getOpenFreeMapStyleUrl(isDarkTheme ? 'dark' : 'liberty'),
      isDark: isDarkTheme,
      originCoords: startCoords,
      originLabel: startLabel,
      selectedStage: stage,
      allStages: [stage],
      routeNumber: route.routeNumber,
      initialPolyline: lineRef.current,
      initialMinutes: walking.estimatedMinutes,
      initialDistanceLabel: walkDist,
      initialBottomPad: 36,
      onMapReady: () => setMapReady(true),
      onMapError: () => setMapFailed(true),
    });
    mapCtrlRef.current = ctrl;

    return () => {
      ctrl.destroy();
      if (mapCtrlRef.current === ctrl) {
        mapCtrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDarkTheme, stage.id, startLat, startLng]);

  // Push updated OSRM line into the existing map instance.
  useEffect(() => {
    const msg: StageMapApplyMessage = {
      type: 'route',
      line: routeLine.map((c): [number, number] => [c.lng, c.lat]),
      minutes: walking.estimatedMinutes,
      dist: walkDist,
      modeShort: 'WALK',
      bottomPad: 36,
      fit: true,
    };
    mapCtrlRef.current?.apply(msg);
  }, [routeLine, walking.estimatedMinutes, walkDist]);

  const handleZoom = useCallback((dir: 'in' | 'out') => {
    const ctrl = mapCtrlRef.current;
    if (!ctrl) return;
    if (dir === 'in') ctrl.zoomIn();
    else ctrl.zoomOut();
  }, []);

  const nowLabel = useMemo(() => formatClockLabel(now).full, [now]);

  return (
    <JourneyMapSheet
      map={
        <>
        <JourneyMapSchematic startLabel={startLabel} stageLabel={stageShort} />
        <div
          ref={mapContainerRef}
          className={`sm-journey__map-canvas ${
            mapFailed ? 'sm-journey__map-canvas--failed' : ''
          }`}
          role="application"
          aria-label={`Map showing walking route from ${startLabel} to ${stageShort}`}
        />

        <button
          type="button"
          className="sm-map-circle sm-journey__back"
          onClick={onBack}
          aria-label="Back to suggested routes"
        >
          <ArrowLeft size={21} />
        </button>

        <div className="sm-journey__map-pill" aria-hidden="true">
          <Bus size={14} />
          <span>{route.routeNumber}</span>
          <small>to {route.destinationArea}</small>
        </div>

        <div className="sm-journey__map-zoom">
          <button
            type="button"
            onClick={() => handleZoom('in')}
            aria-label="Zoom map in"
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            onClick={() => handleZoom('out')}
            aria-label="Zoom map out"
          >
            <Minus size={16} />
          </button>
        </div>

        {(!mapReady || mapFailed) && (
          <div className="sm-journey__map-status" aria-live="polite">
            {mapFailed ? (
              <>
                <Shield size={13} />
                Offline schematic · walking route to board stage
              </>
            ) : routingState === 'ready' ? (
              <>
                <Loader2 size={13} className="sm-spin" />
                Loading map · walking route ready
              </>
            ) : (
              <>
                <Loader2 size={13} className="sm-spin" />
                Loading map · calculating walking route
              </>
            )}
          </div>
        )}
        </>
      }
      actionBar={
        <>
        <button
          type="button"
          className={`sm-journey__save ${saved ? 'sm-journey__save--saved' : ''}`}
          onClick={onToggleSave}
          aria-label={saved ? 'Remove journey from saved' : 'Save journey'}
          aria-pressed={saved}
        >
          <Bookmark size={20} fill={saved ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          className="sm-btn-primary"
          onClick={onStartWalkingNav}
        >
          <Navigation size={17} />
          Start walking navigation
        </button>
        </>
      }
    >

        <div className="sm-journey__summary">
          <div className="sm-journey__eta">
            <span className="sm-arriving">
              <TrendingUp size={13} strokeWidth={2.6} />
              {estimates.hasTravelEstimate ? 'Est. arrival' : 'Estimated walk'}
            </span>
            <div className="sm-route-card__time sm-route-card__time--lg">
              {estimates.arrivalLabel.time}
              <span>{estimates.arrivalLabel.period}</span>
            </div>
          </div>
          <div className="sm-journey__summary-info">
            <TransportModeIndicator
              walkLabel={walkDist}
              routeNumber={route.routeNumber}
              vehicleLabel={vehicleLabel}
              variant="summary"
            />
            <div className="sm-route-card__from">
              Departs from <strong>{stageShort}</strong>
            </div>
          </div>
        </div>

        <div className="sm-journey__summary-meta">
          <span className="sm-meta">
            Travel <strong>{travelLabel}</strong>
          </span>
          <span className="sm-meta">
            Walk <strong>{estimates.walkMinutes} min</strong>
          </span>
          <span className="sm-meta">
            Transfers <strong>Direct · 0</strong>
          </span>
          {fareLabel ? (
            <span className="sm-meta">
              Fare <strong>{fareLabel}</strong>
            </span>
          ) : (
            <span className="sm-meta sm-meta--muted">Fare not verified</span>
          )}
        </div>

        <ServiceAlertCard tone="info" icon={<Shield size={15} />}>
          Estimated from your walking time and demo route travel ranges — not
          live vehicle tracking. Confirm with the stage marshal before boarding.
        </ServiceAlertCard>

        <JourneyTimeline
          nowLabel={nowLabel}
          startLabel={startFullLabel}
          walkDistanceLabel={walkDist}
          walkMinutes={estimates.walkMinutes}
          walkingSteps={walking.steps}
          departureFullLabel={estimates.departureLabel.full}
          stageName={stageShort}
          stageStreetAddress={stage.streetAddress}
          operators={operators}
          routeNumber={route.routeNumber}
          vehicleLabel={vehicleLabel}
          travelLabel={travelLabel}
          stops={stops}
          stopsOpen={stopsOpen}
          onToggleStops={() => setStopsOpen((v) => !v)}
          arrivalFullLabel={estimates.arrivalLabel.full}
          alightStop={alightStop}
          destinationName={route.destinationName}
          destinationArea={route.destinationArea}
          cleanStopName={cleanStageName}
        />

        {/* Stage & route details */}
        <div className="sm-journey__detail-grid">
          <div className="sm-journey__detail-card">
            <span className="sm-detail-label">Boarding bay</span>
            <p>{stage.bayDescription}</p>
            <small>{stage.nearestLandmark}</small>
          </div>
          <div className="sm-journey__detail-card">
            <span className="sm-detail-label">Route notes</span>
            <p>{route.boardingTip}</p>
            <small>{cleanDemoLabel(route.frequencySummary)}</small>
          </div>
          <a
            className="sm-btn-outline"
            href={buildGoogleMapsWalkingUrl(
              startCoords,
              stage.coordinates,
              stage.name
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={15} />
            Open walking route in Google Maps
          </a>
        </div>
    </JourneyMapSheet>
  );
};
