import React, { useMemo, useRef } from 'react';
import {
  Image,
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
  NAIROBI_DEMO_ROUTES,
  SearchMatchResult,
} from '@stage/shared';
import { useStageTheme } from '../theme/themeContext';
import { FONTS, RADIUS, SHADOW } from '../theme/tokens';
import { getSmartColors } from '../theme/smartTokens';
import { BrandMark } from './BrandLogo';
import { TransportIllustration } from './TransportIllustration';
import { JourneySearchPanel } from './journey/JourneySearchPanel';
import { LocationIndicator } from './journey/LocationIndicator';
import { RecentDestinationRow } from './journey/RecentDestinationRow';
import { ServiceAlertCard } from './journey/ServiceAlertCard';

interface Props {
  query: string;
  onQueryChange: (q: string) => void;
  onSubmitSearch: () => void;
  allMatches: SearchMatchResult[];
  isGpsActive: boolean;
  isGpsLoading: boolean;
  gpsMessage?: string;
  gpsFailed?: boolean;
  onOpenOriginPicker: () => void;
  originName: string;
  originShortName: string;
  recentSearches: string[];
  onClearRecentSearches: () => void;
  onSelectDestination: (name: string) => void;
}

interface PlaceRow {
  key: string;
  name: string;
  sub: string;
  term: string;
}

function titleCase(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

/**
 * Home tab — Smartraveller-inspired layout:
 * deep green hero with STAGE brand, greeting and matatu illustration, a white
 * rounded origin → destination card, then recently searched / suggested places.
 */
export const MobileHomeScreen: React.FC<Props> = React.memo(
  ({
    query,
    onQueryChange,
    onSubmitSearch,
    allMatches,
    isGpsActive,
    isGpsLoading,
    gpsMessage,
    gpsFailed,
    onOpenOriginPicker,
    originName,
    originShortName,
    recentSearches,
    onClearRecentSearches,
    onSelectDestination,
  }) => {
    const { theme, mode, toggleTheme } = useStageTheme();
    const insets = useSafeAreaInsets();
    const smart = getSmartColors(theme);
    const scrollRef = useRef<ScrollView>(null);

    const rows = useMemo<PlaceRow[]>(() => {
      const matches = allMatches.length > 0 ? allMatches : [];
      if (recentSearches.length > 0) {
        return recentSearches.slice(0, 6).map((term) => {
          const needle = term.toLowerCase();
          const match =
            matches.find(
              (m) =>
                m.route.routeNumber.toLowerCase() === needle ||
                m.route.destinationName.toLowerCase().includes(needle) ||
                m.route.destinationArea.toLowerCase().includes(needle) ||
                m.route.corridorName.toLowerCase().includes(needle) ||
                m.stage.name.toLowerCase().includes(needle)
            ) ?? null;
          if (match) {
            const isRouteNumber = /^\d+[A-Za-z]?$/.test(term.trim());
            return {
              key: term,
              name: isRouteNumber
                ? `Route ${match.route.routeNumber} · ${match.route.destinationName}`
                : titleCase(term),
              sub: isRouteNumber
                ? `${match.route.destinationArea} · departs ${match.stage.name.replace(' (Demo)', '')}`
                : `${match.route.destinationArea} · ${match.route.corridorName}`,
              term,
            };
          }
          return {
            key: term,
            name: titleCase(term),
            sub: 'Nairobi, Kenya',
            term,
          };
        });
      }

      const seen = new Set<string>();
      const suggested: PlaceRow[] = [];
      for (const route of NAIROBI_DEMO_ROUTES) {
        if (seen.has(route.destinationName)) continue;
        seen.add(route.destinationName);
        const routeCount = NAIROBI_DEMO_ROUTES.filter(
          (r) => r.destinationName === route.destinationName
        ).length;
        suggested.push({
          key: route.id,
          name: route.destinationName,
          sub: `${route.destinationArea} · ${routeCount} ${
            routeCount === 1 ? 'route' : 'routes'
          }`,
          term: route.destinationName,
        });
        if (suggested.length >= 6) break;
      }
      return suggested;
    }, [recentSearches, allMatches]);

    const hasRecents = recentSearches.length > 0;

    return (
      <View style={[styles.root, { backgroundColor: theme.background }]}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ paddingBottom: 112 + insets.bottom }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* GREEN HERO / HEADER */}
          <LinearGradient
            colors={smart.heroStops}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, { paddingTop: insets.top + 14 }]}
          >
            <View style={styles.heroTop}>
              <Pressable
                onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="STAGE — Home"
                style={styles.heroBrand}
              >
                <BrandMark size={22} color="#FFFFFF" />
                <Text style={styles.heroBrandWord}>STAGE</Text>
              </Pressable>

              <View style={styles.heroTools}>
                <LocationIndicator
                  isGpsActive={isGpsActive}
                  isGpsLoading={isGpsLoading}
                  label={
                    isGpsLoading
                      ? 'Locating…'
                      : isGpsActive
                        ? 'Live GPS'
                        : `${originShortName} CBD`
                  }
                  onPress={onOpenOriginPicker}
                  accessibilityLabel="Change starting location"
                />
                <Pressable
                  onPress={toggleTheme}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Switch to ${
                    mode === 'dark' ? 'light' : 'dark'
                  } theme`}
                  style={({ pressed }) => [
                    styles.heroTheme,
                    {
                      backgroundColor: smart.heroChip,
                      borderColor: smart.heroBorder,
                      opacity: pressed ? 0.82 : 1,
                    },
                  ]}
                >
                  <StageIcon
                    name={mode === 'dark' ? 'sun' : 'moon'}
                    size={17}
                    color="#FFFFFF"
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.heroMain}>
              <View style={styles.heroCopy}>
                <View style={styles.heroAvatar} accessible={false}>
                  <Image
                    source={require('../assets/avatars/untitled-ui-phoenix-baker.png')}
                    style={styles.heroAvatarImage}
                  />
                </View>
                <Text style={styles.heroTitle} numberOfLines={2}>
                  Habari, commuter{' '}
                  <Text accessibilityLabel="waving hand">👋</Text>
                </Text>
                <Text style={styles.heroSubtitle}>
                  Welcome to STAGE.
                </Text>
              </View>
              <View style={styles.heroArt} pointerEvents="none">
                <TransportIllustration width={226} />
              </View>
            </View>
          </LinearGradient>

          <View style={styles.body}>
            {/* JOURNEY SEARCH CARD */}
            <JourneySearchPanel
              variant="home"
              originLabel={isGpsActive ? 'My live location' : originName}
              onOpenOriginPicker={onOpenOriginPicker}
              query={query}
              onQueryChange={onQueryChange}
              onSubmit={onSubmitSearch}
              placeholder="Enter destination or route number"
              inputLabel="Enter destination or route number"
            />

            {gpsFailed && gpsMessage ? (
              <ServiceAlertCard tone="warning" style={{ marginTop: 10 }}>
                {`${gpsMessage} Using selected landmark instead.`}
              </ServiceAlertCard>
            ) : null}

            {/* RECENTLY SEARCHED / SUGGESTED PLACES */}
            <View style={styles.recent}>
              <View style={styles.recentHead}>
                <Text style={[styles.recentHeading, { color: theme.textPrimary }]}>
                  {hasRecents ? 'Recently searched' : 'Suggested places'}
                </Text>
                {hasRecents ? (
                  <Pressable
                    onPress={onClearRecentSearches}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Clear recent searches"
                  >
                    <Text style={[styles.clearText, { color: smart.etaStrong }]}>
                      Clear
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              <View
                style={[
                  styles.recentCard,
                  {
                    backgroundColor: theme.surfaceSolid,
                    borderColor: theme.borderSubtle,
                    ...SHADOW.card,
                  },
                ]}
              >
                {rows.map((row, idx) => (
                  <RecentDestinationRow
                    key={row.key}
                    name={row.name}
                    sub={row.sub}
                    onPress={() => onSelectDestination(row.term)}
                    showDivider={idx < rows.length - 1}
                  />
                ))}
              </View>

              <Text style={[styles.footnote, { color: theme.textMuted }]}>
                {hasRecents
                  ? 'Your recent destination searches stay on this device.'
                  : 'Popular Nairobi destinations from the STAGE demo route catalogue.'}
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  hero: {
    paddingHorizontal: 18,
    paddingBottom: 58,
    overflow: 'hidden',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  heroBrandWord: {
    color: '#FFFFFF',
    fontFamily: FONTS.extraBold,
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  heroTools: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  heroLoc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  heroLocText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    fontWeight: '600',
  },
  heroTheme: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMain: {
    minHeight: 126,
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    maxWidth: '67%',
    zIndex: 2,
  },
  heroAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    marginBottom: 8,
    overflow: 'hidden',
  },
  heroAvatarImage: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontFamily: FONTS.extraBold,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    color: 'rgba(255, 255, 255, 0.86)',
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    lineHeight: 17.5,
    fontWeight: '500',
    marginTop: 5,
  },
  heroArt: {
    position: 'absolute',
    right: -44,
    bottom: -40,
    zIndex: 1,
  },
  body: {
    marginTop: -34,
    paddingHorizontal: 16,
    paddingBottom: 26,
    zIndex: 3,
  },
  searchCard: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: 24,
    borderWidth: 1,
  },
  searchRail: {
    width: 46,
    alignItems: 'center',
    paddingVertical: 15,
  },
  railPin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railDots: {
    flex: 1,
    minHeight: 14,
    marginVertical: 4,
    borderLeftWidth: 1.5,
    borderStyle: 'dotted',
  },
  railRing: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 5,
    marginVertical: 5,
  },
  searchFields: {
    flex: 1,
    minWidth: 0,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    minHeight: 56,
    paddingHorizontal: 4,
  },
  searchValue: {
    flex: 1,
    minWidth: 0,
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  searchDivider: {
    height: 1,
    marginHorizontal: 2,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    height: 54,
    padding: 0,
    fontFamily: FONTS.medium,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  searchIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  gpsWarning: {
    marginTop: 10,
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
  recent: {
    marginTop: 24,
  },
  recentHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 4,
  },
  recentHeading: {
    fontFamily: FONTS.extraBold,
    fontSize: 18.5,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  clearText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
  },
  recentCard: {
    marginTop: 12,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  placeRow: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 66,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  placeIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  placeText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  placeName: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    lineHeight: 19,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  placeSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16.5,
  },
  placeDivider: {
    position: 'absolute',
    left: 66,
    right: 16,
    bottom: 0,
    height: 1,
  },
  footnote: {
    marginTop: 10,
    paddingHorizontal: 4,
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    lineHeight: 16,
  },
});
