import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  BackHandler,
  Linking,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Icon as StageIcon } from './icons';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  buildExternalMapsDirectionsUrl,
  calculateDistanceMeters,
  Coordinates,
  fetchMultiModeRoute,
  getOpenFreeMapStyleUrl,
  getTransportModeMeta,
  isValidCoordinates,
  MultiModeRouteResult,
  NAIROBI_DEMO_STAGES,
  ResolvedRouteOption,
  SearchMatchResult,
  STAGE_MAP_CONFIG,
  TRANSPORT_MODE_OPTIONS,
  TransportMode,
  TurnDirection,
} from '@stage/shared';
import { useStageTheme } from '../theme/themeContext';
import { RouteNumberBadge } from './MobileRouteCard';
import { PressableScale } from './Motion';
import { FONTS, GLASS, RADIUS, SHADOW } from '../theme/tokens';
import { GlassBackdrop } from './Glass';
import { formatWalkDistance } from '../utils/destinations';
import {
  cleanSpokenInstruction,
  useWalkingVoiceAssistant,
} from '../hooks/useWalkingVoiceAssistant';
import { buildMobileStageMapHtml } from '../utils/mobileMapHtml';

interface Props {
  selectedMatch: SearchMatchResult;
  /** Real device position, or null when GPS is not in use. */
  userCoords: Coordinates | null;
  onBack: () => void;
  onRequestLocation: () => void;
  onChangeOrigin: () => void;
  onOpenSettings?: () => void;
  permissionBlocked?: boolean;
  locationStatus?: string;
  locationMessage?: string;
  onTransportModeSelected?: (next: TransportMode, previous: TransportMode) => void;
  onNavigationStarted?: () => void;
  onNavigationEnded?: () => void;
}

export type SheetSnapState = 'collapsed' | 'intermediate' | 'expanded';

/** Re-route only after the user has moved this far from the last routed origin. */
const REROUTE_METERS = 40;

/** Compact collapsed card height showing essential summary, icon-only modes, and Start/End CTA. */
const COLLAPSED_HEIGHT = 202;

/** Crisp vector transport mode icons (Walk, Car, Motorcycle) with zero font-load latency. */
const TransportModeIcon: React.FC<{
  mode: TransportMode;
  color: string;
  size?: number;
}> = React.memo(({ mode, color, size = 19 }) => {
  if (mode === 'walking') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="13" cy="4.5" r="2" stroke={color} strokeWidth={2.1} />
        <Path
          d="M10 9.5L13 8.5L15.5 11.5L18 13M11.5 9L9.5 15L7 20.5M12.5 14L15.5 17L16.5 21"
          stroke={color}
          strokeWidth={2.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (mode === 'car') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M5 11L7 6.5C7.3 5.8 8 5.5 8.8 5.5H15.2C16 5.5 16.7 5.8 17 6.5L19 11M3.5 11H20.5V17.5C20.5 18.1 20.1 18.5 19.5 18.5H18.5C17.9 18.5 17.5 18.1 17.5 17.5V16.5H6.5V17.5C6.5 18.1 6.1 18.5 5.5 18.5H4.5C3.9 18.5 3.5 18.1 3.5 17.5V11Z"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx="7.5" cy="14" r="1.25" fill={color} />
        <Circle cx="16.5" cy="14" r="1.25" fill={color} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="5.5" cy="16.5" r="3" stroke={color} strokeWidth={2} />
      <Circle cx="18.5" cy="16.5" r="3" stroke={color} strokeWidth={2} />
      <Path
        d="M8.5 16.5H13L15.5 10.5H12.5L10.5 13H7.5L5.5 16.5M14 7.5H16.5L18.5 16.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

function getStepFeatherIcon(
  dir: TurnDirection
): React.ComponentProps<typeof StageIcon>['name'] {
  switch (dir) {
    case 'left':
      return 'corner-up-left';
    case 'right':
      return 'corner-up-right';
    case 'arrive':
      return 'flag';
    case 'start':
      return 'navigation';
    default:
      return 'arrow-up';
  }
}

function formatArrivalClockTime(durationSeconds: number): string {
  const arrival = new Date(Date.now() + durationSeconds * 1000);
  const hours = arrival.getHours();
  const mins = arrival.getMinutes();
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const mPadded = mins < 10 ? `0${mins}` : String(mins);
  return `${h12}:${mPadded} ${period}`;
}

export const MobileMapScreen: React.FC<Props> = ({
  selectedMatch,
  userCoords,
  onBack,
  onRequestLocation,
  onChangeOrigin,
  onOpenSettings,
  permissionBlocked,
  locationStatus,
  locationMessage,
  onTransportModeSelected,
  onNavigationStarted,
  onNavigationEnded,
}) => {
  const { theme, reduceMotion } = useStageTheme();
  const { height: windowHeight } = useWindowDimensions();
  const { route, stage, origin } = selectedMatch;
  const webRef = useRef<WebView>(null);

  // Measure actual container height inside safe-area bounds
  const [containerHeight, setContainerHeight] = useState(() =>
    Math.max(480, windowHeight - 48)
  );

  const [sheetState, setSheetState] = useState<SheetSnapState>('collapsed');
  const sheetStateRef = useRef<SheetSnapState>(sheetState);
  sheetStateRef.current = sheetState;

  const [transportMode, setTransportMode] = useState<TransportMode>('walking');
  const [routeResult, setRouteResult] = useState<MultiModeRouteResult | null>(
    null
  );
  const [selectedOptionIndex, setSelectedOptionIndex] = useState(0);
  const [routing, setRouting] = useState(true);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [useDark, setUseDark] = useState(theme.isDark);
  const [isNavigating, setIsNavigating] = useState(false);
  const [manualStepIndex, setManualStepIndex] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapKey, setMapKey] = useState(0);

  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const modeMeta = useMemo(
    () => getTransportModeMeta(transportMode),
    [transportMode]
  );

  const activeRouteOption: ResolvedRouteOption | null = useMemo(() => {
    if (!routeResult || routeResult.routes.length === 0) return null;
    return (
      routeResult.routes[selectedOptionIndex] ?? routeResult.quickestRoute
    );
  }, [routeResult, selectedOptionIndex]);

  const {
    isSpeaking,
    latestInstruction,
    activeStepNumber,
    stopSpeech,
    replayLastInstruction,
    announceStep,
  } = useWalkingVoiceAssistant({
    enabled: voiceEnabled,
    userCoords,
    stage,
    origin,
    routeNumber: route.routeNumber,
    destinationName: route.destinationName,
    osrm: activeRouteOption,
    routing,
    transportMode,
    isNavigating,
  });

  const handleToggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeech();
      }
      return next;
    });
  }, [stopSpeech]);

  useEffect(() => setUseDark(theme.isDark), [theme.isDark]);

  // The start point is either the real GPS fix or the chosen CBD landmark.
  const startCoords: Coordinates | null = useMemo(() => {
    if (userCoords && isValidCoordinates(userCoords)) return userCoords;
    if (isValidCoordinates(origin.coordinates)) return origin.coordinates;
    return null;
  }, [userCoords, origin.coordinates]);
  const usingGps = Boolean(userCoords && isValidCoordinates(userCoords));
  const startLabel = usingGps ? 'Your location' : origin.shortName;

  // ---- Multi-Mode Route Calculation -------------------------------------
  const routedFromRef = useRef<Coordinates | null>(null);
  const routedStageRef = useRef<string | null>(null);
  const routedModeRef = useRef<TransportMode | null>(null);

  useEffect(() => {
    if (!startCoords) {
      setRouting(false);
      setRouteError(
        'No valid starting point. Choose where you are starting from.'
      );
      return;
    }
    const moved = routedFromRef.current
      ? calculateDistanceMeters(routedFromRef.current, startCoords)
      : Infinity;
    const sameStage = routedStageRef.current === stage.id;
    const sameMode = routedModeRef.current === transportMode;

    if (
      routeResult &&
      sameStage &&
      sameMode &&
      moved < REROUTE_METERS &&
      retryTick === 0
    ) {
      return; // GPS jitter: keep the current route
    }

    let cancelled = false;
    setRouting(true);
    setRouteError(null);

    fetchMultiModeRoute(
      startCoords,
      stage.coordinates,
      stage.name,
      transportMode,
      {
        forceRefresh: retryTick > 0,
      }
    )
      .then((res) => {
        if (cancelled) return;
        routedFromRef.current = startCoords;
        routedStageRef.current = stage.id;
        routedModeRef.current = transportMode;
        setRouteResult(res);
        setSelectedOptionIndex(0);
        setManualStepIndex(0);
        setRouting(false);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setRouteResult(null);
        routedFromRef.current = null;
        setRouteError(
          e instanceof Error
            ? e.message
            : `${modeMeta.label} route could not be loaded.`
        );
        setRouting(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startCoords?.lat, startCoords?.lng, stage.id, transportMode, retryTick]);

  const handleSelectTransportMode = useCallback(
    (nextMode: TransportMode) => {
      if (nextMode === transportMode) return;
      onTransportModeSelected?.(nextMode, transportMode);
      setTransportMode(nextMode);
    },
    [transportMode, onTransportModeSelected]
  );

  const retry = useCallback(() => {
    setRetryTick((t) => t + 1);
  }, []);

  const minutes = activeRouteOption?.estimatedMinutes ?? null;
  const distLabel = activeRouteOption
    ? formatWalkDistance(activeRouteOption.totalDistanceMeters)
    : '';
  const etaLabel = useMemo(
    () =>
      activeRouteOption
        ? formatArrivalClockTime(activeRouteOption.estimatedDurationSeconds)
        : null,
    [activeRouteOption]
  );

  // Determine the currently highlighted step index (0-based)
  const steps = activeRouteOption?.steps ?? [];
  const currentStepIndex = useMemo(() => {
    if (steps.length === 0) return 0;
    if (isNavigating) {
      return Math.min(Math.max(0, manualStepIndex), steps.length - 1);
    }
    if (activeStepNumber !== null) {
      const idx = steps.findIndex((s) => s.stepNumber === activeStepNumber);
      if (idx !== -1) return idx;
    }
    return 0;
  }, [steps, isNavigating, manualStepIndex, activeStepNumber]);

  const currentStep = steps[currentStepIndex] ?? null;

  // Calculate navigation progress (0..100%) and remaining distance/time
  const navProgress = useMemo(() => {
    if (!activeRouteOption || steps.length === 0) {
      return {
        percent: 0,
        remainingMeters: activeRouteOption?.totalDistanceMeters ?? 0,
        remainingMinutes: activeRouteOption?.estimatedMinutes ?? 0,
      };
    }
    if (usingGps && userCoords) {
      const remDist = calculateDistanceMeters(userCoords, stage.coordinates);
      const total = Math.max(1, activeRouteOption.totalDistanceMeters);
      const pct = Math.min(
        100,
        Math.max(5, Math.round(((total - remDist) / total) * 100))
      );
      const ratio = remDist / total;
      const remMins = Math.max(
        1,
        Math.round(activeRouteOption.estimatedMinutes * Math.min(1, ratio))
      );
      return {
        percent: pct,
        remainingMeters: remDist,
        remainingMinutes: remMins,
      };
    }
    const completedSteps = currentStepIndex;
    const pct = Math.min(
      100,
      Math.max(
        8,
        Math.round(((completedSteps + 1) / Math.max(1, steps.length)) * 100)
      )
    );
    const remainingStepsSlice = steps.slice(currentStepIndex);
    const remMeters = remainingStepsSlice.reduce(
      (acc, s) => acc + s.distanceMeters,
      0
    );
    const remSecs = remainingStepsSlice.reduce(
      (acc, s) => acc + s.durationSeconds,
      0
    );
    return {
      percent: pct,
      remainingMeters: remMeters,
      remainingMinutes: Math.max(1, Math.round(remSecs / 60)),
    };
  }, [
    activeRouteOption,
    steps,
    usingGps,
    userCoords,
    stage.coordinates,
    currentStepIndex,
  ]);

  const displayInstruction = useMemo(() => {
    if (isNavigating && currentStep) {
      return cleanSpokenInstruction(
        currentStep.instruction,
        currentStep.instruction
      );
    }
    if (!latestInstruction) return null;
    const stageShort = stage.name
      .replace(/\s*\((?:Unverified\s+)?Demo\)/gi, '')
      .trim();
    return cleanSpokenInstruction(
      latestInstruction,
      `${modeMeta.actionVerb} toward ${stageShort}.`
    );
  }, [
    isNavigating,
    currentStep,
    latestInstruction,
    stage.name,
    modeMeta.actionVerb,
  ]);

  // ---- Map document: built once per stage/style; updates are injected ----
  const initialRef = useRef({ start: startCoords, label: startLabel });
  const html = useMemo(
    () =>
      buildMobileStageMapHtml({
        styleUrl: getOpenFreeMapStyleUrl(useDark ? 'dark' : 'liberty'),
        originCoords: initialRef.current.start,
        originLabel: initialRef.current.label,
        selectedStage: stage,
        allStages: NAIROBI_DEMO_STAGES,
        routeNumber: route.routeNumber,
        isDark: useDark,
      }),
    [useDark, stage, route.routeNumber, mapKey]
  );

  const apply = useCallback((msg: object) => {
    webRef.current?.injectJavaScript(
      `window.__stageApply && window.__stageApply(${JSON.stringify(msg)});true;`
    );
  }, []);

  // Sync primary route + quiet alternative routes to the MapLibre WebView
  useEffect(() => {
    if (!mapReady) return;
    const primaryLine = activeRouteOption
      ? activeRouteOption.polyline.map((c) => [c.lng, c.lat])
      : [];
    const altLines =
      routeResult && routeResult.routes.length > 1
        ? routeResult.routes
            .filter((_, idx) => idx !== selectedOptionIndex)
            .map((opt) => ({
              optionIndex: opt.optionIndex,
              coords: opt.polyline.map((c) => [c.lng, c.lat]),
            }))
        : [];
    const activeCoord =
      isNavigating && currentStep?.coordinates
        ? [currentStep.coordinates.lng, currentStep.coordinates.lat]
        : null;

    apply({
      type: 'route',
      line: primaryLine,
      altLines,
      activeStepCoord: activeCoord,
      sig: `${transportMode}-${selectedOptionIndex}-${stage.id}`,
      animateDraw: !reduceMotion,
      minutes: minutes ?? undefined,
      dist: distLabel,
      modeShort: modeMeta.shortLabel,
      bottomPad: 20,
      fit: !isNavigating,
    });
  }, [
    mapReady,
    activeRouteOption,
    routeResult,
    selectedOptionIndex,
    transportMode,
    stage.id,
    reduceMotion,
    minutes,
    distLabel,
    modeMeta.shortLabel,
    isNavigating,
    currentStep,
    apply,
  ]);

  // Sync active navigation step highlight on the map
  useEffect(() => {
    if (!mapReady) return;
    if (!isNavigating || !currentStep?.coordinates) {
      apply({ type: 'active-step', coord: null, pan: false });
      return;
    }
    apply({
      type: 'active-step',
      coord: [currentStep.coordinates.lng, currentStep.coordinates.lat],
      pan: false,
    });
  }, [mapReady, isNavigating, currentStep, apply]);

  useEffect(() => {
    if (!mapReady) return;
    apply({
      type: 'user',
      user: startCoords
        ? { lat: startCoords.lat, lng: startCoords.lng, label: startLabel }
        : null,
      fit: false,
    });
  }, [mapReady, startCoords, startLabel, apply]);

  const handleStartNavigation = useCallback(() => {
    if (!activeRouteOption) return;
    onNavigationStarted?.();
    setIsNavigating(true);
    setManualStepIndex(0);
    if (activeRouteOption.steps.length > 0) {
      announceStep(1);
    }
  }, [activeRouteOption, announceStep, onNavigationStarted]);

  const handleEndNavigation = useCallback(() => {
    onNavigationEnded?.();
    setIsNavigating(false);
    stopSpeech();
    if (mapReady) {
      apply({ type: 'active-step', coord: null, pan: false });
    }
  }, [apply, mapReady, stopSpeech, onNavigationEnded]);

  const handleSelectStep = useCallback(
    (idx: number) => {
      if (
        !activeRouteOption ||
        idx < 0 ||
        idx >= activeRouteOption.steps.length
      ) {
        return;
      }
      setManualStepIndex(idx);
      const step = activeRouteOption.steps[idx];
      if (step) {
        announceStep(step.stepNumber);
      }
    },
    [activeRouteOption, announceStep]
  );

  const openGoogle = async () => {
    try {
      await Linking.openURL(
        buildExternalMapsDirectionsUrl(
          startCoords ?? origin.coordinates,
          stage.coordinates,
          transportMode,
          stage.name
        )
      );
    } catch {
      Alert.alert(
        'External Maps unavailable',
        `${modeMeta.actionVerb} toward ${stage.name} (${stage.streetAddress}).`
      );
    }
  };

  const locationProblem =
    locationStatus === 'denied' ||
    locationStatus === 'disabled' ||
    locationStatus === 'error';

  const stageCleanName = stage.name.replace(' (Demo)', '');
  const isSheetExpanded = sheetState === 'expanded';

  // =========================================================================
  // SMARTRAVELLER-STYLE LAYOUT: Map on top, journey summary below
  // =========================================================================
  const mapHeight = Math.round(windowHeight * 0.42);

  return (
    <View
      style={{ flex: 1, backgroundColor: theme.background }}
      onLayout={(e) => {
        const h = Math.round(e.nativeEvent.layout.height);
        if (h > 240 && Math.abs(h - containerHeight) > 2) {
          setContainerHeight(h);
        }
      }}
    >
      {/* =========================================================================
          MAP SECTION — Top ~42% of screen
          ========================================================================= */}
      <View style={[styles.mapSection, { height: mapHeight, borderBottomColor: theme.borderSubtle }]}>
        {mapFailed ? (
          <View style={[styles.fail, { backgroundColor: theme.mapCanvas }]}>
            <StageIcon name="wifi-off" size={26} color={theme.textMuted} />
            <Text style={{ color: theme.textSecondary, textAlign: 'center' }}>
              The map could not load. Check your connection and try again.
            </Text>
            <Pressable
              onPress={() => {
                setMapFailed(false);
                setMapReady(false);
                setMapKey((k) => k + 1);
              }}
              style={[styles.retryBtn, { borderColor: theme.accentElectric }]}
              accessibilityRole="button"
            >
              <Text
                style={{
                  fontFamily: FONTS.bold,
                  color: theme.textPrimary,
                  fontWeight: '700',
                }}
              >
                Try again
              </Text>
            </Pressable>
          </View>
        ) : (
          <WebView
            ref={webRef}
            key={`${useDark ? 'dark' : 'light'}-${mapKey}`}
            originWhitelist={['*']}
            source={{ html }}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            bounces={false}
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: theme.mapCanvas,
            }}
            onLoadStart={() => setMapReady(false)}
            onError={() => setMapFailed(true)}
            onHttpError={() => setMapFailed(true)}
            onMessage={(e) => {
              const raw = e.nativeEvent.data;
              if (raw.includes('MAP_LOADED')) {
                setMapReady(true);
                return;
              }
              if (raw.includes('MAP_ERROR')) {
                setMapFailed(true);
                return;
              }
              try {
                const parsed = JSON.parse(raw);
                if (
                  parsed?.type === 'SELECT_ALT_ROUTE' &&
                  typeof parsed.optionIndex === 'number'
                ) {
                  setSelectedOptionIndex(parsed.optionIndex);
                }
              } catch {
                // ignore non-JSON messages
              }
            }}
          />
        )}

        {!mapFailed && !mapReady && (
          <View style={[styles.mapLoading, { backgroundColor: theme.mapCanvas }]} pointerEvents="none">
            <ActivityIndicator color={theme.accentElectric} />
          </View>
        )}

        {/* Map header overlay */}
        <View style={styles.mapHeader}>
          <Pressable onPress={onBack} hitSlop={10} accessibilityLabel="Back">
            <StageIcon name="arrow-left" size={20} color={theme.textPrimary} />
          </Pressable>
          <View style={styles.mapTitleWrap}>
            <Text style={[styles.mapTitle, { color: theme.textPrimary }]}>
              {route.destinationName}
            </Text>
            <Text style={[styles.mapSubtitle, { color: theme.textSecondary }]}>
              Board at {stageCleanName}
            </Text>
          </View>
          <View style={[styles.themeToggle, { backgroundColor: theme.surfaceSolidSecondary }]}>
            <StageIcon
              name={useDark ? 'sun' : 'moon'}
              size={18}
              color={theme.textPrimary}
            />
          </View>
        </View>

        {/* Active navigation banner over map */}
        {isNavigating && currentStep && (
          <View style={[styles.activeNavBanner, { backgroundColor: theme.surfaceSolid, borderColor: theme.accentBright }]}>
            <View style={[styles.turnIconBadge, { backgroundColor: theme.accentElectric }]}>
              <StageIcon
                name={getStepFeatherIcon(currentStep.turnDirection)}
                size={18}
                color={theme.textOnAccent}
              />
            </View>
            <View style={styles.navBannerText}>
              <Text style={[styles.navStepCounter, { color: theme.accentElectric }]}>
                STEP {currentStepIndex + 1} OF {steps.length}
              </Text>
              <Text style={[styles.navInstruction, { color: theme.textPrimary }]}>
                {cleanSpokenInstruction(
                  currentStep.instruction,
                  currentStep.instruction
                ).replace(/\.$/, '')}
              </Text>
              <Text style={[styles.navSub, { color: theme.textSecondary }]}>
                {formatWalkDistance(currentStep.distanceMeters)} ·{' '}
                {currentStep.landmarkCue || currentStep.streetName}
              </Text>
            </View>
            {isSpeaking && (
              <View style={[styles.speakingPill, { backgroundColor: 'rgba(43, 217, 133, 0.2)' }]}>
                <StageIcon name="volume-2" size={11} color={theme.accentElectric} />
                <Text style={[styles.speakingPillText, { color: theme.accentElectric }]}>
                  Speaking…
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* =========================================================================
          JOURNEY SUMMARY — Below map
          ========================================================================= */}
      <ScrollView
        contentContainerStyle={styles.summaryScroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Journey header with route badge */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeaderRow}>
            <RouteNumberBadge value={route.routeNumber} size={48} />
            <View style={styles.summaryInfo}>
              <Text style={[styles.summaryDestination, { color: theme.textPrimary }]}>
                {route.destinationName}
              </Text>
              <Text style={[styles.summaryRoute, { color: theme.textSecondary }]}>
                {origin.shortName} → {route.destinationName}
              </Text>
            </View>
            <View style={styles.summaryActions}>
              <Pressable
                onPress={onNavigationEnded}
                hitSlop={10}
                accessibilityLabel="Close"
              >
                <StageIcon name="x" size={18} color={theme.textSecondary} />
              </Pressable>
            </View>
          </View>

          {/* Journey stats row */}
          <View style={styles.statsRow}>
            <View style={[styles.stat, { backgroundColor: theme.surfaceSolidSecondary }]}>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>ARRIVAL</Text>
              <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                {etaLabel ?? '—'}
              </Text>
            </View>
            <View style={[styles.stat, { backgroundColor: theme.surfaceSolidSecondary }]}>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>DURATION</Text>
              <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                {minutes != null ? `${minutes} min` : '—'}
              </Text>
            </View>
            <View style={[styles.stat, { backgroundColor: theme.surfaceSolidSecondary }]}>
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>WALKING</Text>
              <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                {distLabel}
              </Text>
            </View>
          </View>

          {/* Progress bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressRow}>
              <Text style={[styles.progressLabel, { color: theme.textSecondary }]}>
                JOURNEY PROGRESS
              </Text>
              <Text style={[styles.progressPercent, { color: theme.accentElectric }]}>
                {navProgress.percent}%
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${navProgress.percent}%`, backgroundColor: theme.accentPrimary },
                ]}
              />
            </View>
            <View style={styles.progressMeta}>
              <Text style={[styles.progressMetaText, { color: theme.textSecondary }]}>
                {formatWalkDistance(navProgress.remainingMeters)} remaining (~{navProgress.remainingMinutes} min)
              </Text>
            </View>
          </View>
        </View>

        {/* =========================================================================
            VERTICAL JOURNEY TIMELINE
            ========================================================================= */}
        <View style={styles.timelineSection}>
          <Text style={[styles.timelineTitle, { color: theme.textPrimary }]}>
            Journey steps
          </Text>
          <View style={styles.timeline}>
            {steps.map((step, idx) => {
              const isActive = idx === currentStepIndex;
              const isCompleted = idx < currentStepIndex;
              return (
                <Pressable
                  key={step.stepNumber}
                  onPress={() => handleSelectStep(idx)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Step ${step.stepNumber}: ${step.instruction}`}
                >
                  <View style={[styles.timelineStep, { borderBottomColor: theme.borderSubtle }]}>
                    <View style={styles.stepConnector}>
                      {idx > 0 && (
                        <View style={[styles.stepLine, { backgroundColor: isCompleted ? theme.accentPrimary : theme.borderSubtle }]} />
                      )}
                    </View>
                    <View style={styles.stepContent}>
                      <View style={styles.stepMarkerRow}>
                        <View
                          style={[
                            styles.stepMarker,
                            {
                              backgroundColor: isActive
                                ? theme.accentPrimary
                                : isCompleted
                                  ? theme.accentPrimary
                                  : theme.surfaceSolidSecondary,
                              borderColor: isActive || isCompleted ? theme.accentPrimary : theme.borderSubtle,
                            },
                          ]}
                        >
                          <Text style={[styles.stepMarkerText, { color: isActive || isCompleted ? theme.textOnAccent : theme.textSecondary }]}>
                            {step.stepNumber}
                          </Text>
                        </View>
                        <View style={styles.stepInfo}>
                          <Text style={[styles.stepTitle, { color: isActive ? theme.accentPrimary : theme.textPrimary }]}>
                            {step.instruction}
                          </Text>
                          <Text style={[styles.stepCue, { color: theme.textSecondary }]}>
                            {step.landmarkCue} · {formatWalkDistance(step.distanceMeters)}
                          </Text>
                        </View>
                      </View>
                      {idx < steps.length - 1 && (
                        <View style={[styles.stepConnector, { flex: 1 }]}>
                          <View style={[styles.stepLine, { backgroundColor: theme.borderSubtle }]} />
                        </View>
                      )}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* =========================================================================
            BOARDING & ALIGHTING INFO
            ========================================================================= */}
        <View style={styles.detailsSection}>
          <View style={[styles.detailRow, { borderBottomColor: theme.borderSubtle }]}>
            <View style={[styles.detailIcon, { backgroundColor: theme.accentSoft }]}>
              <StageIcon name="map-pin" size={16} color={theme.accentPrimary} />
            </View>
            <View style={styles.detailText}>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>BOARDING STAGE</Text>
              <Text style={[styles.detailValue, { color: theme.textPrimary }]}>
                {stageCleanName}
              </Text>
              <Text style={[styles.detailSub, { color: theme.textSecondary }]}>
                {stage.streetAddress}
              </Text>
            </View>
          </View>
          <View style={[styles.detailRow, { borderBottomColor: theme.borderSubtle }]}>
            <View style={[styles.detailIcon, { backgroundColor: theme.surfaceSolidSecondary }]}>
              <StageIcon name="flag" size={16} color={theme.textSecondary} />
            </View>
            <View style={styles.detailText}>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>ALIGHTING</Text>
              <Text style={[styles.detailValue, { color: theme.textPrimary }]}>
                {route.destinationName}
              </Text>
            </View>
          </View>
          {route.popularStops.length > 1 && (
            <View style={[styles.detailRow, { borderBottomColor: theme.borderSubtle }]}>
              <View style={[styles.detailIcon, { backgroundColor: theme.surfaceSolidSecondary }]}>
                <StageIcon name="shuffle" size={16} color={theme.textSecondary} />
              </View>
              <View style={styles.detailText}>
                <Text style={[styles.detailLabel, { color: theme.textMuted }]}>TRANSFERS</Text>
                <Text style={[styles.detailValue, { color: theme.textPrimary }]}>
                  {Math.max(0, route.popularStops.length - 2)} intermediate stop(s)
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* =========================================================================
            ACTION BUTTONS
            ========================================================================= */}
        <View style={styles.actionSection}>
          <PressableScale
            onPress={handleStartNavigation}
            disabled={routing || !activeRouteOption}
            style={[
              styles.primaryButton,
              {
                backgroundColor: theme.accentPrimary,
                opacity: routing || !activeRouteOption ? 0.6 : 1,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Start navigation"
          >
            <StageIcon name="navigation" size={16} color={theme.textOnAccent} />
            <Text style={[styles.buttonLabel, { color: theme.textOnAccent }]}>
              {isNavigating ? 'End Navigation' : 'Start Navigation'}
            </Text>
          </PressableScale>
          <Pressable
            onPress={openGoogle}
            hitSlop={10}
            style={[styles.secondaryButton, { borderColor: theme.accentPrimary }]}
            accessibilityRole="button"
            accessibilityLabel="Open in Google Maps"
          >
            <StageIcon name="compass" size={16} color={theme.accentPrimary} />
            <Text style={[styles.buttonLabel, { color: theme.accentPrimary }]}>
              Open in Google Maps
            </Text>
          </Pressable>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  /* Map section */
  mapSection: {
    borderBottomWidth: 1,
    overflow: 'hidden',
  },
  mapHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    pointerEvents: 'box-none',
  },
  mapTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  mapTitle: {
    fontFamily: FONTS.bold,
    fontSize: 17,
    fontWeight: '700',
  },
  mapSubtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    marginTop: 2,
  },
  themeToggle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginLeft: 8,
  },
  /* Active navigation banner */
  activeNavBanner: {
    position: 'absolute',
    bottom: 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: 12,
    ...SHADOW.card,
  },
  turnIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBannerText: {
    flex: 1,
    minWidth: 0,
  },
  navStepCounter: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  navInstruction: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  navSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 1,
  },
  speakingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 12,
  },
  speakingPillText: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    fontWeight: '700',
  },
  /* Map loading */
  mapLoading: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fail: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginTop: 12,
  },
  /* Summary section */
  summaryScroll: {
    paddingBottom: 20,
  },
  summaryCard: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  summaryInfo: {
    flex: 1,
    minWidth: 0,
  },
  summaryDestination: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  summaryRoute: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    marginTop: 2,
  },
  summaryActions: {
    alignSelf: 'flex-start',
  },
  /* Stats row */
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  stat: {
    flex: 1,
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  statValue: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    fontWeight: '800',
  },
  /* Progress */
  progressContainer: {
    marginBottom: 20,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  progressPercent: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(128,128,128,0.2)',
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
  },
  progressMeta: {
    marginTop: 4,
    alignItems: 'center',
  },
  progressMetaText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  /* Timeline */
  timelineSection: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  timelineTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  timeline: {
    gap: 0,
  },
  timelineStep: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  stepConnector: {
    width: 2,
    alignSelf: 'center',
  },
  stepLine: {
    width: 2,
  },
  stepContent: {
    flex: 1,
    minWidth: 0,
  },
  stepMarkerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepMarker: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepMarkerText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '800',
  },
  stepInfo: {
    flex: 1,
    minWidth: 0,
  },
  stepTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  stepCue: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  /* Details */
  detailsSection: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  detailIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  detailText: {
    flex: 1,
    minWidth: 0,
  },
  detailLabel: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  detailValue: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    fontWeight: '600',
  },
  detailSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 1,
  },
  /* Action buttons */
  actionSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 10,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.xl,
    height: 56,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.xl,
    height: 56,
    borderWidth: 1,
  },
  buttonLabel: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    fontWeight: '800',
  },
});
