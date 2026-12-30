import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from 'framer-motion';
import {
  Bookmark,
  Bus,
  Compass,
  LayoutDashboard,
  MapPin,
  Moon,
  Search,
  Sun,
  User,
} from './components/icons';
import {
  getOriginById,
  NAIROBI_CBD_ORIGINS,
  parseStringArray,
  parseThemePreference,
  resolveThemePreference,
  SearchMatchResult,
  searchRoutesAndStages,
  StageViewMode,
  ThemePreference,
  VehicleType,
} from '@stage/shared';
import { webAnalytics } from './analytics/client';
import { StageLogo } from './components/StageLogo';
import { DestinationSearchConsole } from './components/DestinationSearchConsole';
import { RouteResultsList } from './components/RouteResultsList';
import { StageDetailsPanel } from './components/StageDetailsPanel';
import { WalkingNavigationView } from './components/WalkingNavigationView';
import { WebLandingScreen } from './components/WebLandingScreen';
import { OsrmStreetMap } from './components/OsrmStreetMap';
import { MobileWebExperience } from './components/MobileWebExperience';
import { WebStagesView } from './components/WebStagesView';
import { WebProfileView } from './components/WebProfileView';
import { useWebUserLocation } from './hooks/useWebUserLocation';

const StageBeacon3D = React.lazy(() =>
  import('./components/StageBeacon3D').then((m) => ({
    default: m.StageBeacon3D,
  }))
);

const SAVED_ROUTES_KEY = 'stage.mobile.savedRoutes.v1';
const SAVED_STAGES_KEY = 'stage.mobile.savedStages.v1';
const THEME_STORAGE_KEY = 'stage.web.theme.v2';
const LEGACY_THEME_STORAGE_KEY = 'stage.web.theme.v1';

function loadInitialSavedRoutes(): string[] {
  try {
    return parseStringArray(window.localStorage.getItem(SAVED_ROUTES_KEY));
  } catch {
    return [];
  }
}

function loadInitialSavedStages(): string[] {
  try {
    return parseStringArray(window.localStorage.getItem(SAVED_STAGES_KEY));
  } catch {
    return [];
  }
}

function loadInitialThemePreference(): ThemePreference {
  try {
    const stored =
      window.localStorage.getItem(THEME_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    return stored ? parseThemePreference(stored) : 'system';
  } catch {
    return 'system';
  }
}

function getSystemScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

const VIEW_MODES: Array<{
  id: StageViewMode;
  label: string;
  icon: React.ReactNode;
  matches: StageViewMode[];
}> = [
  {
    id: 'overview',
    label: 'Home',
    icon: <LayoutDashboard size={14} />,
    matches: ['overview'],
  },
  {
    id: 'search',
    label: 'Plan Stage',
    icon: <Search size={14} />,
    matches: ['search'],
  },
  {
    id: 'nearby',
    label: 'Stages',
    icon: <MapPin size={14} />,
    matches: ['nearby', 'results'],
  },
  {
    id: 'saved',
    label: 'Saved',
    icon: <Bookmark size={14} />,
    matches: ['saved'],
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: <User size={14} />,
    matches: ['profile'],
  },
];

export const App: React.FC = () => {
  useEffect(() => {
    webAnalytics.track({ event_type: 'app_open' });
  }, []);

  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [query, setQuery] = useState<string>('');
  const [selectedOriginId, setSelectedOriginId] = useState<string>(
    NAIROBI_CBD_ORIGINS[0].id
  );
  const [vehicleFilter, setVehicleFilter] = useState<VehicleType | 'ALL'>(
    'ALL'
  );
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<StageViewMode>('overview');
  // State for collapsing map info panel
  const [mapInfoCollapsed] = useState<boolean>(false);
  const [rightPanelTab, setRightPanelTab] = useState<
    'stage-details' | 'walking-nav'
  >('walking-nav');
  const [themePreference, setThemePreference] = useState<ThemePreference>(
    loadInitialThemePreference
  );
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(
    getSystemScheme
  );
  const resolvedMode = resolveThemePreference(themePreference, systemScheme);
  const surfaceTheme: 'daylight' | 'night' =
    resolvedMode === 'dark' ? 'night' : 'daylight';
  const {
    status: locationStatus,
    coordinates: userGpsCoords,
    statusMessage: locationMessage,
    permissionBlocked,
    permissionHelpVisible,
    requestCurrentLocation,
    clearCurrentLocation: handleClearGps,
    openSystemSettings,
    closePermissionHelp,
  } = useWebUserLocation();
  const isGpsLoading = locationStatus === 'loading';
  const gpsError =
    locationStatus === 'denied' ||
    locationStatus === 'disabled' ||
    locationStatus === 'error'
      ? locationMessage
      : null;
  const handleRequestBrowserGps = useCallback(() => {
    void requestCurrentLocation();
  }, [requestCurrentLocation]);

  const [savedRouteIds, setSavedRouteIds] = useState<string[]>(
    loadInitialSavedRoutes
  );
  const [savedStageCount, setSavedStageCount] = useState<number>(
    () => loadInitialSavedStages().length
  );
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 768px)').matches
      : false
  );

  const shouldReduceMotion = useReducedMotion();
  const isPoppingHistoryRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 768px)');
    const handler = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Browser History Synchronization for Back/Forward navigation across tabs & screens
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialState = {
      stageApp: true,
      showLanding,
      viewMode,
      selectedRouteId,
    };
    window.history.replaceState(initialState, '');

    const onPopState = (event: PopStateEvent) => {
      const state = event.state;
      if (state && state.stageApp) {
        isPoppingHistoryRef.current = true;
        if (typeof state.showLanding === 'boolean') {
          setShowLanding(state.showLanding);
        }
        if (state.viewMode) {
          setViewMode(state.viewMode as StageViewMode);
        }
        if (
          typeof state.selectedRouteId === 'string' ||
          state.selectedRouteId === null
        ) {
          setSelectedRouteId(state.selectedRouteId);
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isPoppingHistoryRef.current) {
      isPoppingHistoryRef.current = false;
      return;
    }
    const cur = window.history.state;
    if (
      cur &&
      cur.stageApp &&
      cur.showLanding === showLanding &&
      cur.viewMode === viewMode &&
      cur.selectedRouteId === selectedRouteId
    ) {
      return;
    }
    window.history.pushState(
      {
        stageApp: true,
        showLanding,
        viewMode,
        selectedRouteId,
      },
      ''
    );
  }, [showLanding, viewMode, selectedRouteId]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) =>
      setSystemScheme(e.matches ? 'dark' : 'light');
    setSystemScheme(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    document.documentElement.setAttribute(
      'data-theme',
      resolvedMode === 'dark' ? 'night' : 'daylight'
    );
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    } catch {
      // ignore storage errors
    }
  }, [resolvedMode, themePreference]);

  // Keep saved stage count in sync when storage changes from the mobile web experience.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => setSavedStageCount(loadInitialSavedStages().length);
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setThemePreference(resolvedMode === 'dark' ? 'light' : 'dark');
  }, [resolvedMode]);

  const isRouteSaved = useCallback(
    (routeId: string) => savedRouteIds.includes(routeId),
    [savedRouteIds]
  );

  const toggleSaveRoute = useCallback((routeId: string) => {
    setSavedRouteIds((prev) => {
      const next = prev.includes(routeId)
        ? prev.filter((id) => id !== routeId)
        : [...prev, routeId];
      try {
        window.localStorage.setItem(SAVED_ROUTES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const searchResults = useMemo(() => {
    return searchRoutesAndStages(
      query,
      selectedOriginId,
      vehicleFilter,
      userGpsCoords
    );
  }, [query, selectedOriginId, vehicleFilter, userGpsCoords]);

  const allRoutesFromOrigin = useMemo(() => {
    return searchRoutesAndStages('', selectedOriginId, 'ALL', userGpsCoords);
  }, [selectedOriginId, userGpsCoords]);

  const activeMatch: SearchMatchResult = useMemo(() => {
    if (selectedRouteId) {
      const inFiltered = searchResults.find(
        (r) => r.route.id === selectedRouteId
      );
      if (inFiltered) return inFiltered;
      const inAll = allRoutesFromOrigin.find(
        (r) => r.route.id === selectedRouteId
      );
      if (inAll) return inAll;
    }
    if (searchResults.length > 0) return searchResults[0];
    return allRoutesFromOrigin[0];
  }, [searchResults, selectedRouteId, allRoutesFromOrigin]);

  const analyticsOriginId = userGpsCoords ? 'origin-gps' : selectedOriginId;
  const origin = getOriginById(selectedOriginId);

  const trackDirectionsRequested = useCallback(
    (match: SearchMatchResult) => {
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
    },
    [analyticsOriginId]
  );

  const handleSelectRoute = (match: SearchMatchResult) => {
    setSelectedRouteId(match.route.id);
    webAnalytics.track({
      event_type: 'stage_selected',
      route_id: match.route.id,
      stage_id: match.stage.id,
      metadata: { origin_id: analyticsOriginId },
    });
  };

  const handleInspectStage = (match: SearchMatchResult) => {
    setSelectedRouteId(match.route.id);
    webAnalytics.track({
      event_type: 'stage_selected',
      route_id: match.route.id,
      stage_id: match.stage.id,
      metadata: { origin_id: analyticsOriginId },
    });
    setRightPanelTab('stage-details');
    if (viewMode !== 'overview') {
      setViewMode('stage-details');
    }
  };

  const handleStartWalking = (match: SearchMatchResult) => {
    setSelectedRouteId(match.route.id);
    trackDirectionsRequested(match);
    setRightPanelTab('walking-nav');
    if (viewMode !== 'overview') {
      setViewMode('walking-nav');
    }
  };

  const handleSelectStageOnRadar = (stageId: string) => {
    const matchForStage = allRoutesFromOrigin.find(
      (m) => m.stage.id === stageId
    );
    if (matchForStage) {
      setSelectedRouteId(matchForStage.route.id);
      webAnalytics.track({
        event_type: 'stage_selected',
        route_id: matchForStage.route.id,
        stage_id: matchForStage.stage.id,
        metadata: { origin_id: analyticsOriginId },
      });
    }
  };

  const savedMatches = useMemo(
    () => allRoutesFromOrigin.filter((m) => savedRouteIds.includes(m.route.id)),
    [allRoutesFromOrigin, savedRouteIds]
  );

  if (showLanding) {
    return (
      <WebLandingScreen
        surfaceTheme={surfaceTheme}
        onEnterApp={() => setShowLanding(false)}
      />
    );
  }

  if (isMobileViewport) {
    return (
      <MobileWebExperience
        query={query}
        onQueryChange={setQuery}
        selectedOriginId={selectedOriginId}
        onSelectOrigin={setSelectedOriginId}
        vehicleFilter={vehicleFilter}
        onSelectVehicleFilter={setVehicleFilter}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        surfaceTheme={surfaceTheme}
        resolvedMode={resolvedMode}
        themePreference={themePreference}
        onChangeThemePreference={setThemePreference}
        onToggleTheme={toggleTheme}
        userGpsCoords={userGpsCoords}
        isGpsLoading={isGpsLoading}
        gpsError={gpsError}
        locationStatus={locationStatus}
        locationMessage={locationMessage}
        permissionBlocked={permissionBlocked}
        permissionHelpVisible={permissionHelpVisible}
        onOpenSettings={openSystemSettings}
        onClosePermissionHelp={closePermissionHelp}
        onRequestGps={handleRequestBrowserGps}
        onClearGps={handleClearGps}
        searchResults={searchResults}
        allRoutesFromOrigin={allRoutesFromOrigin}
        activeMatch={activeMatch}
        selectedRouteId={selectedRouteId}
        onSelectRouteId={setSelectedRouteId}
        onSelectStageOnRadar={handleSelectStageOnRadar}
        savedRouteIds={savedRouteIds}
        isRouteSaved={isRouteSaved}
        onToggleSaveRoute={toggleSaveRoute}
      />
    );
  }

  return (
    <div className="stage-shell stage-desktop-shell">
      <header className="stage-topbar">
        <div className="stage-topbar__inner">
          <div className="stage-topbar__left">
            <StageLogo onClick={() => setViewMode('overview')} />
            <span className="stage-topbar__city-tag">
              <span className="stage-topbar__pulse" />
              Nairobi CBD · OSRM Live
            </span>
          </div>

          <LayoutGroup>
            <nav
              className="stage-flow-tabs"
              aria-label="STAGE Core Experience Screens"
            >
              {VIEW_MODES.map((tab) => {
                const isActive = tab.matches.includes(viewMode);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`stage-flow-tab ${
                      isActive ? 'stage-flow-tab--active' : ''
                    }`}
                    onClick={() => setViewMode(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeViewTab"
                        className="stage-flow-tab__bg"
                        transition={{
                          type: 'spring',
                          stiffness: 450,
                          damping: 34,
                        }}
                      />
                    )}
                    <span className="stage-flow-tab__label">
                      {tab.icon}
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </LayoutGroup>

          <div className="stage-topbar__actions">
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={() => setShowLanding(true)}
              aria-label="Replay startup animation"
            >
              <Bus size={14} color="var(--stage-accent-electric, #1ED777)" />
              Intro
            </button>
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${
                resolvedMode === 'dark' ? 'light' : 'dark'
              } theme`}
            >
              {resolvedMode === 'dark' ? (
                <>
                  <Sun size={14} />
                  Light
                </>
              ) : (
                <>
                  <Moon size={14} />
                  Dark
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="stage-main">
        <AnimatePresence mode="wait">
          {viewMode === 'overview' && (
            <motion.div
              key="overview"
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: 0.18 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-lg)',
              }}
            >
              <DestinationSearchConsole
                query={query}
                onQueryChange={setQuery}
                selectedOriginId={selectedOriginId}
                onSelectOrigin={setSelectedOriginId}
                vehicleFilter={vehicleFilter}
                onSelectVehicleFilter={setVehicleFilter}
                totalResultsCount={searchResults.length}
                userGpsCoords={userGpsCoords}
                onRequestGps={handleRequestBrowserGps}
                onClearGps={handleClearGps}
              />

              <div className="stage-workspace-grid">
                <div className="stage-column-primary">
                  <RouteResultsList
                    results={searchResults}
                    selectedRouteId={selectedRouteId}
                    onSelectRoute={handleSelectRoute}
                    onInspectStage={handleInspectStage}
                    onStartWalking={handleStartWalking}
                    isRouteSaved={isRouteSaved}
                    onToggleSaveRoute={toggleSaveRoute}
                    onResetSearch={() => {
                      setQuery('');
                      setVehicleFilter('ALL');
                    }}
                  />
                </div>

                <aside
                  className="stage-column-secondary"
                  aria-label="OSRM Street Map and Stage Navigation"
                >


                  <OsrmStreetMap
                    origin={activeMatch.origin}
                    selectedStage={activeMatch.stage}
                    walking={activeMatch.walking}
                    onSelectStageById={handleSelectStageOnRadar}
                    onRequestLiveGps={handleRequestBrowserGps}
                    isLiveGpsActive={Boolean(userGpsCoords)}
                    collapsedInfo={mapInfoCollapsed}
                  />

                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      backgroundColor: 'var(--stage-surface-secondary)',
                      padding: 5,
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--stage-border-subtle)',
                    }}
                    role="tablist"
                    aria-label="Walking directions or stage detail view"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={rightPanelTab === 'walking-nav'}
                      className="btn-stage-secondary"
                      style={{
                        flex: 1,
                        justifyContent: 'center',
                        backgroundColor:
                          rightPanelTab === 'walking-nav'
                            ? 'var(--stage-ink-primary)'
                            : 'transparent',
                        color:
                          rightPanelTab === 'walking-nav'
                            ? 'var(--stage-surface-primary)'
                            : 'var(--stage-ink-primary)',
                        border: 'none',
                      }}
                      onClick={() => setRightPanelTab('walking-nav')}
                    >
                      <Compass size={14} />
                      OSRM Walk ({activeMatch.walking.estimatedMinutes}m)
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={rightPanelTab === 'stage-details'}
                      className="btn-stage-secondary"
                      style={{
                        flex: 1,
                        justifyContent: 'center',
                        backgroundColor:
                          rightPanelTab === 'stage-details'
                            ? 'var(--stage-ink-primary)'
                            : 'transparent',
                        color:
                          rightPanelTab === 'stage-details'
                            ? 'var(--stage-surface-primary)'
                            : 'var(--stage-ink-primary)',
                        border: 'none',
                      }}
                      onClick={() => setRightPanelTab('stage-details')}
                    >
                      <MapPin size={14} />
                      Stage Bay Details
                    </button>
                  </div>

                  {rightPanelTab === 'stage-details' ? (
                    <StageDetailsPanel
                      selectedMatch={activeMatch}
                      onStartWalkingNav={() => {
                        trackDirectionsRequested(activeMatch);
                        setRightPanelTab('walking-nav');
                      }}
                    />
                  ) : (
                    <WalkingNavigationView selectedMatch={activeMatch} />
                  )}
                </aside>
              </div>
            </motion.div>
          )}

          {viewMode === 'search' && (
            <motion.div
              key="search"
              className="stage-focused-container"
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <DestinationSearchConsole
                query={query}
                onQueryChange={setQuery}
                selectedOriginId={selectedOriginId}
                onSelectOrigin={setSelectedOriginId}
                vehicleFilter={vehicleFilter}
                onSelectVehicleFilter={setVehicleFilter}
                totalResultsCount={searchResults.length}
                userGpsCoords={userGpsCoords}
                onRequestGps={handleRequestBrowserGps}
                onClearGps={handleClearGps}
              />
              <RouteResultsList
                results={searchResults}
                selectedRouteId={selectedRouteId}
                onSelectRoute={handleSelectRoute}
                onInspectStage={handleInspectStage}
                isRouteSaved={isRouteSaved}
                onToggleSaveRoute={toggleSaveRoute}
                onStartWalking={(match) => {
                  setSelectedRouteId(match.route.id);
                  trackDirectionsRequested(match);
                  setViewMode('walking-nav');
                }}
                onResetSearch={() => {
                  setQuery('');
                  setVehicleFilter('ALL');
                }}
              />
            </motion.div>
          )}

          {viewMode === 'results' && (
            <motion.div
              key="results"
              className="stage-focused-container"
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <RouteResultsList
                results={searchResults}
                selectedRouteId={selectedRouteId}
                onSelectRoute={handleSelectRoute}
                onInspectStage={handleInspectStage}
                isRouteSaved={isRouteSaved}
                onToggleSaveRoute={toggleSaveRoute}
                onStartWalking={(match) => {
                  setSelectedRouteId(match.route.id);
                  trackDirectionsRequested(match);
                  setViewMode('walking-nav');
                }}
                onResetSearch={() => {
                  setQuery('');
                  setVehicleFilter('ALL');
                }}
              />
            </motion.div>
          )}

          {viewMode === 'saved' && (
            <motion.div
              key="saved"
              className="stage-focused-container"
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <RouteResultsList
                results={savedMatches}
                selectedRouteId={selectedRouteId}
                onSelectRoute={handleSelectRoute}
                onInspectStage={handleInspectStage}
                isRouteSaved={isRouteSaved}
                onToggleSaveRoute={toggleSaveRoute}
                onStartWalking={(match) => {
                  setSelectedRouteId(match.route.id);
                  trackDirectionsRequested(match);
                  setViewMode('walking-nav');
                }}
                onResetSearch={() => setViewMode('results')}
              />
            </motion.div>
          )}

          {viewMode === 'nearby' && (
            <motion.div
              key="nearby"
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <WebStagesView
                allRoutesFromOrigin={allRoutesFromOrigin}
                originName={origin?.name ?? 'Nairobi CBD'}
                selectedRouteId={selectedRouteId}
                onSelectRoute={handleSelectRoute}
                onInspectStage={handleInspectStage}
                onStartWalking={handleStartWalking}
                isGpsActive={Boolean(userGpsCoords)}
              />
            </motion.div>
          )}

          {viewMode === 'profile' && (
            <motion.div
              key="profile"
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <WebProfileView
                themePreference={themePreference}
                onChangeThemePreference={setThemePreference}
                resolvedMode={resolvedMode}
                isGpsActive={Boolean(userGpsCoords)}
                isGpsLoading={isGpsLoading}
                locationMessage={locationMessage}
                permissionBlocked={permissionBlocked}
                originName={origin?.name ?? 'Nairobi CBD'}
                savedRouteCount={savedRouteIds.length}
                savedStageCount={savedStageCount}
                onRequestGps={handleRequestBrowserGps}
                onClearGps={handleClearGps}
              />
            </motion.div>
          )}

          {viewMode === 'stage-details' && (
            <motion.div
              key="stage-details"
              className="stage-focused-container"
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Suspense fallback={null}>
                <StageBeacon3D
                  origin={activeMatch.origin}
                  selectedStage={activeMatch.stage}
                  walking={activeMatch.walking}
                  onSelectStageById={handleSelectStageOnRadar}
                />
              </Suspense>
              <StageDetailsPanel
                selectedMatch={activeMatch}
                onStartWalkingNav={() => {
                  trackDirectionsRequested(activeMatch);
                  setViewMode('walking-nav');
                }}
              />
            </motion.div>
          )}

          {viewMode === 'walking-nav' && (
            <motion.div
              key="walking-nav"
              className="stage-focused-container"
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >


              <OsrmStreetMap
                origin={activeMatch.origin}
                selectedStage={activeMatch.stage}
                walking={activeMatch.walking}
                onSelectStageById={handleSelectStageOnRadar}
                onRequestLiveGps={handleRequestBrowserGps}
                isLiveGpsActive={Boolean(userGpsCoords)}
                collapsedInfo={mapInfoCollapsed}
              />
              <WalkingNavigationView selectedMatch={activeMatch} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="stage-footer">
        <div className="stage-footer__inner">
          <span>
            <strong>STAGE</strong> — Nairobi Public Transport &amp; Boarding
            Stage Discovery (Powered by Project-OSRM)
          </span>
          <span>
            No registration required · Demo dataset for architectural &amp; UI
            validation
          </span>
        </div>
      </footer>
    </div>
  );
};
