import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  ListRenderItemInfo,
  PanResponder,
  Platform,
  ScrollView,
  StatusBar,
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
import { DemoDataNoticeBar, MobileHeader } from './src/components/MobileHeader';
import { MobileLandingScreen } from './src/components/MobileLandingScreen';
import { MobileHomeScreen } from './src/components/MobileHomeScreen';
import { MobileSearchCard } from './src/components/MobileSearchCard';
import { MobileRouteCard } from './src/components/MobileRouteCard';
import { MobileStageDetailAndNav } from './src/components/MobileStageDetailAndNav';
import { MobileMapScreen } from './src/components/MobileMapScreen';
import { MobileSavedScreen } from './src/components/MobileSavedScreen';
import { BottomNavBar } from './src/components/BottomNavBar';
import { OriginPicker } from './src/components/OriginPicker';
import { FadeIn } from './src/components/Motion';
import {
  GlassAmbient,
  GlassEdgeLight,
  GlassProvider,
} from './src/components/Glass';
import { TYPE } from './src/theme/tokens';
import { mobileAnalytics } from './src/analytics/client';

function toAnalyticsTransportMode(mode: TransportMode): AnalyticsTransportMode {
  return mode === 'car' ? 'driving' : mode;
}

function StageMobileShell() {
  useEffect(() => {
    mobileAnalytics.track({ event_type: 'app_open' });
  }, []);

  const { theme } = useStageTheme();
  const insets = useSafeAreaInsets();
  const [headerHeight, setHeaderHeight] = useState(insets.top + 78);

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
  const scrollRef = useRef<ScrollView>(null);
  const routesListRef = useRef<FlatList<SearchMatchResult>>(null);
  const { savedRouteIds, isRouteSaved, toggleSaveRoute } = useSavedRoutes();

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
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
      mobileAnalytics.track({
        event_type: 'stage_selected',
        route_id: m.route.id,
        stage_id: m.stage.id,
        metadata: { origin_id: analyticsOriginId },
      });
      go('stage-details');
    },
    [analyticsOriginId, go]
  );

  const handleSelectDestination = useCallback(
    (name: string) => {
      setQuery(name);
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
    [analyticsOriginId, go]
  );

  const handleSubmitSearch = useCallback(() => {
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
  }, [analyticsOriginId, go, query, results.length]);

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

  const handleOpenOriginPicker = useCallback(() => {
    setShowOriginPicker(true);
  }, []);

  const handleCloseOriginPicker = useCallback(() => {
    setShowOriginPicker(false);
  }, []);

  const renderRouteItem = useCallback(
    ({ item }: ListRenderItemInfo<SearchMatchResult>) => (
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
    ),
    [isRouteSaved, openRoute, selectedRouteId, toggleSaveRoute]
  );

  const keyExtractorRoute = useCallback(
    (item: SearchMatchResult) => item.route.id,
    []
  );

  const routesListHeader = useMemo(
    () => (
      <Text
        style={[
          TYPE.title,
          { color: theme.textPrimary, marginBottom: 2 },
        ]}
      >
        All routes
      </Text>
    ),
    [theme.textPrimary]
  );

  const routesListFooter = useMemo(() => <DemoDataNoticeBar />, []);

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
      onUseGps={async () => {
        const fix = await requestCurrentLocation();
        if (fix) setShowOriginPicker(false);
      }}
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
        {activeMode === 'results' ? (
          <FlatList
            ref={routesListRef}
            data={allMatches}
            keyExtractor={keyExtractorRoute}
            renderItem={renderRouteItem}
            ListHeaderComponent={routesListHeader}
            ListFooterComponent={routesListFooter}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: headerHeight + 14,
              paddingBottom: 112 + insets.bottom,
              gap: 10,
            }}
            initialNumToRender={5}
            maxToRenderPerBatch={5}
            windowSize={5}
            removeClippedSubviews={Platform.OS === 'android'}
          />
        ) : (
          <ScrollView
            ref={scrollRef}
            keyboardDismissMode="on-drag"
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: headerHeight + 14,
              paddingBottom: 112 + insets.bottom,
            }}
            keyboardShouldPersistTaps="handled"
          >
            <FadeIn key={activeMode}>
              {activeMode === 'overview' && (
                <MobileHomeScreen
                  query={query}
                  onQueryChange={setQuery}
                  onSubmitSearch={handleSubmitSearch}
                  allMatches={allMatches}
                  nearby={nearbyMatches}
                  selectedRouteId={selectedRouteId}
                  onSelectDestination={handleSelectDestination}
                  onSelectRoute={openRoute}
                  onSeeAll={handleSeeAll}
                  isGpsActive={isGpsActive}
                  isGpsLoading={locationStatus === 'loading'}
                  gpsMessage={locationMessage}
                  gpsFailed={
                    locationStatus === 'denied' ||
                    locationStatus === 'disabled' ||
                    locationStatus === 'error'
                  }
                  onUseLocation={requestCurrentLocation}
                  isSaved={isRouteSaved}
                  onToggleSave={toggleSaveRoute}
                />
              )}

              {activeMode === 'search' && (
                <MobileSearchCard
                  query={query}
                  onQueryChange={setQuery}
                  results={results}
                  selectedOriginId={selectedOriginId}
                  userCoords={userCoords}
                  onSelectRoute={openRoute}
                  onBack={handleGoHome}
                  isSaved={isRouteSaved}
                  onToggleSave={toggleSaveRoute}
                />
              )}

              {activeMode === 'saved' && (
                <MobileSavedScreen
                  matches={savedMatches}
                  onSelectRoute={openRoute}
                  onToggleSave={toggleSaveRoute}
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
                />
              )}
            </FadeIn>
            <DemoDataNoticeBar />
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      <GlassEdgeLight />

      <MobileHeader
        originShortName={origin.shortName}
        isUsingGps={isGpsActive}
        onPressLocation={handleOpenOriginPicker}
        onPressBrand={handleGoHome}
        topInset={insets.top}
        onHeightChange={setHeaderHeight}
      />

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
      <BottomNavBar
        activeMode={activeMode}
        onSelectMode={go}
        bottomInset={insets.bottom}
      />
    </GlassProvider>
  );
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
        <StageMobileShell />
      </StageThemeProvider>
    </SafeAreaProvider>
  );
}
