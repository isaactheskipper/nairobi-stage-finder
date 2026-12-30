import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bookmark,
  Check,
  ChevronRight,
  Crosshair,
  Flag,
  Globe,
  Home,
  Layers,
  Loader2,
  MapPin,
  Monitor,
  Moon,
  Search,
  Shield,
  Sun,
  Trash2,
  User,
  WifiOff,
} from './icons';
import {
  AnalyticsTransportMode,
  BoardingStage,
  canonicalDestinationKey,
  Coordinates,
  getOriginById,
  matchPlaceToStageDatabase,
  NAIROBI_CBD_ORIGINS,
  NAIROBI_DEMO_STAGES,
  NominatimPlaceResult,
  NominatimSearchOutcome,
  QUICK_DESTINATION_SUGGESTIONS,
  searchNominatimPlacesKenya,
  SearchMatchResult,
  StageViewMode,
  ThemePreference,
  TransportMode,
  VehicleType,
} from '@stage/shared';
import { SmartHomeView } from './SmartHomeView';
import { SmartPlanView } from './SmartPlanView';
import { SmartRouteCard } from './SmartRouteCard';
import { MobileJourneyTracking } from './MobileJourneyTracking';
import { MobileWebMapScreen } from './MobileWebMapScreen';
import { StageInformationCard } from './journey/StageInformationCard';
import { FloatingBottomNavigation } from './journey/FloatingBottomNavigation';
import { LocationIndicator } from './journey/LocationIndicator';
import { ServiceAlertCard } from './journey/ServiceAlertCard';
import type { IconComponent } from './icons';
import { WebLocationPermissionState } from '../hooks/useWebUserLocation';
import { webAnalytics } from '../analytics/client';

function toAnalyticsTransportMode(mode: TransportMode): AnalyticsTransportMode {
  return mode === 'car' ? 'driving' : mode;
}

/** Ordered main bottom-navigation tabs: Home -> Search -> Stages -> Saved -> Profile */
export const MAIN_MOBILE_TABS: readonly StageViewMode[] = [
  'overview',
  'search',
  'nearby',
  'saved',
  'profile',
] as const;

type SearchFilter = 'All' | 'Routes' | 'Stages' | 'Destinations';
const SEARCH_FILTERS: SearchFilter[] = ['All', 'Routes', 'Stages', 'Destinations'];

type RoutesTabFilter = 'ALL' | 'CITY_BUS' | 'MATATU_14' | 'STAGES';

const SAVED_STAGES_KEY = 'stage.mobile.savedStages.v1';
const RECENT_SEARCHES_KEY = 'stage.mobile.recentSearches.v1';

function loadInitialSavedStages(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_STAGES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((id): id is string => typeof id === 'string');
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function loadInitialRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .slice(0, 6);
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function isSwipeIgnoredTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable="true"], .m-popular-scroll, .m-filter-pills, .m-map-container, .spatial-card, .leaflet-container, iframe, .m-modal-backdrop, [data-no-tab-swipe="true"]'
    )
  );
}

/** Lightweight SVG map preview for Home and Stages (same bounds as the Android MapPreview). */
const MobileMapPreviewWeb: React.FC<{
  origin: Coordinates;
  selectedStageId?: string | null;
  label: string;
  ctaLabel?: string;
  onOpen: () => void;
}> = ({ origin, selectedStageId, label, ctaLabel = 'Nearby stages', onOpen }) => {
  const width = 340;
  const height = 168;
  const bounds = {
    minLat: -1.2922,
    maxLat: -1.2802,
    minLng: 36.8178,
    maxLng: 36.8298,
  };
  const project = (c: Coordinates) => {
    const xr = (c.lng - bounds.minLng) / (bounds.maxLng - bounds.minLng);
    const yr = 1 - (c.lat - bounds.minLat) / (bounds.maxLat - bounds.minLat);
    return {
      x: Math.max(18, Math.min(width - 18, xr * (width - 36) + 18)),
      y: Math.max(18, Math.min(height - 18, yr * (height - 36) + 18)),
    };
  };
  const originPoint = project(origin);
  const stages = NAIROBI_DEMO_STAGES.slice(0, 6).map((stage) => ({
    stage,
    point: project(stage.coordinates),
  }));
  const selected =
    stages.find((s) => s.stage.id === selectedStageId) ?? stages[0];

  return (
    <div className="m-map-preview">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label={`Map preview of Nairobi CBD boarding stages, ${label}`}
      >
        <rect x="0" y="0" width={width} height={height} fill="var(--stage-map-canvas)" />
        {[0.2, 0.4, 0.6, 0.8].map((f) => (
          <line
            key={`h-${f}`}
            x1="0"
            y1={height * f}
            x2={width}
            y2={height * f}
            stroke="var(--stage-map-grid)"
            strokeWidth="1"
          />
        ))}
        {[0.15, 0.35, 0.55, 0.75, 0.9].map((f) => (
          <line
            key={`v-${f}`}
            x1={width * f}
            y1="0"
            x2={width * f}
            y2={height}
            stroke="var(--stage-map-grid)"
            strokeWidth="1"
          />
        ))}
        <path
          d={`M ${width * 0.08} ${height * 0.72} C ${width * 0.3} ${height * 0.55}, ${
            width * 0.55
          } ${height * 0.5}, ${width * 0.92} ${height * 0.22}`}
          stroke="var(--stage-map-corridor)"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
        />
        {selected && (
          <path
            d={`M ${originPoint.x} ${originPoint.y} Q ${
              (originPoint.x + selected.point.x) / 2
            } ${Math.min(originPoint.y, selected.point.y) - 18}, ${
              selected.point.x
            } ${selected.point.y}`}
            stroke="var(--stage-accent-electric)"
            strokeWidth="2.5"
            strokeDasharray="5 5"
            fill="none"
            strokeLinecap="round"
          />
        )}
        {stages.map(({ stage, point }) => {
          const active = stage.id === selected?.stage.id;
          return (
            <circle
              key={stage.id}
              cx={point.x}
              cy={point.y}
              r={active ? 7 : 5}
              fill={
                active
                  ? 'var(--stage-accent-electric)'
                  : 'var(--stage-surface-primary)'
              }
              stroke={
                active ? 'var(--stage-surface-primary)' : 'var(--stage-border-strong)'
              }
              strokeWidth="2"
            />
          );
        })}
        <circle
          cx={originPoint.x}
          cy={originPoint.y}
          r="6"
          fill="var(--stage-surface-primary)"
          stroke="var(--stage-accent-electric)"
          strokeWidth="3"
        />
      </svg>
      <span className="m-map-preview__label">
        <MapPin size={12} />
        {label}
      </span>
      <button
        type="button"
        className="m-map-preview__cta"
        onClick={onOpen}
      >
        {ctaLabel}
        <ChevronRight size={13} />
      </button>
    </div>
  );
};

interface MobileStageCardWebProps {
  stage: BoardingStage;
  matchesForStage: SearchMatchResult[];
  saved: boolean;
  onToggleSave: () => void;
  onOpenStageRoute: (match: SearchMatchResult) => void;
  onWalkToStage: (match: SearchMatchResult) => void;
}

const MobileStageCardWeb: React.FC<MobileStageCardWebProps> = ({
  stage,
  matchesForStage,
  saved,
  onToggleSave,
  onOpenStageRoute,
  onWalkToStage,
}) => (
  <StageInformationCard
    stage={stage}
    matchesForStage={matchesForStage}
    saved={saved}
    onToggleSave={onToggleSave}
    onOpenStageRoute={onOpenStageRoute}
    onWalkToStage={onWalkToStage}
  />
);

export interface MobileWebExperienceProps {
  query: string;
  onQueryChange: (q: string) => void;
  selectedOriginId: string;
  onSelectOrigin: (id: string) => void;
  vehicleFilter: VehicleType | 'ALL';
  onSelectVehicleFilter: (v: VehicleType | 'ALL') => void;
  viewMode: StageViewMode;
  onChangeViewMode: (next: StageViewMode) => void;
  surfaceTheme: 'daylight' | 'night';
  resolvedMode: 'light' | 'dark';
  themePreference: ThemePreference;
  onChangeThemePreference: (pref: ThemePreference) => void;
  onToggleTheme: () => void;
  userGpsCoords: Coordinates | null;
  isGpsLoading: boolean;
  gpsError: string | null;
  locationStatus?: WebLocationPermissionState;
  locationMessage?: string;
  permissionBlocked?: boolean;
  permissionHelpVisible?: boolean;
  onOpenSettings?: () => void;
  onClosePermissionHelp?: () => void;
  onRequestGps: () => void;
  onClearGps: () => void;
  searchResults: SearchMatchResult[];
  allRoutesFromOrigin: SearchMatchResult[];
  activeMatch: SearchMatchResult;
  selectedRouteId: string | null;
  onSelectRouteId: (routeId: string) => void;
  onSelectStageOnRadar: (stageId: string) => void;
  savedRouteIds: string[];
  isRouteSaved: (routeId: string) => boolean;
  onToggleSaveRoute: (routeId: string) => void;
}

export const MobileWebExperience: React.FC<MobileWebExperienceProps> = ({
  query,
  onQueryChange,
  selectedOriginId,
  onSelectOrigin,
  viewMode,
  onChangeViewMode,
  resolvedMode,
  themePreference,
  onChangeThemePreference,
  onToggleTheme,
  userGpsCoords,
  isGpsLoading,
  gpsError,
  locationStatus,
  locationMessage,
  permissionBlocked,
  permissionHelpVisible,
  onOpenSettings,
  onClosePermissionHelp,
  onRequestGps,
  onClearGps,
  searchResults,
  allRoutesFromOrigin,
  activeMatch,
  selectedRouteId,
  onSelectRouteId,
  onSelectStageOnRadar,
  savedRouteIds,
  isRouteSaved,
  onToggleSaveRoute,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [prevMode, setPrevMode] = useState<StageViewMode>('overview');
  const [slideDirection, setSlideDirection] = useState<number>(0);
  const [showOriginPicker, setShowOriginPicker] = useState(false);

  // Saved boarding stages (complements saved routes)
  const [savedStageIds, setSavedStageIds] = useState<string[]>(
    loadInitialSavedStages
  );

  // Persistent recent searches
  const [recentSearches, setRecentSearches] = useState<string[]>(
    loadInitialRecentSearches
  );
  const [planNow] = useState(() => new Date());

  const recordRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [
        clean,
        ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, 6);
      try {
        window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      window.localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Search tab state (mirrors apps/mobile/src/components/MobileSearchCard.tsx)
  const [searchFilter, setSearchFilter] = useState<SearchFilter>('All');
  const [osmOutcome, setOsmOutcome] = useState<NominatimSearchOutcome | null>(
    null
  );
  const [osmLoading, setOsmLoading] = useState(false);
  const requestIdRef = useRef(0);
  const lastQueryRef = useRef<string | null>(null);

  // Routes tab filter state
  const [routesTabFilter, setRoutesTabFilter] =
    useState<RoutesTabFilter>('ALL');
  const [nearbyFilter, setNearbyFilter] = useState<
    'ALL' | 'COVERED' | 'SAVED'
  >('ALL');

  // Horizontal swipe gesture tracking state
  const swipeStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startTime: number;
    lockedVertical: boolean;
    lockedHorizontal: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    lockedVertical: false,
    lockedHorizontal: false,
  });

  const origin = getOriginById(selectedOriginId);
  const isGpsActive = Boolean(userGpsCoords);
  const analyticsOriginId = isGpsActive ? 'origin-gps' : selectedOriginId;
  const [selectedTransportMode, setSelectedTransportMode] =
    useState<TransportMode>('walking');

  const isStageSaved = useCallback(
    (stageId: string) => savedStageIds.includes(stageId),
    [savedStageIds]
  );

  const toggleSaveStage = useCallback((stageId: string) => {
    setSavedStageIds((prev) => {
      const next = prev.includes(stageId)
        ? prev.filter((id) => id !== stageId)
        : [...prev, stageId];
      try {
        window.localStorage.setItem(SAVED_STAGES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const go = useCallback(
    (next: StageViewMode) => {
      if (next === viewMode) return;
      const curIdx = MAIN_MOBILE_TABS.indexOf(viewMode);
      const nextIdx = MAIN_MOBILE_TABS.indexOf(next);
      if (curIdx !== -1 && nextIdx !== -1) {
        setSlideDirection(nextIdx > curIdx ? 1 : -1);
      } else if (next === 'stage-details' || next === 'walking-nav') {
        setSlideDirection(1);
      } else {
        setSlideDirection(-1);
      }
      setPrevMode(viewMode);
      onChangeViewMode(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [viewMode, onChangeViewMode]
  );

  const openRoute = useCallback(
    (match: SearchMatchResult) => {
      onSelectRouteId(match.route.id);
      webAnalytics.track({
        event_type: 'stage_selected',
        route_id: match.route.id,
        stage_id: match.stage.id,
        metadata: { origin_id: analyticsOriginId },
      });
      go('stage-details');
    },
    [analyticsOriginId, onSelectRouteId, go]
  );

  const startWalkToStage = useCallback(
    (match: SearchMatchResult) => {
      onSelectRouteId(match.route.id);
      setSelectedTransportMode('walking');
      webAnalytics.track({
        event_type: 'directions_requested',
        route_id: match.route.id,
        stage_id: match.stage.id,
        transport_mode: 'walking',
        metadata: {
          origin_id: analyticsOriginId,
          distance_m: Math.min(
            100000,
            Math.max(0, Math.round(match.walking.totalDistanceMeters))
          ),
          duration_s: Math.min(
            86400,
            Math.max(0, Math.round(match.walking.estimatedMinutes * 60))
          ),
        },
      });
      go('walking-nav');
    },
    [analyticsOriginId, onSelectRouteId, go]
  );

  const handleTransportModeSelected = useCallback(
    (next: TransportMode, previous: TransportMode) => {
      setSelectedTransportMode(next);
      webAnalytics.track({
        event_type: 'transport_mode_selected',
        transport_mode: toAnalyticsTransportMode(next),
        metadata: {
          previous_mode: toAnalyticsTransportMode(previous),
        },
      });
    },
    []
  );

  const handleNavigationStarted = useCallback(() => {
    webAnalytics.track({
      event_type: 'navigation_started',
      route_id: activeMatch.route.id,
      stage_id: activeMatch.stage.id,
      transport_mode: toAnalyticsTransportMode(selectedTransportMode),
      metadata: {
        origin_id: analyticsOriginId,
      },
    });
  }, [activeMatch, analyticsOriginId, selectedTransportMode]);

  const handleNavigationEnded = useCallback(() => {
    webAnalytics.track({
      event_type: 'navigation_ended',
      route_id: activeMatch.route.id,
      stage_id: activeMatch.stage.id,
      transport_mode: toAnalyticsTransportMode(selectedTransportMode),
      metadata: {
        origin_id: analyticsOriginId,
        reason: 'user_stopped',
      },
    });
  }, [activeMatch, analyticsOriginId, selectedTransportMode]);

  // Horizontal touch swipe handlers for Home -> Search -> Routes -> Saved
  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (showOriginPicker || e.touches.length !== 1) {
        swipeStateRef.current.active = false;
        return;
      }
      // Do not swipe tabs on the interactive map screen
      if (viewMode === 'walking-nav') {
        swipeStateRef.current.active = false;
        return;
      }
      if (isSwipeIgnoredTarget(e.target)) {
        swipeStateRef.current.active = false;
        return;
      }
      const selection = window.getSelection?.();
      if (selection && selection.toString().length > 0) {
        swipeStateRef.current.active = false;
        return;
      }
      const touch = e.touches[0];
      swipeStateRef.current = {
        active: true,
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: Date.now(),
        lockedVertical: false,
        lockedHorizontal: false,
      };
    },
    [showOriginPicker, viewMode]
  );

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const state = swipeStateRef.current;
    if (!state.active || state.lockedVertical || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    // Wait for a small deadzone before locking axis
    if (!state.lockedHorizontal && (absX > 10 || absY > 10)) {
      if (absY >= absX * 0.85) {
        // User is scrolling vertically; lock out tab swipe for the rest of this touch
        state.lockedVertical = true;
        return;
      }
      if (absX > absY * 1.55) {
        state.lockedHorizontal = true;
      }
    }
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const state = swipeStateRef.current;
      swipeStateRef.current.active = false;

      if (!state.active || state.lockedVertical || e.changedTouches.length !== 1) {
        return;
      }

      const touch = e.changedTouches[0];
      const dx = touch.clientX - state.startX;
      const dy = touch.clientY - state.startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const elapsed = Math.max(1, Date.now() - state.startTime);
      const velocityX = absX / elapsed; // px/ms

      // Must be predominantly horizontal and exceed threshold (56px, or 40px fast flick)
      const meetsDistance =
        absX >= 56 || (absX >= 40 && velocityX >= 0.42 && elapsed <= 320);
      const clearlyHorizontal = absX > absY * 1.65;

      if (!meetsDistance || !clearlyHorizontal) {
        return;
      }

      // If on Route Details, a right-swipe from left edge or across screen goes back
      if (viewMode === 'stage-details') {
        if (dx > 0) {
          go(
            prevMode === 'stage-details' || prevMode === 'walking-nav'
              ? 'nearby'
              : prevMode
          );
        }
        return;
      }

      const currentTabIndex = MAIN_MOBILE_TABS.indexOf(viewMode);
      if (currentTabIndex === -1) return;

      if (dx < 0) {
        // Swiping left moves to the next tab (Home -> Search -> Routes -> Saved), no wrap-around
        if (currentTabIndex < MAIN_MOBILE_TABS.length - 1) {
          go(MAIN_MOBILE_TABS[currentTabIndex + 1]);
        }
      } else if (dx > 0) {
        // Swiping right returns to the previous tab (Saved -> Routes -> Search -> Home), no wrap-around
        if (currentTabIndex > 0) {
          go(MAIN_MOBILE_TABS[currentTabIndex - 1]);
        }
      }
    },
    [viewMode, prevMode, go]
  );

  const handleTouchCancel = useCallback(() => {
    swipeStateRef.current.active = false;
  }, []);

  const savedMatches = useMemo(
    () => allRoutesFromOrigin.filter((m) => savedRouteIds.includes(m.route.id)),
    [allRoutesFromOrigin, savedRouteIds]
  );

  const stagesWithRoutes = useMemo(() => {
    return NAIROBI_DEMO_STAGES.map((stage) => ({
      stage,
      matches: allRoutesFromOrigin.filter((m) => m.stage.id === stage.id),
    }));
  }, [allRoutesFromOrigin]);

  const savedStagesList = useMemo(
    () => stagesWithRoutes.filter((item) => savedStageIds.includes(item.stage.id)),
    [stagesWithRoutes, savedStageIds]
  );

  const totalSavedCount = savedMatches.length + savedStagesList.length;

  const filteredRoutesTabMatches = useMemo(() => {
    if (routesTabFilter === 'CITY_BUS') {
      return allRoutesFromOrigin.filter(
        (m) => m.route.vehicleType === 'City Bus (33–60 Seater)'
      );
    }
    if (routesTabFilter === 'MATATU_14') {
      return allRoutesFromOrigin.filter(
        (m) =>
          m.route.vehicleType === 'Matatu (14-Seater)' ||
          m.route.vehicleType === 'Express Shuttle'
      );
    }
    return allRoutesFromOrigin;
  }, [allRoutesFromOrigin, routesTabFilter]);

  // Nominatim place search (matches MobileSearchCard.tsx)
  const submitPlaceSearch = useCallback(async () => {
    const q = query.trim();
    if (q.length < 2) {
      requestIdRef.current += 1;
      lastQueryRef.current = null;
      setOsmOutcome(null);
      setOsmLoading(false);
      return;
    }
    if (
      lastQueryRef.current === q.toLowerCase() &&
      (osmLoading || osmOutcome?.status === 'ok')
    ) {
      return;
    }
    lastQueryRef.current = q.toLowerCase();
    const id = ++requestIdRef.current;
    setOsmLoading(true);
    try {
      const outcome = await searchNominatimPlacesKenya(q);
      if (id === requestIdRef.current) {
        setOsmOutcome(outcome);
      }
    } catch {
      if (id === requestIdRef.current) {
        lastQueryRef.current = null;
        setOsmOutcome({
          status: 'error',
          places: [],
          fromCache: false,
          errorMessage: 'Check your connection and try again.',
        });
      }
    } finally {
      if (id === requestIdRef.current) {
        setOsmLoading(false);
      }
    }
  }, [query, osmLoading, osmOutcome]);

  const handlePickPlace = useCallback(
    (term: string) => {
      recordRecentSearch(term);
      onQueryChange(term);
      const destinationKey = canonicalDestinationKey(term);
      if (destinationKey) {
        webAnalytics.track({
          event_type: 'destination_search',
          destination_key: destinationKey,
          metadata: {
            origin_id: analyticsOriginId,
            source: 'route_list',
          },
        });
      }
      go('search');
    },
    [recordRecentSearch, onQueryChange, analyticsOriginId, go]
  );

  const handleHomeSubmit = useCallback(() => {
    recordRecentSearch(query);
    const destinationKey = canonicalDestinationKey(query);
    if (destinationKey) {
      webAnalytics.track({
        event_type: 'destination_search',
        destination_key: destinationKey,
        metadata: {
          origin_id: analyticsOriginId,
          source: 'submit',
          result_count: Math.min(searchResults.length, 100),
        },
      });
    }
    go('search');
  }, [recordRecentSearch, query, analyticsOriginId, searchResults.length, go]);

  const handlePlanSubmit = useCallback(() => {
    recordRecentSearch(query);
    const destinationKey = canonicalDestinationKey(query);
    if (destinationKey) {
      webAnalytics.track({
        event_type: 'destination_search',
        destination_key: destinationKey,
        metadata: {
          origin_id: analyticsOriginId,
          source: 'submit',
          result_count: Math.min(searchResults.length, 100),
        },
      });
    }
    submitPlaceSearch();
  }, [
    recordRecentSearch,
    query,
    analyticsOriginId,
    searchResults.length,
    submitPlaceSearch,
  ]);

  const handlePickSuggestion = useCallback(
    (term: string) => {
      recordRecentSearch(term);
      onQueryChange(term);
      const destinationKey = canonicalDestinationKey(term);
      if (destinationKey) {
        webAnalytics.track({
          event_type: 'destination_search',
          destination_key: destinationKey,
          metadata: {
            origin_id: analyticsOriginId,
            source: 'popular_chip',
          },
        });
      }
    },
    [recordRecentSearch, onQueryChange, analyticsOriginId]
  );

  const handleSwapJourney = useCallback(() => {
    const needle = query.trim().toLowerCase();
    if (needle.length > 0) {
      const destinationOrigin = NAIROBI_CBD_ORIGINS.find((o) =>
        [o.name, o.shortName].some((label) =>
          label.toLowerCase().includes(needle)
        )
      );
      if (destinationOrigin && destinationOrigin.id !== selectedOriginId) {
        onSelectOrigin(destinationOrigin.id);
        onQueryChange(origin.name);
        return;
      }
    }
    setShowOriginPicker(true);
  }, [query, selectedOriginId, onSelectOrigin, onQueryChange, origin.name]);

  const planRouteMatches = useMemo(() => {
    if (query.trim().length === 0) {
      return allRoutesFromOrigin.slice(0, 4);
    }
    return searchResults;
  }, [query, allRoutesFromOrigin, searchResults]);

  // Auto-trigger Nominatim place search after brief debounce when on Search tab and local results are sparse
  useEffect(() => {
    if (viewMode !== 'search') return;
    const trimmed = query.trim();
    if (trimmed.length < 3) return;
    const timer = window.setTimeout(() => {
      submitPlaceSearch();
    }, 520);
    return () => window.clearTimeout(timer);
  }, [query, viewMode, submitPlaceSearch]);

  const destinationsSummary = useMemo(() => {
    const map = new Map<string, number>();
    searchResults.forEach((m) =>
      map.set(
        m.route.destinationArea,
        (map.get(m.route.destinationArea) ?? 0) + 1
      )
    );
    return Array.from(map.entries());
  }, [searchResults]);

  const stagesSummary = useMemo(() => {
    const map = new Map<string, { id: string; addr: string; n: number }>();
    searchResults.forEach((m) => {
      const cur = map.get(m.stage.name);
      map.set(m.stage.name, {
        id: m.stage.id,
        addr: m.stage.streetAddress,
        n: (cur?.n ?? 0) + 1,
      });
    });
    return Array.from(map.entries());
  }, [searchResults]);

  const shouldShowSearchGroup = (f: SearchFilter) =>
    searchFilter === 'All' || searchFilter === f;

  const renderPlaceRow = (place: NominatimPlaceResult) => {
    const { matchedRoutes } = matchPlaceToStageDatabase(
      place,
      selectedOriginId,
      userGpsCoords
    );
    const first = matchedRoutes[0];
    return (
      <button
        key={place.placeId}
        type="button"
        disabled={!first}
        onClick={() => first && openRoute(first)}
        className="m-list-row"
        style={{ opacity: first ? 1 : 0.65 }}
      >
        <Globe size={18} color="var(--stage-accent-electric)" />
        <div className="m-list-row__body">
          <div className="m-list-row__title">{place.title}</div>
          <div className="m-list-row__sub">
            {first
              ? `Place on the map. ${matchedRoutes.length} demo route(s) mention it.`
              : 'Place found on the map, but it is not a confirmed boarding stage. STAGE has no route data for it yet.'}
          </div>
        </div>
        {first && <ChevronRight size={18} color="var(--stage-ink-secondary)" />}
      </button>
    );
  };

  const navItems: Array<{
    id: StageViewMode;
    label: string;
    icon: IconComponent;
    matches: StageViewMode[];
    badgeCount?: number;
  }> = [
    {
      id: 'overview',
      label: 'Home',
      icon: Home,
      matches: ['overview'],
    },
    {
      id: 'search',
      label: 'Search',
      icon: Search,
      matches: ['search'],
    },
    {
      id: 'nearby',
      label: 'Stages',
      icon: MapPin,
      matches: ['nearby', 'results', 'stage-details', 'walking-nav'],
    },
    {
      id: 'saved',
      label: 'Saved',
      icon: Bookmark,
      matches: ['saved'],
      badgeCount: totalSavedCount,
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: User,
      matches: ['profile'],
    },
  ];

  const screenMotionProps = shouldReduceMotion
    ? {}
    : {
        initial: {
          opacity: 0,
          x: slideDirection === 0 ? 0 : slideDirection > 0 ? 22 : -22,
        },
        animate: { opacity: 1, x: 0 },
        exit: {
          opacity: 0,
          x: slideDirection === 0 ? 0 : slideDirection > 0 ? -18 : 18,
        },
        transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <div
      className={`stage-mobile-shell stage-smart-shell ${
        viewMode === 'stage-details' ? 'stage-smart-shell--detail' : ''
      }`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
    >
      {/* Main Mobile Content with directional tab transitions */}
      <main className="m-content">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={viewMode}
            className="m-tab-view"
            transformTemplate={(_, generated) =>
              generated === 'none' ||
              generated === 'translateX(0px)' ||
              generated === 'translate3d(0px, 0px, 0px)'
                ? 'none'
                : generated
            }
            {...screenMotionProps}
          >
            {/* 1. HOME TAB — Smartraveller-inspired hero + search card + recents */}
            {viewMode === 'overview' && (
              <SmartHomeView
                origin={origin}
                isGpsActive={isGpsActive}
                isGpsLoading={isGpsLoading}
                gpsError={gpsError}
                onOpenOriginPicker={() => setShowOriginPicker(true)}
                resolvedMode={resolvedMode}
                onToggleTheme={onToggleTheme}
                query={query}
                onQueryChange={onQueryChange}
                onSubmit={handleHomeSubmit}
                recentSearches={recentSearches}
                onPickPlace={handlePickPlace}
                onClearRecents={clearRecentSearches}
                allMatches={allRoutesFromOrigin}
              />
            )}

            {/* 2. SEARCH TAB — Plan your journey */}
            {viewMode === 'search' && (
              <SmartPlanView
                origin={origin}
                isGpsActive={isGpsActive}
                onOpenOriginPicker={() => setShowOriginPicker(true)}
                query={query}
                onQueryChange={(value) => {
                  onQueryChange(value);
                  requestIdRef.current += 1;
                  lastQueryRef.current = null;
                  setOsmLoading(false);
                  setOsmOutcome(null);
                }}
                onSubmitSearch={handlePlanSubmit}
                onSwap={handleSwapJourney}
                onBack={() => go('overview')}
                resolvedMode={resolvedMode}
                onToggleTheme={onToggleTheme}
                routes={planRouteMatches}
                selectedRouteId={selectedRouteId}
                onOpenRoute={openRoute}
                isRouteSaved={isRouteSaved}
                onToggleSaveRoute={onToggleSaveRoute}
                now={planNow}
                suggestions={[...QUICK_DESTINATION_SUGGESTIONS]}
                onPickSuggestion={handlePickSuggestion}
                beforeRoutes={
                  <div
                    className="m-filter-pills"
                    role="group"
                    aria-label="Search filters"
                    data-no-tab-swipe="true"
                  >
                    {SEARCH_FILTERS.map((f) => {
                      const active = f === searchFilter;
                      return (
                        <button
                          key={f}
                          type="button"
                          className={`m-filter-pill ${
                            active ? 'm-filter-pill--active' : ''
                          }`}
                          onClick={() => setSearchFilter(f)}
                          aria-pressed={active}
                        >
                          {f}
                        </button>
                      );
                    })}
                  </div>
                }
              >
                {shouldShowSearchGroup('Destinations') &&
                  destinationsSummary.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div className="m-group-label">Destinations</div>
                      {destinationsSummary.map(([name, n]) => (
                        <button
                          key={name}
                          type="button"
                          className="m-list-row"
                          onClick={() => onQueryChange(name)}
                        >
                          <MapPin
                            size={18}
                            color="var(--stage-accent-electric)"
                          />
                          <div className="m-list-row__body">
                            <div className="m-list-row__title">{name}</div>
                            <div className="m-list-row__sub">
                              {n} {n === 1 ? 'route' : 'routes'}
                            </div>
                          </div>
                          <ChevronRight
                            size={18}
                            color="var(--stage-ink-secondary)"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                {shouldShowSearchGroup('Stages') && stagesSummary.length > 0 && (
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                  >
                    <div className="m-group-label">Stages</div>
                    {stagesSummary.map(([name, s]) => {
                      const stageMatch = searchResults.find(
                        (m) => m.stage.id === s.id
                      );
                      return (
                        <button
                          key={name}
                          type="button"
                          className="m-list-row"
                          onClick={() => {
                            if (stageMatch) {
                              openRoute(stageMatch);
                            } else {
                              onQueryChange(name.replace(' (Demo)', ''));
                            }
                          }}
                        >
                          <Flag
                            size={18}
                            color="var(--stage-accent-electric)"
                          />
                          <div className="m-list-row__body">
                            <div className="m-list-row__title">
                              {name.replace(' (Demo)', '')}
                            </div>
                            <div className="m-list-row__sub">
                              {s.addr} · {s.n} {s.n === 1 ? 'route' : 'routes'}
                            </div>
                          </div>
                          <ChevronRight
                            size={18}
                            color="var(--stage-ink-secondary)"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {osmLoading && (
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                  >
                    <div className="m-group-label">Places · OpenStreetMap</div>
                    {[0, 1].map((i) => (
                      <div key={i} className="m-skeleton">
                        <div className="m-skeleton__line m-skeleton__line--short" />
                        <div className="m-skeleton__line m-skeleton__line--long" />
                      </div>
                    ))}
                  </div>
                )}

                {osmOutcome &&
                  osmOutcome.status === 'ok' &&
                  osmOutcome.places.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div className="m-group-label">
                        Places · OpenStreetMap (not boarding stages)
                      </div>
                      {osmOutcome.places.slice(0, 5).map(renderPlaceRow)}
                    </div>
                  )}

                {osmOutcome && osmOutcome.status !== 'ok' && !osmLoading && (
                  <div className="m-empty-box">
                    <WifiOff size={20} color="var(--stage-ink-muted)" />
                    <div className="m-empty-box__title">
                      {osmOutcome.status === 'empty'
                        ? 'No places found'
                        : 'Search unavailable'}
                    </div>
                    <div className="m-empty-box__sub">
                      {osmOutcome.errorMessage ??
                        'Try another place or landmark.'}
                    </div>
                    {osmOutcome.status !== 'empty' && (
                      <button
                        type="button"
                        className="m-empty-box__cta"
                        onClick={submitPlaceSearch}
                      >
                        Try again
                      </button>
                    )}
                  </div>
                )}
              </SmartPlanView>
            )}

            {/* 2b. STAGES TAB (Nearby stages directory) */}
            {viewMode === 'nearby' && (
              <div className="sm-screen">
                <header className="sm-screen-header">
                  <div className="sm-screen-header__row">
                    <div>
                      <span className="sm-screen-header__eyebrow">
                        Nairobi CBD stages
                      </span>
                      <h1 className="sm-screen-header__title">Nearby stages</h1>
                      <p className="sm-screen-header__sub">
                        Walking from{' '}
                        {isGpsActive ? 'your live location' : origin.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="sm-screen-header__btn"
                      onClick={onToggleTheme}
                      aria-label={`Switch to ${
                        resolvedMode === 'dark' ? 'light' : 'dark'
                      } theme`}
                    >
                      {resolvedMode === 'dark' ? (
                        <Sun size={18} />
                      ) : (
                        <Moon size={18} />
                      )}
                    </button>
                  </div>
                  <div className="sm-screen-header__chips">
                    <button
                      type="button"
                      className="sm-screen-header__chip"
                      onClick={() => setShowOriginPicker(true)}
                    >
                      <MapPin size={13} />
                      {isGpsActive ? 'Live GPS' : origin.shortName}
                    </button>
                    <span className="sm-screen-header__chip sm-screen-header__chip--static">
                      <MapPin size={13} />
                      {
                        stagesWithRoutes.filter((s) => s.matches.length > 0)
                          .length
                      }{' '}
                      stages
                    </span>
                  </div>
                </header>
                <div className="sm-screen-body">
                <LocationIndicator
                  variant="page"
                  isGpsActive={isGpsActive}
                  label={`Starting from ${
                    isGpsActive ? 'live GPS' : origin.shortName
                  } · Change`}
                  onPress={() => setShowOriginPicker(true)}
                  ariaLabel="Change starting point"
                />

                <MobileMapPreviewWeb
                  origin={userGpsCoords ?? origin.coordinates}
                  selectedStageId={stagesWithRoutes[0]?.stage.id}
                  label={`${
                    stagesWithRoutes.filter((s) => s.matches.length > 0).length
                  } stages in the catalogue`}
                  ctaLabel="All routes"
                  onOpen={() => go('results')}
                />

                <div
                  className="m-filter-pills"
                  role="group"
                  aria-label="Filter boarding stages"
                  data-no-tab-swipe="true"
                >
                  {(
                    [
                      { id: 'ALL', label: 'All stages' },
                      { id: 'COVERED', label: 'Covered' },
                      { id: 'SAVED', label: `Saved · ${savedStagesList.length}` },
                    ] as const
                  ).map((pill) => {
                    const active = nearbyFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        className={`m-filter-pill ${
                          active ? 'm-filter-pill--active' : ''
                        }`}
                        onClick={() => setNearbyFilter(pill.id)}
                        aria-pressed={active}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                {stagesWithRoutes.filter((s) => s.matches.length > 0).length ===
                0 ? (
                  <div className="m-empty-box">
                    <MapPin size={24} color="var(--stage-ink-muted)" />
                    <div className="m-empty-box__title">No stages found</div>
                  </div>
                ) : (
                  <div className="m-route-stack">
                    {stagesWithRoutes
                      .filter((s) => s.matches.length > 0)
                      .slice()
                      .sort(
                        (a, b) =>
                          a.matches[0].walking.totalDistanceMeters -
                          b.matches[0].walking.totalDistanceMeters
                      )
                      .filter((s) => {
                        if (nearbyFilter === 'COVERED') {
                          return s.stage.shelterAvailable;
                        }
                        if (nearbyFilter === 'SAVED') {
                          return isStageSaved(s.stage.id);
                        }
                        return true;
                      })
                      .map(({ stage, matches }) => (
                        <MobileStageCardWeb
                          key={stage.id}
                          stage={stage}
                          matchesForStage={matches}
                          saved={isStageSaved(stage.id)}
                          onToggleSave={() => toggleSaveStage(stage.id)}
                          onOpenStageRoute={openRoute}
                          onWalkToStage={startWalkToStage}
                        />
                      ))}
                  </div>
                )}

                <button
                  type="button"
                  className="m-btn-outline"
                  onClick={() => go('results')}
                >
                  <Layers size={15} />
                  Browse all {allRoutesFromOrigin.length} routes
                </button>
                </div>
              </div>
            )}

            {/* 3. ROUTES TAB (Android-style Routes & Boarding Stages directory) */}
            {viewMode === 'results' && (
              <div className="sm-screen">
                <header className="sm-screen-header">
                  <div className="sm-screen-header__row">
                    <div>
                      <span className="sm-screen-header__eyebrow">
                        {routesTabFilter === 'STAGES'
                          ? 'Boarding stages'
                          : 'From your starting point'}
                      </span>
                      <h1 className="sm-screen-header__title">
                        {routesTabFilter === 'STAGES'
                          ? 'Boarding stages'
                          : 'All routes'}
                      </h1>
                      <p className="sm-screen-header__sub">
                        From {isGpsActive ? 'your live GPS' : origin.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="sm-screen-header__btn"
                      onClick={onToggleTheme}
                      aria-label={`Switch to ${
                        resolvedMode === 'dark' ? 'light' : 'dark'
                      } theme`}
                    >
                      {resolvedMode === 'dark' ? (
                        <Sun size={18} />
                      ) : (
                        <Moon size={18} />
                      )}
                    </button>
                  </div>
                  <div className="sm-screen-header__chips">
                    <span className="sm-screen-header__chip sm-screen-header__chip--static">
                      <Layers size={13} />
                      {routesTabFilter === 'STAGES'
                        ? `${stagesWithRoutes.length} stages`
                        : `${filteredRoutesTabMatches.length} routes`}
                    </span>
                  </div>
                </header>
                <div className="sm-screen-body">
                {/* Vehicle & Stage view filter pills */}
                <div
                  className="m-filter-pills"
                  role="group"
                  aria-label="Filter routes or boarding stages"
                  data-no-tab-swipe="true"
                >
                  {(
                    [
                      { id: 'ALL', label: 'All Routes' },
                      { id: 'CITY_BUS', label: 'City Bus' },
                      { id: 'MATATU_14', label: '14-Seater / Shuttle' },
                      { id: 'STAGES', label: 'Boarding Stages' },
                    ] as Array<{ id: RoutesTabFilter; label: string }>
                  ).map((pill) => {
                    const active = routesTabFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        className={`m-filter-pill ${
                          active ? 'm-filter-pill--active' : ''
                        }`}
                        onClick={() => setRoutesTabFilter(pill.id)}
                        aria-pressed={active}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                {routesTabFilter === 'STAGES' ? (
                  <div className="m-route-stack">
                    {stagesWithRoutes.map(({ stage, matches }) => (
                      <MobileStageCardWeb
                        key={stage.id}
                        stage={stage}
                        matchesForStage={matches}
                        saved={isStageSaved(stage.id)}
                        onToggleSave={() => toggleSaveStage(stage.id)}
                        onOpenStageRoute={openRoute}
                        onWalkToStage={startWalkToStage}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="m-route-stack">
                    {filteredRoutesTabMatches.map((m) => (
                      <SmartRouteCard
                        key={m.route.id}
                        match={m}
                        now={planNow}
                        selected={
                          selectedRouteId !== null &&
                          m.route.id === selectedRouteId
                        }
                        onPress={() => openRoute(m)}
                        saved={isRouteSaved(m.route.id)}
                        onToggleSave={() => onToggleSaveRoute(m.route.id)}
                      />
                    ))}
                  </div>
                )}
                </div>
              </div>
            )}

            {/* 4. SAVED TAB (matches MobileSavedScreen.tsx + saved boarding stages) */}
            {viewMode === 'saved' && (
              <div className="sm-screen">
                <header className="sm-screen-header">
                  <div className="sm-screen-header__row">
                    <div>
                      <span className="sm-screen-header__eyebrow">
                        Your journeys
                      </span>
                      <h1 className="sm-screen-header__title">Saved</h1>
                      <p className="sm-screen-header__sub">
                        Bookmarked routes and boarding stages for quick access
                      </p>
                    </div>
                    <button
                      type="button"
                      className="sm-screen-header__btn"
                      onClick={onToggleTheme}
                      aria-label={`Switch to ${
                        resolvedMode === 'dark' ? 'light' : 'dark'
                      } theme`}
                    >
                      {resolvedMode === 'dark' ? (
                        <Sun size={18} />
                      ) : (
                        <Moon size={18} />
                      )}
                    </button>
                  </div>
                  {totalSavedCount > 0 && (
                    <div className="sm-screen-header__chips">
                      <span className="sm-screen-header__chip sm-screen-header__chip--static">
                        <Bookmark size={13} />
                        {totalSavedCount} saved
                      </span>
                    </div>
                  )}
                </header>
                <div className="sm-screen-body">
                {totalSavedCount === 0 ? (
                  <div className="m-empty-box">
                    <Bookmark size={26} color="var(--stage-ink-muted)" />
                    <div className="m-empty-box__title">Nothing saved yet</div>
                    <div className="m-empty-box__sub">
                      Tap the bookmark icon on any route or boarding stage to
                      keep it here for quick access.
                    </div>
                    <button
                      type="button"
                      className="m-empty-box__cta"
                      onClick={() => go('nearby')}
                    >
                      <Layers size={15} />
                      Browse routes &amp; stages
                    </button>
                  </div>
                ) : (
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
                  >
                    {savedMatches.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div className="m-group-label">
                          Saved routes ({savedMatches.length})
                        </div>
                        <div className="m-route-stack">
                          {savedMatches.map((m) => (
                            <SmartRouteCard
                              key={m.route.id}
                              match={m}
                              now={planNow}
                              onPress={() => openRoute(m)}
                              saved
                              onToggleSave={() => onToggleSaveRoute(m.route.id)}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {savedStagesList.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div className="m-group-label">
                          Saved boarding stages ({savedStagesList.length})
                        </div>
                        <div className="m-route-stack">
                          {savedStagesList.map(({ stage, matches }) => (
                            <MobileStageCardWeb
                              key={stage.id}
                              stage={stage}
                              matchesForStage={matches}
                              saved
                              onToggleSave={() => toggleSaveStage(stage.id)}
                              onOpenStageRoute={openRoute}
                              onWalkToStage={startWalkToStage}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      className="m-btn-outline"
                      onClick={() => {
                        savedMatches.forEach((m) =>
                          onToggleSaveRoute(m.route.id)
                        );
                        setSavedStageIds([]);
                        try {
                          window.localStorage.removeItem(SAVED_STAGES_KEY);
                        } catch {
                          // ignore
                        }
                      }}
                      aria-label="Clear all saved routes and stages"
                    >
                      <Trash2 size={15} color="var(--stage-ink-secondary)" />
                      Clear all saved items
                    </button>
                  </div>
                )}
                </div>
              </div>
            )}

            {/* 4b. PROFILE TAB (theme, location, data, about) */}
            {viewMode === 'profile' && (
              <div className="sm-screen">
                <header className="sm-screen-header">
                  <div className="sm-screen-header__row">
                    <div>
                      <span className="sm-screen-header__eyebrow">
                        STAGE Nairobi
                      </span>
                      <h1 className="sm-screen-header__title">Profile</h1>
                      <p className="sm-screen-header__sub">
                        Settings, theme and location
                      </p>
                    </div>
                    <button
                      type="button"
                      className="sm-screen-header__btn"
                      onClick={onToggleTheme}
                      aria-label={`Switch to ${
                        resolvedMode === 'dark' ? 'light' : 'dark'
                      } theme`}
                    >
                      {resolvedMode === 'dark' ? (
                        <Sun size={18} />
                      ) : (
                        <Moon size={18} />
                      )}
                    </button>
                  </div>
                  <div className="sm-screen-header__chips">
                    <span className="sm-screen-header__chip sm-screen-header__chip--static">
                      <Crosshair size={13} />
                      {isGpsActive ? 'Live GPS active' : 'Manual starting point'}
                    </span>
                    <span className="sm-screen-header__chip sm-screen-header__chip--static">
                      {resolvedMode === 'dark' ? (
                        <Moon size={13} />
                      ) : (
                        <Sun size={13} />
                      )}
                      {resolvedMode === 'dark' ? 'Dark' : 'Light'} appearance
                    </span>
                  </div>
                </header>
                <div className="sm-screen-body">
                <div className="m-detail-card m-profile-hero">
                  <div className="m-profile-hero__row">
                    <span className="m-profile-hero__avatar" aria-hidden="true">
                      <img
                        src="/avatars/untitled-ui-phoenix-baker.png"
                        alt=""
                        className="m-profile-hero__avatar-img"
                      />
                    </span>
                    <div>
                      <div className="m-profile-hero__name">
                        Nairobi commuter
                      </div>
                      <p className="m-profile-hero__sub">
                        STAGE works without an account. Your theme, saved items
                        and history stay in this browser.
                      </p>
                    </div>
                  </div>
                  <div className="m-chip-grid">
                    <span className="m-chip">
                      <Crosshair size={12} />
                      {isGpsActive ? 'Live GPS active' : 'Manual starting point'}
                    </span>
                    <span className="m-chip">
                      {resolvedMode === 'dark' ? (
                        <Moon size={12} />
                      ) : (
                        <Sun size={12} />
                      )}
                      {resolvedMode === 'dark'
                        ? 'Dark appearance'
                        : 'Light appearance'}
                    </span>
                  </div>
                </div>

                <div className="m-group-label">Appearance</div>
                <div className="m-detail-card">
                  <div
                    className="m-theme-options"
                    role="radiogroup"
                    aria-label="Theme preference"
                  >
                    {(
                      [
                        {
                          value: 'system' as ThemePreference,
                          label: 'System',
                          icon: <Monitor size={16} />,
                        },
                        {
                          value: 'light' as ThemePreference,
                          label: 'Light',
                          icon: <Sun size={16} />,
                        },
                        {
                          value: 'dark' as ThemePreference,
                          label: 'Dark',
                          icon: <Moon size={16} />,
                        },
                      ]
                    ).map((option) => {
                      const active = themePreference === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`m-theme-option ${
                            active ? 'm-theme-option--active' : ''
                          }`}
                          onClick={() =>
                            onChangeThemePreference(option.value)
                          }
                        >
                          {option.icon}
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="m-profile-hint">
                    {themePreference === 'system'
                      ? `Following your device setting — STAGE is currently ${resolvedMode}.`
                      : `STAGE always uses the ${themePreference} theme in this browser.`}
                  </p>
                </div>

                <div className="m-group-label">Location</div>
                <div className="m-detail-card">
                  <div className="m-profile-row">
                    <div>
                      <div className="m-profile-row__title">Starting point</div>
                      <p className="m-profile-hint">
                        {isGpsActive
                          ? 'Using live browser location for walking distances.'
                          : origin.name}
                      </p>
                    </div>
                    <MapPin size={19} color="var(--stage-accent-electric)" />
                  </div>
                  {gpsError && (
                    <p className="m-profile-hint m-profile-hint--warn">
                      {gpsError}
                    </p>
                  )}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <button
                      type="button"
                      className="m-btn-outline"
                      onClick={onRequestGps}
                      disabled={isGpsLoading}
                    >
                      <Crosshair size={15} />
                      {isGpsLoading
                        ? 'Finding your location…'
                        : isGpsActive
                          ? 'Refresh live location'
                          : 'Use current location'}
                    </button>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="m-btn-outline"
                        style={{ flex: 1 }}
                        onClick={() => setShowOriginPicker(true)}
                      >
                        <MapPin size={15} />
                        Change starting point
                      </button>
                      {isGpsActive && (
                        <button
                          type="button"
                          className="m-btn-outline"
                          style={{ flex: 1 }}
                          onClick={onClearGps}
                        >
                          Use CBD landmark
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="m-group-label">Your data</div>
                <div className="m-detail-card">
                  <div className="m-profile-row">
                    <span className="m-profile-row__title">Saved journeys</span>
                    <span className="m-profile-row__value">
                      {savedMatches.length}
                    </span>
                  </div>
                  <div className="m-profile-row">
                    <span className="m-profile-row__title">Saved stages</span>
                    <span className="m-profile-row__value">
                      {savedStagesList.length}
                    </span>
                  </div>
                  <div className="m-profile-row">
                    <span className="m-profile-row__title">
                      Recent searches
                    </span>
                    <span className="m-profile-row__value">
                      {recentSearches.length}
                    </span>
                  </div>
                  {recentSearches.length > 0 && (
                    <button
                      type="button"
                      className="m-btn-outline"
                      onClick={clearRecentSearches}
                    >
                      <Trash2 size={15} />
                      Clear recent searches
                    </button>
                  )}
                </div>

                <div className="m-group-label">About</div>
                <div className="m-detail-card">
                  <div className="m-profile-row">
                    <span className="m-profile-row__title">
                      STAGE Nairobi
                    </span>
                    <span className="m-profile-row__value">v0.2.0</span>
                  </div>
                  <p className="m-profile-hint">
                    Route, stage, walking and operator details come from the
                    demo dataset for interface evaluation. Confirm on the ground
                    before boarding. Live vehicle tracking, payments and fares
                    are not part of STAGE.
                  </p>
                  <ServiceAlertCard
                    tone="warning"
                    icon={<Shield size={15} />}
                  >
                    Fares are not shown because no reliable fare source is
                    connected.
                  </ServiceAlertCard>
                </div>
                </div>
              </div>
            )}

            {/* 5. JOURNEY TRACKING — map top, overlapping sheet, vertical timeline */}
            {viewMode === 'stage-details' && activeMatch && (
              <MobileJourneyTracking
                match={activeMatch}
                isDarkTheme={resolvedMode === 'dark'}
                isGpsActive={isGpsActive}
                userCoords={userGpsCoords}
                saved={isRouteSaved(activeMatch.route.id)}
                onToggleSave={() => onToggleSaveRoute(activeMatch.route.id)}
                onBack={() =>
                  go(
                    prevMode === 'stage-details' || prevMode === 'walking-nav'
                      ? 'overview'
                      : prevMode
                  )
                }
                onStartWalkingNav={() => startWalkToStage(activeMatch)}
              />
            )}
          </motion.div>
        </AnimatePresence>

      </main>

      {/* 6. MAP & WALKING NAVIGATION VIEW (Rendered outside .m-tab-view so ancestor transforms never break position: fixed) */}
      {viewMode === 'walking-nav' && activeMatch && (
        <MobileWebMapScreen
          selectedMatch={activeMatch}
          userCoords={userGpsCoords}
          isDarkTheme={resolvedMode === 'dark'}
          onBack={() => go('stage-details')}
          onRequestLocation={onRequestGps}
          onChangeOrigin={() => setShowOriginPicker(true)}
          onSelectStageById={onSelectStageOnRadar}
          onOpenSettings={onOpenSettings}
          permissionBlocked={permissionBlocked}
          locationStatus={locationStatus}
          locationMessage={locationMessage ?? gpsError ?? undefined}
          onTransportModeSelected={handleTransportModeSelected}
          onNavigationStarted={handleNavigationStarted}
          onNavigationEnded={handleNavigationEnded}
        />
      )}

      {/* Fixed Bottom Navigation Bar (Home, Search, Routes, Saved — hidden on map/tracking) */}
      {viewMode !== 'walking-nav' && viewMode !== 'stage-details' && (
        <FloatingBottomNavigation
          items={navItems.map((item) => ({
            id: item.id,
            label: item.label,
            icon: item.icon,
            active: item.matches.includes(viewMode),
            badgeCount: item.badgeCount,
            onSelect: () => go(item.id),
          }))}
        />
      )}

      {/* Origin Picker Modal Sheet (matches apps/mobile/src/components/OriginPicker.tsx) */}
      {showOriginPicker && (
        <div
          className="m-modal-backdrop"
          onClick={() => setShowOriginPicker(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Select starting location"
          data-no-tab-swipe="true"
        >
          <div
            className="m-origin-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="m-origin-sheet__grab" />
            <div className="m-origin-sheet__title">Start from</div>

            <div className="m-origin-sheet__list">
              <button
                type="button"
                className="m-origin-row"
                onClick={() => {
                  onRequestGps();
                  setShowOriginPicker(false);
                }}
              >
                {isGpsLoading ? (
                  <Loader2
                    size={18}
                    color="var(--stage-accent-electric)"
                    className="m-spin"
                  />
                ) : (
                  <Crosshair size={18} color="var(--stage-accent-electric)" />
                )}
                <div style={{ flex: 1 }}>
                  <div className="m-origin-row__name">My location</div>
                  {gpsError && (
                    <div
                      className="m-origin-row__sub"
                      style={{ color: 'var(--stage-amber)' }}
                    >
                      {gpsError}
                    </div>
                  )}
                </div>
                {isGpsActive && (
                  <Check size={18} color="var(--stage-accent-electric)" />
                )}
              </button>

              {permissionBlocked && onOpenSettings && (
                <button
                  type="button"
                  onClick={() => {
                    setShowOriginPicker(false);
                    onOpenSettings();
                  }}
                  style={{
                    padding: '10px 4px 10px 30px',
                    textAlign: 'left',
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: 'var(--stage-accent-electric)',
                  }}
                >
                  Open location settings help
                </button>
              )}

              {NAIROBI_CBD_ORIGINS.map((o) => {
                const active = !isGpsActive && o.id === selectedOriginId;
                return (
                  <button
                    key={o.id}
                    type="button"
                    className="m-origin-row"
                    onClick={() => {
                      onClearGps();
                      onSelectOrigin(o.id);
                      setShowOriginPicker(false);
                    }}
                  >
                    <MapPin size={18} color="var(--stage-ink-secondary)" />
                    <div style={{ flex: 1 }}>
                      <div className="m-origin-row__name">{o.name}</div>
                      <div className="m-origin-row__sub">{o.streetContext}</div>
                    </div>
                    {active && (
                      <Check size={18} color="var(--stage-accent-electric)" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Browser Location Permission Help Modal */}
      {permissionHelpVisible && (
        <div
          className="m-modal-backdrop"
          onClick={onClosePermissionHelp}
          role="dialog"
          aria-modal="true"
          aria-label="How to enable browser location permission"
          data-no-tab-swipe="true"
        >
          <div
            className="m-origin-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="m-origin-sheet__grab" />
            <div className="m-origin-sheet__title">Enable Location Access</div>
            <p
              style={{
                fontSize: 13.5,
                lineHeight: '19px',
                color: 'var(--stage-ink-secondary)',
              }}
            >
              Browser security prevents web apps from opening device settings
              directly. To enable live GPS in STAGE:
            </p>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                fontSize: 13,
                lineHeight: '18px',
                color: 'var(--stage-ink-primary)',
                padding: '8px 0',
              }}
            >
              <div>
                <strong>iPhone Safari:</strong> Tap the <strong>aA</strong> or{' '}
                <strong>Website Settings</strong> icon in the address bar →{' '}
                <strong>Location</strong> → <strong>Allow</strong>, or check{' '}
                <em>Settings → Privacy &amp; Security → Location Services → Safari Websites</em>.
              </div>
              <div>
                <strong>Android Chrome:</strong> Tap the{' '}
                <strong>Lock / Tune</strong> icon next to the URL →{' '}
                <strong>Permissions</strong> → <strong>Location</strong> →{' '}
                <strong>Allow</strong>.
              </div>
            </div>
            <button
              type="button"
              className="m-btn-solid"
              onClick={() => {
                onClosePermissionHelp?.();
                onRequestGps();
              }}
            >
              Retry Location
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
