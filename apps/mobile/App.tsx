import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  ListRenderItemInfo,
  PanResponder,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import {
  AnalyticsTransportMode,
  getOriginById,
  NAIROBI_CBD_ORIGINS,
  NAIROBI_DEMO_STAGES,
  NAIROBI_DEMO_ROUTES,
  SearchMatchResult,
  searchRoutesAndStages,
  canonicalDestinationKey,
  StageViewMode,
  TransportMode,
} from '@stage/shared';
import { StageThemeProvider, useStageTheme } from './src/theme/themeContext';
import { useUserLocation } from './src/hooks/useUserLocation';
import { useSavedRoutes } from './src/hooks/useSavedRoutes';
import { useRecentActivity } from './src/hooks/useRecentActivity';
import { MobileLandingScreen } from './src/components/MobileLandingScreen';
import { MobileHomeScreen } from './src/components/MobileHomeScreen';
import { MobileSearchCard } from './src/components/MobileSearchCard';
import { MobileRouteCard } from './src/components/MobileRouteCard';
import { MobileStageDetailAndNav } from './src/components/MobileStageDetailAndNav';
import { MobileMapScreen } from './src/components/MobileMapScreen';
import { MobileSavedScreen } from './src/components/MobileSavedScreen';
import { MobileNearbyScreen } from './src/components/MobileNearbyScreen';
import { MobileProfileScreen } from './src/components/MobileProfileScreen';
import { BottomNavBar } from './src/components/BottomNavBar';
import { OriginPicker } from './src/components/OriginPicker';
import { SmartScreenHeader } from './src/components/SmartScreenHeader';
import { FONTS } from './src/theme/tokens';
import {
  GlassAmbient,
  GlassEdgeLight,
  GlassProvider,
} from './src/components/Glass';
import { mobileAnalytics } from './src/analytics/client';

const APP_VERSION = '0.2.0';

function toAnalyticsTransportMode(mode: TransportMode): AnalyticsTransportMode {
  return mode === 'car' ? 'driving' : mode;
}

function StageMobileShell() {
  useEffect(() => {
    mobileAnalytics.track({ event_type: 'app_open' });
  }, []);

  const {
    theme,
    preference: themePreference,
    setThemePreference,
    reduceMotion,
  } = useStageTheme();
  const insets = useSafeAreaInsets();

  const [showLanding, setShowLanding] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedOriginId, setSelectedOriginId] = useState(
    NAIROBI_CBD_ORIGINS[0].id
  );
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [selectedTransportMode, setSelectedTransportMode] =
    useState<TransportMode>('walking');
  const [activeMode, setActiveMode] = useState<StageViewMode>('overview');
  const [prevMode, setPrevMode] = useState<StageViewMode>('overview');

  const {
    status: locationStatus,
    coordinates: userCoords,
    statusMessage: locationMessage,
    permissionBlocked,
    requestCurrentLocation,
    clearCurrentLocation,
    openSystemSettings,
  } = useUserLocation();
  const [showOriginPicker, setShowOriginPicker] = useState(false);
  const routesListRef = useRef<FlatList<SearchMatchResult>>(null);
  const {
    savedRouteIds,
    savedStageIds,
    isRouteSaved,
    toggleSaveRoute,
    toggleSaveStage,
    clearAllSaved,
  } = useSavedRoutes();
  const {
    recentSearches,
    recentRouteIds,
    recordSearch,
    clearRecentSearches,
    recordRouteVisit,
  } = useRecentActivity();

  useEffect(() => {
    routesListRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [activeMode]);

  const go = useCallback(
    (next: StageViewMode) => {
      Keyboard.dismiss();
      setPrevMode(activeMode);
      setActiveMode(next);
    },
    [activeMode]
  );

  const results = useMemo(
    () => searchRoutesAndStages(query, selectedOriginId, 'ALL', userCoords),
    [query, selectedOriginId, userCoords]
  );
  const allMatches = useMemo(
    () => searchRoutesAndStages('', selectedOriginId, 'ALL', userCoords),
    [selectedOriginId, userCoords]
  );
  const nearbyMatches = useMemo(() => allMatches.slice(0, 3), [allMatches]);
  const activeMatch: SearchMatchResult =
    allMatches.find((m) => m.route.id === selectedRouteId) ?? allMatches[0];
  const savedMatches = useMemo(
    () => allMatches.filter((m) => savedRouteIds.includes(m.route.id)),
    [allMatches, savedRouteIds]
  );
  const savedStages = useMemo(
    () => NAIROBI_DEMO_STAGES.filter((s) => savedStageIds.includes(s.id)),
    [savedStageIds]
  );

  const isGpsActive = locationStatus === 'granted' && userCoords !== null;
  const analyticsOriginId = isGpsActive ? 'origin-gps' : selectedOriginId;
  const origin = getOriginById(selectedOriginId);

  const handleBack = useCallback(() => {
    if (showLanding) return false;
    Keyboard.dismiss();
    if (activeMode === 'walking-nav') {
      setActiveMode('stage-details');
      return true;
    }
    if (activeMode === 'stage-details') {
      setActiveMode(prevMode === 'stage-details' ? 'overview' : prevMode);
      return true;
    }
    if (activeMode !== 'overview') {
      setActiveMode('overview');
      return true;
    }
    return false;
  }, [showLanding, activeMode, prevMode]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      return handleBack();
    });
    return () => sub.remove();
  }, [handleBack]);

  const canGoBack = !showLanding && activeMode !== 'overview';

  // Scoped left-edge swipe gesture for returning to the previous screen
  const edgeSwipeResponder = useMemo(() => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        if (!canGoBack) return false;
        const startX = evt.nativeEvent.pageX - gestureState.dx;
        const startedAtEdge = startX <= 26;
        return (
          startedAtEdge &&
          gestureState.dx > 15 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
        );
      },
      onPanResponderRelease: (_, gestureState) => {
        if (
          gestureState.dx > 45 ||
          (gestureState.dx > 20 && gestureState.vx > 0.4)
        ) {
          handleBack();
        }
      },
    });
  }, [canGoBack, handleBack]);

  const openRoute = useCallback(
    (m: SearchMatchResult) => {
      setSelectedRouteId(m.route.id);
      recordRouteVisit(m.route.id);
      mobileAnalytics.track({
        event_type: 'stage_selected',
        route_id: m.route.id,
        stage_id: m.stage.id,
        metadata: { origin_id: analyticsOriginId },
      });
      go('stage-details');
    },
    [analyticsOriginId, go, recordRouteVisit]
  );

  const handleSelectDestination = useCallback(
    (name: string) => {
      setQuery(name);
      recordSearch(name);
      const destinationKey = canonicalDestinationKey(name);
      if (destinationKey) {
        mobileAnalytics.track({
          event_type: 'destination_search',
          destination_key: destinationKey,
          metadata: {
            origin_id: analyticsOriginId,
            source: 'popular_chip',
          },
        });
      }
      go('search');
    },
    [analyticsOriginId, go, recordSearch]
  );

  const handleSubmitSearch = useCallback(() => {
    if (query.trim().length >= 2) recordSearch(query);
    const destinationKey = canonicalDestinationKey(query);
    if (destinationKey) {
      mobileAnalytics.track({
        event_type: 'destination_search',
        destination_key: destinationKey,
        metadata: {
          origin_id: analyticsOriginId,
          source: 'submit',
          result_count: Math.min(results.length, 100),
        },
      });
    }
    go('search');
  }, [analyticsOriginId, go, query, recordSearch, results.length]);

  const handleOpenDirections = useCallback(() => {
    setSelectedTransportMode('walking');
    mobileAnalytics.track({
      event_type: 'directions_requested',
      route_id: activeMatch.route.id,
      stage_id: activeMatch.stage.id,
      transport_mode: 'walking',
      metadata: {
        origin_id: analyticsOriginId,
        distance_m: Math.min(
          100000,
          Math.max(0, Math.round(activeMatch.walking.totalDistanceMeters))
        ),
        duration_s: Math.min(
          86400,
          Math.max(0, Math.round(activeMatch.walking.estimatedMinutes * 60))
        ),
      },
    });
    go('walking-nav');
  }, [activeMatch, analyticsOriginId, go]);

  const handleTransportModeSelected = useCallback(
    (next: TransportMode, previous: TransportMode) => {
      setSelectedTransportMode(next);
      mobileAnalytics.track({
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
    mobileAnalytics.track({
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
    mobileAnalytics.track({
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

  const handleSeeAll = useCallback(() => {
    go('results');
  }, [go]);

  const handleGoHome = useCallback(() => {
    go('overview');
  }, [go]);

  const handleOpenNearby = useCallback(() => {
    go('nearby');
  }, [go]);

  const handleOpenSearch = useCallback(() => {
    go('search');
  }, [go]);

  const handleOpenOriginPicker = useCallback(() => {
    setShowOriginPicker(true);
  }, []);

  const handleCloseOriginPicker = useCallback(() => {
    setShowOriginPicker(false);
  }, []);

  const handleUseLocation = useCallback(async () => {
    const fix = await requestCurrentLocation();
    if (fix) setShowOriginPicker(false);
  }, [requestCurrentLocation]);

  const renderRouteItem = useCallback(
    ({ item }: ListRenderItemInfo<SearchMatchResult>) => (
      <View style={styles.routeItem}>
        <MobileRouteCard
          match={item}
          variant="result"
          selected={
            selectedRouteId !== null && item.route.id === selectedRouteId
          }
          onSelectMatch={openRoute}
          saved={isRouteSaved(item.route.id)}
          onToggleSaveRoute={toggleSaveRoute}
        />
      </View>
    ),
    [isRouteSaved, openRoute, selectedRouteId, toggleSaveRoute]
  );

  const keyExtractorRoute = useCallback(
    (item: SearchMatchResult) => item.route.id,
    []
  );

  const routesListHeader = useMemo(
    () => (
      <View style={styles.resultsHeader}>
        <SmartScreenHeader
          eyebrow="STAGE · ROUTES"
          title="All routes"
          subtitle={`${NAIROBI_DEMO_ROUTES.length} demo routes from ${
            isGpsActive ? 'your location' : origin.shortName
          } · estimated travel ranges, not live`}
          onBack={handleGoHome}
        />
        <View style={styles.resultsIntro}>
          <Text style={[styles.resultsTitle, { color: theme.textPrimary }]}>
            Suggested Routes
          </Text>
          <Text style={[styles.resultsSub, { color: theme.textSecondary }]}>
            Tap a route to preview the walking path, boarding stage and estimated timeline.
          </Text>
        </View>
      </View>
    ),
    [handleGoHome, isGpsActive, origin.shortName, theme.textPrimary, theme.textSecondary]
  );

  if (showLanding) {
    return <MobileLandingScreen onEnterApp={() => setShowLanding(false)} />;
  }

  const gpsProblem =
    locationStatus === 'denied' ||
    locationStatus === 'disabled' ||
    locationStatus === 'error'
      ? locationMessage
      : undefined;

  const picker = (
    <OriginPicker
      visible={showOriginPicker}
      onClose={handleCloseOriginPicker}
      selectedOriginId={selectedOriginId}
      usingGps={isGpsActive}
      gpsLoading={locationStatus === 'loading'}
      gpsProblem={gpsProblem}
      permissionBlocked={permissionBlocked}
      onOpenSettings={openSystemSettings}
      onUseGps={handleUseLocation}
      onSelectOrigin={(id) => {
        clearCurrentLocation();
        setSelectedOriginId(id);
        setShowOriginPicker(false);
      }}
    />
  );

  const barStyle = theme.isDark ? 'light-content' : 'dark-content';

  if (activeMode === 'walking-nav') {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        }}
      >
        <StatusBar barStyle={barStyle} backgroundColor={theme.background} />
        <MobileMapScreen
          selectedMatch={activeMatch}
          userCoords={userCoords}
          onBack={() => setActiveMode('stage-details')}
          locationStatus={locationStatus}
          locationMessage={locationMessage}
          permissionBlocked={permissionBlocked}
          onOpenSettings={openSystemSettings}
          onChangeOrigin={handleOpenOriginPicker}
          onRequestLocation={() => {
            requestCurrentLocation();
          }}
          onTransportModeSelected={handleTransportModeSelected}
          onNavigationStarted={handleNavigationStarted}
          onNavigationEnded={handleNavigationEnded}
        />
        {picker}
        {canGoBack && (
          <View
            {...edgeSwipeResponder.panHandlers}
            style={{
              position: 'absolute',
              top: insets.top,
              bottom: insets.bottom,
              left: 0,
              width: 24,
              zIndex: 9999,
            }}
          />
        )}
      </View>
    );
  }

  return (
    <GlassProvider
      style={{ flex: 1, backgroundColor: theme.background }}
      background={<GlassAmbient />}
    >
      <StatusBar
        barStyle={barStyle}
        backgroundColor="transparent"
        translucent
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {activeMode === 'results' && (
          <FlatList
            ref={routesListRef}
            style={{ flex: 1, backgroundColor: theme.background }}
            data={allMatches}
            keyExtractor={keyExtractorRoute}
            renderItem={renderRouteItem}
            ListHeaderComponent={routesListHeader}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingBottom: 118 + insets.bottom,
            }}
            initialNumToRender={5}
            maxToRenderPerBatch={5}
            windowSize={5}
            removeClippedSubviews={Platform.OS === 'android'}
          />
        )}

        {activeMode === 'overview' && (
          <MobileHomeScreen
            query={query}
            onQueryChange={setQuery}
            onSubmitSearch={handleSubmitSearch}
            allMatches={allMatches}
            isGpsActive={isGpsActive}
            isGpsLoading={locationStatus === 'loading'}
            gpsMessage={locationMessage}
            gpsFailed={
              locationStatus === 'denied' ||
              locationStatus === 'disabled' ||
              locationStatus === 'error'
            }
            onOpenOriginPicker={handleOpenOriginPicker}
            originName={origin.name}
            originShortName={origin.shortName}
            recentSearches={recentSearches}
            onClearRecentSearches={clearRecentSearches}
            onSelectDestination={handleSelectDestination}
          />
        )}

        {activeMode === 'search' && (
          <MobileSearchCard
            query={query}
            onQueryChange={setQuery}
            results={results}
            selectedOriginId={selectedOriginId}
            onSelectOrigin={(id) => {
              clearCurrentLocation();
              setSelectedOriginId(id);
            }}
            onOpenOriginPicker={handleOpenOriginPicker}
            userCoords={userCoords}
            onSelectRoute={openRoute}
            onBack={handleGoHome}
            isSaved={isRouteSaved}
            onToggleSave={toggleSaveRoute}
            recentSearches={recentSearches}
            onRecordSearch={recordSearch}
            onClearRecentSearches={clearRecentSearches}
            isGpsActive={isGpsActive}
            isGpsLoading={locationStatus === 'loading'}
            gpsMessage={locationMessage}
            gpsFailed={
              locationStatus === 'denied' ||
              locationStatus === 'disabled' ||
              locationStatus === 'error'
            }
          />
        )}

        {activeMode === 'nearby' && (
          <MobileNearbyScreen
            allMatches={allMatches}
            originName={origin.name}
            originCoords={isGpsActive && userCoords ? userCoords : origin.coordinates}
            isGpsActive={isGpsActive}
            gpsLoading={locationStatus === 'loading'}
            onOpenOriginPicker={handleOpenOriginPicker}
            onSelectRoute={openRoute}
            savedStageIds={savedStageIds}
            onToggleSaveStage={toggleSaveStage}
            onBack={handleGoHome}
          />
        )}

        {activeMode === 'saved' && (
          <MobileSavedScreen
            matches={savedMatches}
            savedStages={savedStages}
            onSelectRoute={openRoute}
            onToggleSave={toggleSaveRoute}
            onToggleSaveStage={toggleSaveStage}
            onExplore={handleOpenSearch}
          />
        )}

        {activeMode === 'profile' && (
          <MobileProfileScreen
            themePreference={themePreference}
            onChangeThemePreference={setThemePreference}
            isGpsActive={isGpsActive}
            isGpsLoading={locationStatus === 'loading'}
            locationMessage={locationMessage}
            locationBlocked={
              locationStatus === 'denied' ||
              locationStatus === 'disabled' ||
              locationStatus === 'error'
            }
            permissionBlocked={permissionBlocked}
            originName={origin.name}
            onUseLocation={() => {
              void requestCurrentLocation();
            }}
            onOpenOriginPicker={handleOpenOriginPicker}
            onOpenSettings={openSystemSettings}
            savedRouteCount={savedRouteIds.length}
            savedStageCount={savedStageIds.length}
            recentSearchCount={recentSearches.length}
            onClearRecentSearches={clearRecentSearches}
            onClearSaved={clearAllSaved}
            reduceMotion={reduceMotion}
            appVersion={APP_VERSION}
          />
        )}

        {activeMode === 'stage-details' && activeMatch && (
          <MobileStageDetailAndNav
            selectedMatch={activeMatch}
            onOpenMapAndDirections={handleOpenDirections}
            onBack={() =>
              setActiveMode(
                prevMode === 'stage-details' ? 'overview' : prevMode
              )
            }
            saved={isRouteSaved(activeMatch.route.id)}
            onToggleSave={() => toggleSaveRoute(activeMatch.route.id)}
            stageSaved={savedStageIds.includes(activeMatch.stage.id)}
            onToggleSaveStage={() => toggleSaveStage(activeMatch.stage.id)}
          />
        )}
      </KeyboardAvoidingView>

      <GlassEdgeLight />

      {activeMode !== 'stage-details' && (
        <BottomNavBar
          activeMode={activeMode}
          onSelectMode={go}
          bottomInset={insets.bottom}
          savedCount={savedRouteIds.length + savedStageIds.length}
        />
      )}

      {canGoBack && (
        <View
          {...edgeSwipeResponder.panHandlers}
          style={{
            position: 'absolute',
            top: insets.top,
            bottom: insets.bottom,
            left: 0,
            width: 24,
            zIndex: 9999,
          }}
        />
      )}
      {picker}
    </GlassProvider>
  );
}

function StageThemeGate() {
  const { hydrated, theme } = useStageTheme();
  if (!hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background }} />
    );
  }
  return <StageMobileShell />;
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StageThemeProvider>
        <StageThemeGate />
      </StageThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  resultsHeader: {
    marginBottom: 12,
  },
  resultsIntro: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 4,
  },
  resultsTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.45,
  },
  resultsSub: {
    marginTop: 5,
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  routeItem: {
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  resultsFooter: {
    paddingHorizontal: 16,
    marginTop: 2,
  },
});
