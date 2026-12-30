import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon as StageIcon } from './icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  cleanStageName,
  getOriginById,
  matchPlaceToStageDatabase,
  NAIROBI_CBD_ORIGINS,
  NominatimSearchOutcome,
  QUICK_DESTINATION_SUGGESTIONS,
  searchNominatimPlacesKenya,
  SearchMatchResult,
} from '@stage/shared';
import { useStageTheme } from '../theme/themeContext';
import { MobileRouteCard } from './MobileRouteCard';
import { FadeIn, Skeleton } from './Motion';
import { FONTS, RADIUS, SHADOW } from '../theme/tokens';
import { getSmartColors } from '../theme/smartTokens';
import { EmptyState } from './ui';
import { JourneySearchPanel } from './journey/JourneySearchPanel';
import { ServiceAlertCard } from './journey/ServiceAlertCard';

type Filter = 'All' | 'Routes' | 'Stages' | 'Destinations';
const FILTERS: Filter[] = ['All', 'Routes', 'Stages', 'Destinations'];

interface Props {
  query: string;
  onQueryChange: (q: string) => void;
  results: SearchMatchResult[];
  selectedOriginId: string;
  onSelectOrigin: (originId: string) => void;
  onOpenOriginPicker: () => void;
  userCoords?: { lat: number; lng: number } | null;
  onSelectRoute: (m: SearchMatchResult) => void;
  onBack?: () => void;
  isSaved: (routeId: string) => boolean;
  onToggleSave: (routeId: string) => void;
  recentSearches: string[];
  onRecordSearch: (term: string) => void;
  onClearRecentSearches: () => void;
  isGpsActive: boolean;
  isGpsLoading: boolean;
  gpsMessage?: string;
  gpsFailed: boolean;
}

export const MobileSearchCard: React.FC<Props> = React.memo(
  ({
    query,
    onQueryChange,
    results,
    selectedOriginId,
    onSelectOrigin,
    onOpenOriginPicker,
    userCoords,
    onSelectRoute,
    onBack,
    isSaved,
    onToggleSave,
    recentSearches,
    onRecordSearch,
    onClearRecentSearches,
    isGpsActive,
    isGpsLoading,
    gpsMessage,
    gpsFailed,
  }) => {
    const { theme, mode, toggleTheme } = useStageTheme();
    const insets = useSafeAreaInsets();
    const smart = getSmartColors(theme);
    const [filter, setFilter] = useState<Filter>('All');
    const [osm, setOsm] = useState<NominatimSearchOutcome | null>(null);
    const [loading, setLoading] = useState(false);

    const requestIdRef = useRef(0);
    const lastQueryRef = useRef<string | null>(null);
    const origin = getOriginById(selectedOriginId);

    const resetOsm = useCallback(() => {
      requestIdRef.current += 1;
      lastQueryRef.current = null;
      setLoading(false);
      setOsm(null);
    }, []);

    const submit = useCallback(async () => {
      const q = query.trim();
      if (q.length < 2) {
        requestIdRef.current += 1;
        lastQueryRef.current = null;
        setOsm(null);
        setLoading(false);
        return;
      }
      onRecordSearch(q);
      if (
        lastQueryRef.current === q.toLowerCase() &&
        (loading || osm?.status === 'ok')
      ) {
        return;
      }
      lastQueryRef.current = q.toLowerCase();
      const id = ++requestIdRef.current;
      setLoading(true);
      try {
        const outcome = await searchNominatimPlacesKenya(q);
        if (id === requestIdRef.current) setOsm(outcome);
      } catch {
        if (id === requestIdRef.current) {
          lastQueryRef.current = null;
          setOsm({
            status: 'error',
            places: [],
            fromCache: false,
            errorMessage: 'Check your connection and try again.',
          });
        }
      } finally {
        if (id === requestIdRef.current) setLoading(false);
      }
    }, [query, loading, osm, onRecordSearch]);

    const handleSwap = useCallback(() => {
      const q = query.trim().toLowerCase();
      const matchedOrigin = NAIROBI_CBD_ORIGINS.find(
        (o) =>
          o.name.toLowerCase() === q ||
          o.shortName.toLowerCase() === q ||
          (o.name.toLowerCase().includes(q) && q.length > 2)
      );
      if (matchedOrigin) {
        onSelectOrigin(matchedOrigin.id);
        onQueryChange(origin.shortName);
      } else {
        onQueryChange(origin.shortName);
      }
    }, [onQueryChange, onSelectOrigin, origin.shortName, query]);

    const destinations = useMemo(() => {
      const map = new Map<string, number>();
      results.forEach((m) =>
        map.set(
          m.route.destinationArea,
          (map.get(m.route.destinationArea) ?? 0) + 1
        )
      );
      return Array.from(map.entries());
    }, [results]);

    const stages = useMemo(() => {
      const map = new Map<string, { addr: string; n: number }>();
      results.forEach((m) => {
        const cur = map.get(m.stage.name);
        map.set(m.stage.name, {
          addr: m.stage.streetAddress,
          n: (cur?.n ?? 0) + 1,
        });
      });
      return Array.from(map.entries());
    }, [results]);

    const show = (f: Filter) => filter === 'All' || filter === f;
    const nothing = results.length === 0;
    const hasQuery = query.trim().length > 0;

    const dateLabel = useMemo(
      () =>
        new Intl.DateTimeFormat('en-GB', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
        }).format(new Date()),
      []
    );

    return (
      <View style={[styles.root, { backgroundColor: theme.background }]}>
        {/* GREEN HEADER — title, theme toggle, origin/destination selector */}
        <LinearGradient
          colors={smart.heroStops}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.header, { paddingTop: insets.top + 16 }]}
        >
          <View
            pointerEvents="none"
            style={[styles.headerDecor, { backgroundColor: 'rgba(255,255,255,0.08)' }]}
          />

          <View style={styles.navRow}>
            {onBack ? (
              <Pressable
                onPress={onBack}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Back to Home"
                style={({ pressed }) => [
                  styles.circleBtn,
                  {
                    backgroundColor: smart.heroChip,
                    borderColor: smart.heroBorder,
                    opacity: pressed ? 0.82 : 1,
                  },
                ]}
              >
                <StageIcon name="arrow-left" size={20} color={smart.onHero} />
              </Pressable>
            ) : (
              <View style={styles.circleBtnSpacer} />
            )}
            <Text style={[styles.navTitle, { color: smart.onHero }]}>
              Plan your journey
            </Text>
            <Pressable
              onPress={toggleTheme}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${
                mode === 'dark' ? 'light' : 'dark'
              } theme`}
              style={({ pressed }) => [
                styles.circleBtn,
                {
                  backgroundColor: smart.heroChip,
                  borderColor: smart.heroBorder,
                  opacity: pressed ? 0.82 : 1,
                },
              ]}
            >
              <StageIcon
                name={mode === 'dark' ? 'sun' : 'moon'}
                size={18}
                color={smart.onHero}
              />
            </Pressable>
          </View>

          <JourneySearchPanel
            variant="plan"
            originLabel={
              isGpsLoading
                ? 'Finding your location…'
                : isGpsActive
                  ? 'My live location'
                  : origin.name
            }
            onOpenOriginPicker={onOpenOriginPicker}
            query={query}
            onQueryChange={(t) => {
              onQueryChange(t);
              resetOsm();
            }}
            onSubmit={submit}
            placeholder="Enter destination or stage"
            inputLabel="Destination, stage or route"
            onSwap={handleSwap}
          />
        </LinearGradient>

        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 20,
            paddingBottom: 112 + insets.bottom,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.bodyHead}>
            <Text style={[styles.bodyTitle, { color: theme.textPrimary }]}>
              Suggested Routes
            </Text>
            <Text style={[styles.bodySub, { color: theme.textSecondary }]}>
              {dateLabel} · Estimated from demo travel ranges, not live
            </Text>
          </View>

          {gpsFailed && gpsMessage ? (
            <ServiceAlertCard tone="warning" style={{ marginBottom: 12 }}>
              {`${gpsMessage} Using selected landmark instead.`}
            </ServiceAlertCard>
          ) : null}

          {!hasQuery && QUICK_DESTINATION_SUGGESTIONS.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickRow}
              style={styles.quickScroll}
            >
              {QUICK_DESTINATION_SUGGESTIONS.slice(0, 8).map((term) => (
                <Pressable
                  key={term}
                  onPress={() => {
                    onQueryChange(term);
                    onRecordSearch(term);
                  }}
                  style={({ pressed }) => [
                    styles.quickChip,
                    {
                      backgroundColor: theme.surfaceSolid,
                      borderColor: theme.borderSubtle,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Search ${term}`}
                >
                  <StageIcon name="map-pin" size={12} color={smart.etaStrong} />
                  <Text
                    style={[styles.quickChipText, { color: theme.textSecondary }]}
                  >
                    {term}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          {/* Filter pills */}
          <View style={styles.filtersWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersRow}
            >
              {FILTERS.map((f) => {
                const active = f === filter;
                return (
                  <Pressable
                    key={f}
                    onPress={() => setFilter(f)}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: active
                          ? theme.accentPrimary
                          : theme.surfaceSolid,
                        borderColor: active
                          ? theme.accentPrimary
                          : theme.borderSubtle,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        {
                          color: active ? theme.textOnAccent : theme.textSecondary,
                        },
                      ]}
                    >
                      {f}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Recent searches (when query empty) */}
          {!hasQuery && recentSearches.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.groupHead}>
                <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>
                  RECENT SEARCHES
                </Text>
                <Pressable onPress={onClearRecentSearches} hitSlop={8}>
                  <Text style={[styles.clearText, { color: smart.etaStrong }]}>
                    Clear
                  </Text>
                </Pressable>
              </View>
              <View style={styles.chipWrap}>
                {recentSearches.map((term) => (
                  <Pressable
                    key={term}
                    onPress={() => {
                      onQueryChange(term);
                      onRecordSearch(term);
                    }}
                    style={[
                      styles.smallChip,
                      {
                        backgroundColor: theme.surfaceSolid,
                        borderColor: theme.borderSubtle,
                      },
                    ]}
                    accessibilityRole="button"
                  >
                    <StageIcon name="clock" size={12} color={smart.etaStrong} />
                    <Text
                      style={[styles.smallChipText, { color: theme.textSecondary }]}
                    >
                      {term}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {/* Destinations */}
          {show('Destinations') && destinations.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>
                DESTINATIONS
              </Text>
              <View style={styles.listRows}>
                {destinations.map(([name, n]) => (
                  <Pressable
                    key={name}
                    onPress={() => onQueryChange(name)}
                    style={[
                      styles.listRow,
                      {
                        backgroundColor: theme.surfaceSolid,
                        borderColor: theme.borderSubtle,
                        ...SHADOW.card,
                      },
                    ]}
                    accessibilityRole="button"
                  >
                    <View
                      style={[styles.rowIcon, { backgroundColor: theme.accentSoft }]}
                    >
                      <StageIcon name="map-pin" size={16} color={smart.etaStrong} />
                    </View>
                    <View style={styles.rowBody}>
                      <Text
                        style={[styles.rowTitle, { color: theme.textPrimary }]}
                        numberOfLines={1}
                      >
                        {name}
                      </Text>
                      <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                        {n} {n === 1 ? 'route' : 'routes'}
                      </Text>
                    </View>
                    <StageIcon name="chevron-right" size={17} color={theme.textMuted} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {/* Stages */}
          {show('Stages') && stages.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>
                STAGES
              </Text>
              <View style={styles.listRows}>
                {stages.map(([name, s]) => (
                  <Pressable
                    key={name}
                    onPress={() => onQueryChange(cleanStageName(name))}
                    style={[
                      styles.listRow,
                      {
                        backgroundColor: theme.surfaceSolid,
                        borderColor: theme.borderSubtle,
                        ...SHADOW.card,
                      },
                    ]}
                    accessibilityRole="button"
                  >
                    <View
                      style={[styles.rowIcon, { backgroundColor: theme.accentSoft }]}
                    >
                      <StageIcon name="flag" size={16} color={smart.etaStrong} />
                    </View>
                    <View style={styles.rowBody}>
                      <Text
                        style={[styles.rowTitle, { color: theme.textPrimary }]}
                        numberOfLines={1}
                      >
                        {cleanStageName(name)}
                      </Text>
                      <Text
                        style={[styles.rowSub, { color: theme.textSecondary }]}
                        numberOfLines={1}
                      >
                        {s.addr} · {s.n} {s.n === 1 ? 'route' : 'routes'}
                      </Text>
                    </View>
                    <StageIcon name="chevron-right" size={17} color={theme.textMuted} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {/* Suggested routes */}
          {show('Routes') && results.length > 0 ? (
            <View style={styles.routeBlock}>
              <View style={styles.groupHead}>
                <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>
                  {hasQuery
                    ? `AVAILABLE JOURNEYS (${results.length})`
                    : `SUGGESTED ROUTES (${results.length})`}
                </Text>
              </View>
              <View style={styles.routeList}>
                {results.map((m) => (
                  <MobileRouteCard
                    key={m.route.id}
                    match={m}
                    variant="result"
                    onSelectMatch={onSelectRoute}
                    saved={isSaved(m.route.id)}
                    onToggleSaveRoute={onToggleSave}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {loading ? (
            <View style={styles.sectionBlock}>
              <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>
                PLACES · OPENSTREETMAP
              </Text>
              <Skeleton height={64} />
              <Skeleton height={64} />
            </View>
          ) : null}

          {osm && osm.status === 'ok' && osm.places.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>
                PLACES · OPENSTREETMAP (NOT BOARDING STAGES)
              </Text>
              <View style={styles.listRows}>
                {osm.places.slice(0, 5).map((place) => {
                  const { matchedRoutes } = matchPlaceToStageDatabase(
                    place,
                    selectedOriginId,
                    userCoords ?? null
                  );
                  const first = matchedRoutes[0];
                  return (
                    <Pressable
                      key={place.placeId}
                      disabled={!first}
                      onPress={() => first && onSelectRoute(first)}
                      style={[
                        styles.listRow,
                        {
                          backgroundColor: theme.surfaceSolid,
                          borderColor: theme.borderSubtle,
                          opacity: first ? 1 : 0.65,
                          ...SHADOW.card,
                        },
                      ]}
                    >
                      <View
                        style={[styles.rowIcon, { backgroundColor: theme.accentSoft }]}
                      >
                        <StageIcon name="globe" size={16} color={smart.etaStrong} />
                      </View>
                      <View style={styles.rowBody}>
                        <Text
                          style={[styles.rowTitle, { color: theme.textPrimary }]}
                          numberOfLines={1}
                        >
                          {place.title}
                        </Text>
                      </View>
                      {first ? (
                        <StageIcon
                          name="chevron-right"
                          size={17}
                          color={theme.textMuted}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {osm && osm.status !== 'ok' && !loading ? (
            <FadeIn>
              <EmptyState
                icon={osm.status === 'empty' ? 'map' : 'wifi-off'}
                title={osm.status === 'empty' ? 'No places found' : 'Search unavailable'}
                description={osm.errorMessage ?? 'Try another place or landmark.'}
                actionLabel={osm.status !== 'empty' ? 'Try again' : undefined}
                onAction={osm.status !== 'empty' ? submit : undefined}
              />
            </FadeIn>
          ) : null}

          {nothing && !loading && hasQuery ? (
            <View style={{ marginTop: 14 }}>
              <EmptyState
                icon="compass"
                title="No matching routes"
                description="Try a destination like Westlands, a corridor such as Thika Road, or a route number like 105. Submit to search Kenya places on OpenStreetMap."
                actionLabel="Reset search"
                onAction={() => {
                  onQueryChange('');
                  resetOsm();
                }}
              />
            </View>
          ) : null}
        </ScrollView>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    overflow: 'hidden',
  },
  headerDecor: {
    position: 'absolute',
    right: -60,
    top: -70,
    width: 210,
    height: 210,
    borderRadius: 105,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 44,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  circleBtnSpacer: {
    width: 42,
    height: 42,
  },
  navTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.bold,
    fontSize: 17.5,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    paddingTop: 11,
    paddingBottom: 11,
    paddingLeft: 13,
    paddingRight: 12,
    borderRadius: 24,
    borderWidth: 1,
  },
  selectorRail: {
    alignSelf: 'stretch',
    width: 20,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 9,
  },
  selectorPin: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  selectorPinDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0E7544',
  },
  selectorDots: {
    flex: 1,
    minHeight: 14,
    marginVertical: 2,
    borderLeftWidth: 1.5,
    borderStyle: 'dotted',
    borderColor: 'rgba(255, 255, 255, 0.55)',
  },
  selectorRing: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 5,
    borderColor: '#FFFFFF',
    flexShrink: 0,
  },
  selectorFields: {
    flex: 1,
    minWidth: 0,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 37,
  },
  selectorValue: {
    flex: 1,
    minWidth: 0,
    color: '#FFFFFF',
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  selectorDivider: {
    height: 1,
    marginVertical: 2,
    borderTopWidth: 1,
    borderStyle: 'dotted',
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  selectorInput: {
    flex: 1,
    minWidth: 0,
    height: 35,
    padding: 0,
    color: '#FFFFFF',
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  selectorClear: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    flexShrink: 0,
  },
  swapBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...SHADOW.card,
  },
  bodyHead: {
    marginBottom: 10,
  },
  bodyTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.45,
  },
  bodySub: {
    marginTop: 6,
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  gpsWarning: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  gpsWarningText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  quickScroll: {
    marginTop: 14,
    marginHorizontal: -16,
  },
  quickRow: {
    paddingHorizontal: 16,
    paddingBottom: 2,
    gap: 8,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  quickChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontWeight: '600',
  },
  filtersWrap: {
    marginTop: 14,
    marginHorizontal: -16,
  },
  filtersRow: {
    paddingHorizontal: 16,
    paddingVertical: 2,
    gap: 8,
  },
  pill: {
    flexShrink: 0,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionBlock: {
    gap: 8,
    marginTop: 18,
  },
  groupHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 2,
  },
  groupLabel: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  clearText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  smallChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  smallChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontWeight: '600',
  },
  listRows: {
    gap: 8,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '700',
  },
  rowSub: {
    marginTop: 2,
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    lineHeight: 16,
  },
  routeBlock: {
    marginTop: 18,
  },
  routeList: {
    marginTop: 12,
    gap: 14,
  },
});
