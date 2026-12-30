import React, { useMemo } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Icon as StageIcon } from './icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  buildGoogleMapsWalkingUrl,
  cleanDemoLabel,
  cleanStageName,
  formatClockLabel,
  formatDurationMinutes,
  getJourneyEstimates,
  getVehicleShortLabel,
  getVerifiedFareLabel,
  NAIROBI_DEMO_STAGES,
  SearchMatchResult,
} from '@stage/shared';
import { useStageTheme } from '../theme/themeContext';
import { FONTS, RADIUS, SHADOW } from '../theme/tokens';
import { getSmartColors } from '../theme/smartTokens';
import { MapPreview } from './MapPreview';
import { formatWalkDistance } from '../utils/destinations';
import { JourneyMapSheet } from './journey/JourneyMapSheet';
import { JourneyTimeline } from './journey/JourneyTimeline';
import { ServiceAlertCard } from './journey/ServiceAlertCard';
import { TransportModeIndicator } from './journey/TransportModeIndicator';

interface Props {
  selectedMatch: SearchMatchResult;
  onOpenMapAndDirections: () => void;
  onBack: () => void;
  saved: boolean;
  onToggleSave: () => void;
  stageSaved?: boolean;
  onToggleSaveStage?: () => void;
}

const MAP_HEIGHT = 286;

/**
 * Journey tracking / details screen.
 * Full-bleed schematic map at the top (full MapLibre + OSRM navigation opens on
 * "Start walking navigation"), overlapped by a rounded sheet with estimated
 * arrival summary and the walking → board → stops → alight timeline.
 * All arrival times are honest estimates, never live vehicle tracking.
 */
export const MobileStageDetailAndNav: React.FC<Props> = ({
  selectedMatch,
  onOpenMapAndDirections,
  onBack,
  saved,
  onToggleSave,
  stageSaved,
  onToggleSaveStage,
}) => {
  const { theme } = useStageTheme();
  const smart = getSmartColors(theme);
  const insets = useSafeAreaInsets();
  const { route, stage, walking, origin } = selectedMatch;

  const now = useMemo(() => new Date(), [route.id]);
  const estimates = useMemo(
    () => getJourneyEstimates(selectedMatch, now),
    [selectedMatch, now]
  );

  const stageShort = cleanStageName(stage.name);
  const vehicleLabel = getVehicleShortLabel(route.vehicleType);
  const fareLabel = getVerifiedFareLabel(route);
  const walkDist = formatWalkDistance(walking.totalDistanceMeters);
  const nowLabel = formatClockLabel(now).full;
  const operators = route.saccoExamples.slice(0, 2).join(' · ');
  const travelLabel =
    estimates.travelMinutes !== null
      ? formatDurationMinutes(estimates.travelMinutes)
      : 'Estimate unavailable';
  const stops = route.popularStops;
  const alightStop = cleanStageName(
    stops.length > 0 ? stops[stops.length - 1] : route.destinationName
  );

  const openGoogle = async () => {
    try {
      await Linking.openURL(
        buildGoogleMapsWalkingUrl(origin.coordinates, stage.coordinates, stage.name)
      );
    } catch {
      Alert.alert(
        'Maps unavailable',
        `Walk toward ${stage.name} (${stage.streetAddress}).`
      );
    }
  };

  return (
    <JourneyMapSheet
      map={
        <View style={[styles.mapWrap, { backgroundColor: theme.mapCanvas }]}>
          <MapPreview
            fullBleed
            originCoords={origin.coordinates}
            stages={NAIROBI_DEMO_STAGES}
            selectedStageId={stage.id}
            height={MAP_HEIGHT}
          />

          <Pressable
            onPress={onBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back to suggested routes"
            style={({ pressed }) => [
              styles.mapCircle,
              {
                top: insets.top + 12,
                backgroundColor: theme.surfaceSolid,
                borderColor: theme.borderSubtle,
                opacity: pressed ? 0.85 : 1,
                ...SHADOW.card,
              },
            ]}
          >
            <StageIcon name="arrow-left" size={21} color={theme.textPrimary} />
          </Pressable>

          <View
            style={[
              styles.mapPill,
              {
                top: insets.top + 12,
                backgroundColor: theme.surfaceSolid,
                borderColor: theme.borderSubtle,
                ...SHADOW.card,
              },
            ]}
          >
            <StageIcon name="truck" size={14} color={smart.etaStrong} />
            <Text style={[styles.mapPillNum, { color: theme.textPrimary }]}>
              {route.routeNumber}
            </Text>
            <Text
              style={[styles.mapPillDest, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              to {route.destinationArea}
            </Text>
          </View>

          <View
            style={[
              styles.mapStatus,
              {
                backgroundColor: theme.surfaceSolid,
                borderColor: theme.borderSubtle,
                ...SHADOW.card,
              },
            ]}
          >
            <StageIcon name="map" size={12} color={smart.etaStrong} />
            <Text
              style={[styles.mapStatusText, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              Estimated walking route · schematic
            </Text>
          </View>

          <Pressable
            onPress={onOpenMapAndDirections}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Open walking map"
            style={({ pressed }) => [
              styles.mapOpen,
              {
                backgroundColor: theme.surfaceSolid,
                borderColor: theme.borderSubtle,
                opacity: pressed ? 0.85 : 1,
                ...SHADOW.card,
              },
            ]}
          >
            <StageIcon name="maximize-2" size={12} color={smart.etaStrong} />
            <Text style={[styles.mapOpenText, { color: theme.textPrimary }]}>
              Open map
            </Text>
          </Pressable>
        </View>
      }
      bottomBar={
        <>
        <Pressable
          onPress={onToggleSave}
          hitSlop={8}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: saved
                ? theme.accentSoft
                : theme.surfaceSolidSecondary,
              borderColor: saved ? theme.accentBorder : theme.borderSubtle,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove journey from saved' : 'Save journey'}
          accessibilityState={{ selected: saved }}
        >
          <StageIcon
            name="bookmark"
            size={20}
            color={saved ? smart.etaStrong : theme.textSecondary}
            weight={saved ? 'fill' : 'regular'}
          />
        </Pressable>

        <Pressable
          onPress={onOpenMapAndDirections}
          style={({ pressed }) => [
            styles.startBtn,
            {
              backgroundColor: theme.accentPrimary,
              opacity: pressed ? 0.9 : 1,
              ...SHADOW.glow,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Start walking navigation"
        >
          <StageIcon name="navigation" size={17} color={theme.textOnAccent} />
          <Text style={[styles.startBtnText, { color: theme.textOnAccent }]}>
            Start walking navigation
          </Text>
        </Pressable>
        </>
      }
    >


          {/* Summary: ETA + legs */}
          <View style={styles.summary}>
            <View style={styles.etaCol}>
              <View style={styles.arriving}>
                <StageIcon
                  name="trending-up"
                  size={13}
                  color={smart.eta}
                  strokeWidth={2.6}
                />
                <Text style={[styles.arrivingText, { color: smart.eta }]}>
                  {estimates.hasTravelEstimate ? 'Est. arrival' : 'Estimated walk'}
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

            <View style={styles.summaryInfo}>
              <TransportModeIndicator
              walkLabel={walkDist}
              routeNumber={route.routeNumber}
              vehicleLabel={vehicleLabel}
              variant="summary"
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
            </View>
          </View>

          <View
            style={[styles.metaRow, { borderTopColor: theme.borderSubtle }]}
          >
            <Text style={[styles.meta, { color: theme.textSecondary }]}>
              Travel{' '}
              <Text style={[styles.metaStrong, { color: theme.textPrimary }]}>
                {travelLabel}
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
              <Text style={[styles.metaMuted, { color: theme.textMuted }]}>
                Fare not verified
              </Text>
            )}
          </View>

          <ServiceAlertCard
            tone="info"
            icon="shield"
            style={{ marginBottom: 14 }}
          >
            Estimated from your walking time and demo route travel ranges — not
            live vehicle tracking. Confirm with the stage marshal before boarding.
          </ServiceAlertCard>

          <JourneyTimeline
            nowLabel={nowLabel}
            originName={origin.name}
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
            arrivalFullLabel={estimates.arrivalLabel.full}
            alightStop={alightStop}
            destinationName={route.destinationName}
            destinationArea={route.destinationArea}
          />

          {/* Detail cards */}
          <View
            style={[styles.detailGrid, { borderTopColor: theme.borderSubtle }]}
          >
            <View
              style={[
                styles.detailCard,
                { backgroundColor: theme.surfaceSolidSecondary },
              ]}
            >
              <View style={styles.detailHead}>
                <Text style={[styles.detailLabel, { color: theme.textMuted }]}>
                  BOARDING BAY
                </Text>
                {onToggleSaveStage ? (
                  <Pressable
                    onPress={onToggleSaveStage}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={
                      stageSaved ? 'Remove saved stage' : 'Save stage'
                    }
                  >
                    <Text style={[styles.detailLink, { color: smart.etaStrong }]}>
                      {stageSaved ? 'Stage saved' : 'Save stage'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              <Text style={[styles.detailText, { color: theme.textPrimary }]}>
                {stage.bayDescription}
              </Text>
              <Text style={[styles.detailSmall, { color: theme.textSecondary }]}>
                {stage.nearestLandmark} · {cleanDemoLabel(stage.operatingHours)}
              </Text>
            </View>

            <View
              style={[
                styles.detailCard,
                { backgroundColor: theme.surfaceSolidSecondary },
              ]}
            >
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>
                ROUTE NOTES
              </Text>
              <Text style={[styles.detailText, { color: theme.textPrimary }]}>
                {route.boardingTip}
              </Text>
              <Text style={[styles.detailSmall, { color: theme.textSecondary }]}>
                {cleanDemoLabel(route.frequencySummary)}
              </Text>
            </View>

            <Pressable
              onPress={openGoogle}
              style={({ pressed }) => [
                styles.googleBtn,
                {
                  backgroundColor: theme.surfaceSolid,
                  borderColor: theme.borderStrong,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Open walking route in Google Maps"
            >
              <StageIcon name="external-link" size={15} color={smart.etaStrong} />
              <Text style={[styles.googleBtnText, { color: theme.textPrimary }]}>
                Open walking route in Google Maps
              </Text>
            </Pressable>
          </View>
    </JourneyMapSheet>
  );
};

const styles = StyleSheet.create({
  mapWrap: {
    position: 'relative',
    height: MAP_HEIGHT,
    overflow: 'hidden',
  },
  mapCircle: {
    position: 'absolute',
    left: 14,
    zIndex: 12,
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapPill: {
    position: 'absolute',
    right: 14,
    zIndex: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '72%',
    minHeight: 34,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  mapPillNum: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  mapPillDest: {
    flexShrink: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: '600',
  },
  mapStatus: {
    position: 'absolute',
    left: 14,
    bottom: 42,
    zIndex: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '72%',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  mapStatusText: {
    flexShrink: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: '600',
  },
  mapOpen: {
    position: 'absolute',
    right: 14,
    bottom: 42,
    zIndex: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 32,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  mapOpenText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '700',
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 2,
    paddingBottom: 12,
  },
  etaCol: {
    width: 104,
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
  summaryInfo: {
    flex: 1,
    minWidth: 0,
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    rowGap: 5,
    columnGap: 14,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
  },
  meta: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    lineHeight: 16,
  },
  metaStrong: {
    fontFamily: FONTS.bold,
    fontWeight: '700',
  },
  metaMuted: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    lineHeight: 16,
    fontStyle: 'italic',
  },
  detailGrid: {
    gap: 10,
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  detailCard: {
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 16,
  },
  detailHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 4,
  },
  detailLabel: {
    fontFamily: FONTS.extraBold,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '800',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  detailLink: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '700',
  },
  detailText: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  detailSmall: {
    marginTop: 4,
    fontFamily: FONTS.regular,
    fontSize: 11,
    lineHeight: 15.5,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 15,
    borderWidth: 1,
  },
  googleBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '700',
  },
  saveBtn: {
    width: 52,
    height: 52,
    borderRadius: 16,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  startBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 18,
    borderRadius: 16,
  },
  startBtnText: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
    letterSpacing: -0.1,
  },
});
