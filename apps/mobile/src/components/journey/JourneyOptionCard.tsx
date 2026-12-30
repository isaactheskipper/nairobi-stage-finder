import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from '../icons';
import {
  cleanStageName,
  formatDurationMinutes,
  getJourneyEstimates,
  getVehicleShortLabel,
  getVerifiedFareLabel,
  SearchMatchResult,
} from '@stage/shared';
import { useStageTheme } from '../../theme/themeContext';
import { FONTS, RADIUS, SHADOW } from '../../theme/tokens';
import { getSmartColors } from '../../theme/smartTokens';
import { PressableScale } from '../Motion';
import { RouteBadge } from '../ui';
import { TransportModeIndicator } from './TransportModeIndicator';

export interface JourneyOptionCardProps {
  match: SearchMatchResult;
  onPress?: () => void;
  /** Stable callback alternative to `onPress` so memoized list rows don't re-render. */
  onSelectMatch?: (match: SearchMatchResult) => void;
  /** Retained for callers; the new card shares one reference-style layout. */
  variant?: 'nearby' | 'result';
  selected?: boolean;
  index?: number;
  saved?: boolean;
  onToggleSave?: () => void;
  /** Stable callback alternative to `onToggleSave` so memoized list rows don't re-render. */
  onToggleSaveRoute?: (routeId: string) => void;
  /** Optional reference clock for the estimated arrival time. */
  now?: Date;
}

/** Kept as a named export for the map/walking screens. */
export const RouteNumberBadge: React.FC<{ value: string; size?: number }> =
  React.memo(({ value, size = 56 }) => <RouteBadge value={value} size={size} />);

function formatWalkDistance(meters: number): string {
  return meters >= 1000
    ? `${(meters / 1000).toFixed(1)} km`
    : `${Math.round(meters)} m`;
}

/**
 * Reference-inspired mobile route option card:
 * ETA column on the left, walk → route badge → vehicle badge on the right,
 * depart/alight captions, travel summary footer. Never shows numeric fares for
 * unverified routes and always labels arrival as an estimate.
 */
export const JourneyOptionCard: React.FC<JourneyOptionCardProps> = React.memo(
  ({
    match,
    onPress,
    onSelectMatch,
    selected,
    saved,
    onToggleSave,
    onToggleSaveRoute,
    now,
  }) => {
    const { theme } = useStageTheme();
    const smart = getSmartColors(theme);
    const [mountedAt] = useState(() => new Date());
    const referenceNow = now ?? mountedAt;
    const { route, stage, walking } = match;
    const estimates = useMemo(
      () => getJourneyEstimates(match, referenceNow),
      [match, referenceNow]
    );
    const stageShort = cleanStageName(stage.name);
    const vehicleLabel = getVehicleShortLabel(route.vehicleType);
    const fareLabel = getVerifiedFareLabel(route);
    const stops = route.popularStops;
    const alightStop = cleanStageName(
      stops.length > 0 ? stops[stops.length - 1] : route.destinationName
    );
    const walkLabel = formatWalkDistance(walking.totalDistanceMeters);

    const handlePress = useCallback(() => {
      if (onPress) {
        onPress();
      } else if (onSelectMatch) {
        onSelectMatch(match);
      }
    }, [match, onPress, onSelectMatch]);

    const handleSave = useCallback(() => {
      if (onToggleSave) {
        onToggleSave();
      } else if (onToggleSaveRoute) {
        onToggleSaveRoute(route.id);
      }
    }, [onToggleSave, onToggleSaveRoute, route.id]);

    const hasSaveAction = Boolean(onToggleSave || onToggleSaveRoute);

    return (
      <PressableScale
        onPress={handlePress}
        style={[
          styles.card,
          {
            backgroundColor: theme.surfaceSolid,
            borderColor: selected ? theme.accentPrimary : theme.borderSubtle,
            ...SHADOW.card,
          },
          selected ? styles.cardSelected : null,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Route ${route.routeNumber} to ${route.destinationName}. Estimated arrival ${estimates.arrivalLabel.full}, ${estimates.totalMinutes} minutes, walk ${walkLabel} to ${stageShort}.`}
      >
        <View style={styles.top}>
          <View style={styles.eta}>
            <View style={styles.arriving}>
              <StageIcon
                name="trending-up"
                size={13}
                color={smart.eta}
                strokeWidth={2.4}
              />
              <Text style={[styles.arrivingText, { color: smart.eta }]}>
                {estimates.hasTravelEstimate ? 'Est. arrival' : 'At stage'}
              </Text>
            </View>
            <View style={styles.timeRow}>
              <Text style={[styles.time, { color: smart.eta }]}>
                {estimates.arrivalLabel.time}
              </Text>
              <Text style={[styles.period, { color: smart.eta }]}>
                {estimates.arrivalLabel.period}
              </Text>
            </View>
          </View>

          <View style={styles.info}>
            <TransportModeIndicator
              walkLabel={walkLabel}
              routeNumber={route.routeNumber}
              vehicleLabel={vehicleLabel}
            />

            <Text
              style={[styles.from, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              Departs from{' '}
              <Text style={[styles.fromStrong, { color: theme.textPrimary }]}>
                {stageShort}
              </Text>
            </Text>
            <Text
              style={[
                styles.from,
                styles.alight,
                { color: theme.textMuted },
              ]}
              numberOfLines={1}
            >
              Alight at{' '}
              <Text
                style={[
                  styles.alightStrong,
                  { color: theme.textSecondary },
                ]}
              >
                {alightStop}
              </Text>
            </Text>
          </View>
        </View>

        <View
          style={[styles.divider, { backgroundColor: theme.borderSubtle }]}
        />

        <View style={styles.footer}>
          <View style={styles.metaRow}>
            <Text style={[styles.meta, { color: theme.textSecondary }]}>
              Travel{' '}
              <Text style={[styles.metaStrong, { color: theme.textPrimary }]}>
                {formatDurationMinutes(estimates.totalMinutes)}
              </Text>
            </Text>
            <Text style={[styles.meta, { color: theme.textSecondary }]}>
              Walk{' '}
              <Text style={[styles.metaStrong, { color: theme.textPrimary }]}>
                {estimates.walkMinutes} min
              </Text>
            </Text>
            <Text style={[styles.meta, { color: theme.textSecondary }]}>
              Transfers{' '}
              <Text style={[styles.metaStrong, { color: theme.textPrimary }]}>
                Direct · 0
              </Text>
            </Text>
            {fareLabel ? (
              <Text style={[styles.meta, { color: theme.textSecondary }]}>
                Fare{' '}
                <Text style={[styles.metaStrong, { color: theme.textPrimary }]}>
                  {fareLabel}
                </Text>
              </Text>
            ) : (
              <Text
                style={[
                  styles.metaMuted,
                  { color: theme.textMuted },
                ]}
              >
                Fare not verified
              </Text>
            )}
          </View>

          {hasSaveAction ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                handleSave();
              }}
              hitSlop={8}
              style={[
                styles.saveBtn,
                {
                  backgroundColor: saved
                    ? theme.accentSoft
                    : theme.surfaceSolidSecondary,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={saved ? 'Remove journey from saved' : 'Save journey'}
              accessibilityState={{ selected: Boolean(saved) }}
            >
              <StageIcon
                name="bookmark"
                size={16}
                color={saved ? smart.etaStrong : theme.textSecondary}
                weight={saved ? 'fill' : 'regular'}
              />
            </Pressable>
          ) : null}
        </View>
      </PressableScale>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    paddingTop: 15,
    paddingHorizontal: 15,
    paddingBottom: 12,
    borderRadius: 22,
    borderWidth: 1,
  },
  cardSelected: {
    borderWidth: 2,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  eta: {
    width: 92,
    gap: 2,
  },
  arriving: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  arrivingText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  time: {
    fontFamily: FONTS.extraBold,
    fontSize: 26,
    lineHeight: 29,
    fontWeight: '800',
    letterSpacing: -0.9,
  },
  period: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  legs: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  leg: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '600',
  },
  legChevron: {
    opacity: 0.7,
  },
  pill: {
    minHeight: 22,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  from: {
    marginTop: 7,
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    lineHeight: 16,
  },
  fromStrong: {
    fontFamily: FONTS.bold,
    fontWeight: '700',
  },
  alight: {
    marginTop: 2,
  },
  alightStrong: {
    fontFamily: FONTS.semiBold,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginTop: 11,
    marginBottom: 9,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 28,
  },
  metaRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    columnGap: 11,
  },
  meta: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    lineHeight: 15,
  },
  metaStrong: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontWeight: '700',
  },
  metaMuted: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    lineHeight: 15,
    fontStyle: 'italic',
  },
  saveBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
