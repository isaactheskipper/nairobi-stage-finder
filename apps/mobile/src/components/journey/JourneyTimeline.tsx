import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from '../icons';
import { cleanStageName } from '@stage/shared';
import { useStageTheme } from '../../theme/themeContext';
import { getSmartColors } from '../../theme/smartTokens';
import { FONTS } from '../../theme/tokens';

export interface JourneyTimelineStep {
  instruction: string;
  streetName: string;
  distanceMeters: number;
  stepNumber: number;
}

export interface JourneyTimelineProps {
  nowLabel: string;
  originName: string;
  walkDistanceLabel: string;
  walkMinutes: number;
  walkingSteps: JourneyTimelineStep[];
  departureFullLabel: string;
  stageName: string;
  stageStreetAddress: string;
  operators?: string;
  routeNumber: string;
  vehicleLabel: string;
  travelLabel: string;
  stops: string[];
  arrivalFullLabel: string;
  alightStop: string;
  destinationName: string;
  destinationArea: string;
}

/**
 * Vertical journey timeline: starting point with collapsible walking steps,
 * boarding stage, route stops, direct-route note, alighting point and
 * destination. Informational glyphs use Phosphor Regular weight.
 */
export const JourneyTimeline: React.FC<JourneyTimelineProps> = ({
  nowLabel,
  originName,
  walkDistanceLabel,
  walkMinutes,
  walkingSteps,
  departureFullLabel,
  stageName,
  stageStreetAddress,
  operators,
  routeNumber,
  vehicleLabel,
  travelLabel,
  stops,
  arrivalFullLabel,
  alightStop,
  destinationName,
  destinationArea,
}) => {
  const { theme } = useStageTheme();
  const smart = getSmartColors(theme);
  const [stopsOpen, setStopsOpen] = useState(true);
  const [walkOpen, setWalkOpen] = useState(false);

  return (
    <View style={styles.timeline}>
      {/* 1. Starting point */}
      <View style={styles.tlStep}>
        <View style={styles.tlRail}>
          <View style={[styles.tlNode, { backgroundColor: theme.accentSoft }]}>
            <StageIcon name="map-pin" size={17} color={smart.etaStrong} />
          </View>
          <View style={[styles.tlDots, { borderLeftColor: theme.borderStrong }]} />
        </View>
        <View style={styles.tlBody}>
          <View style={styles.tlHeadingRow}>
            <Text style={[styles.tlTitle, { color: theme.textPrimary }]}>
              Starting point
            </Text>
            <Text style={[styles.tlTime, { color: theme.textPrimary }]}>
              {nowLabel}
            </Text>
          </View>
          <Text style={[styles.tlName, { color: theme.textSecondary }]}>
            {originName}
          </Text>
          <View style={styles.tlWalkRow}>
            <StageIcon
              name="footprints"
              size={14}
              color={theme.textSecondary}
            />
            <Text style={[styles.tlWalk, { color: theme.textSecondary }]}>
              Walk {walkDistanceLabel} ({walkMinutes}{' '}
              {walkMinutes === 1 ? 'min' : 'mins'})
            </Text>
          </View>

          <Pressable
            onPress={() => setWalkOpen((v) => !v)}
            hitSlop={6}
            style={styles.walkToggle}
            accessibilityRole="button"
            accessibilityState={{ expanded: walkOpen }}
            accessibilityLabel="Toggle turn-by-turn walking directions"
          >
            <Text style={[styles.walkToggleText, { color: smart.etaStrong }]}>
              Turn-by-turn walking directions
            </Text>
            <StageIcon
              name={walkOpen ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={smart.etaStrong}
            />
          </Pressable>

          {walkOpen ? (
            <View style={styles.walkSteps}>
              {walkingSteps.map((step) => (
                <View key={step.stepNumber} style={styles.walkStepRow}>
                  <View
                    style={[
                      styles.walkStepNum,
                      { backgroundColor: theme.accentSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.walkStepNumText,
                        { color: smart.etaStrong },
                      ]}
                    >
                      {step.stepNumber}
                    </Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[
                        styles.walkStepTitle,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {step.instruction}
                    </Text>
                    <Text
                      style={[styles.walkStepSub, { color: theme.textMuted }]}
                    >
                      {step.streetName} · {step.distanceMeters} m
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>

      {/* 2. Boarding stage */}
      <View style={styles.tlStep}>
        <View style={styles.tlRail}>
          <View
            style={[
              styles.tlNode,
              styles.tlNodeBus,
              { backgroundColor: theme.accentPrimary },
            ]}
          >
            <StageIcon name="truck" size={16} color={theme.textOnAccent} />
          </View>
          <View
            style={[styles.tlLine, { backgroundColor: theme.accentBright }]}
          />
        </View>
        <View style={styles.tlBody}>
          <Text style={[styles.tlKickerGreen, { color: smart.etaStrong }]}>
            Board at {departureFullLabel}
          </Text>
          <View style={styles.tlHeadingRow}>
            <Text style={[styles.tlTitle, { color: theme.textPrimary }]}>
              {stageName}
            </Text>
            <Text style={[styles.tlTime, { color: theme.textPrimary }]}>
              {departureFullLabel}
            </Text>
          </View>
          <View style={styles.tlBadges}>
            <View style={[styles.pill, { backgroundColor: smart.routeBg }]}>
              <Text style={[styles.pillText, { color: smart.routeFg }]}>
                {routeNumber}
              </Text>
            </View>
            <View style={[styles.pill, { backgroundColor: smart.vehicleBg }]}>
              <Text style={[styles.pillText, { color: smart.vehicleFg }]}>
                {vehicleLabel}
              </Text>
            </View>
          </View>
          <Text style={[styles.tlSub, { color: theme.textSecondary }]}>
            {stageStreetAddress}
            {operators ? ` · ${operators}` : ''}
          </Text>
        </View>
      </View>

      {/* Stops toggle */}
      <View style={styles.tlStepHead}>
        <View style={styles.tlRail}>
          <View
            style={[
              styles.tlLine,
              styles.tlLineTop,
              { backgroundColor: theme.accentBright },
            ]}
          />
        </View>
        <View style={styles.tlHeadBody}>
          <Pressable
            onPress={() => setStopsOpen((v) => !v)}
            hitSlop={6}
            style={styles.stopsToggle}
            accessibilityRole="button"
            accessibilityState={{ expanded: stopsOpen }}
            accessibilityLabel="Toggle route stops"
          >
            <Text
              style={[styles.stopsToggleText, { color: theme.textSecondary }]}
            >
              <Text
                style={[styles.stopsToggleStrong, { color: smart.etaStrong }]}
              >
                {stops.length} stops
              </Text>
              {' · '}
              {travelLabel}
            </Text>
            <StageIcon
              name={stopsOpen ? 'chevron-up' : 'chevron-down'}
              size={17}
              color={theme.textMuted}
            />
          </Pressable>
        </View>
      </View>

      {stopsOpen &&
        stops.map((stop, idx) => {
          const last = idx === stops.length - 1;
          return (
            <View key={`${stop}-${idx}`} style={styles.stopStep}>
              <View style={styles.tlRail}>
                <View
                  style={[
                    styles.stopLine,
                    { backgroundColor: theme.accentBright },
                  ]}
                />
                <View
                  style={[
                    styles.stopDot,
                    {
                      borderColor: theme.accentBright,
                      backgroundColor: last
                        ? theme.accentBright
                        : theme.surfaceSolid,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.stopLine,
                    { backgroundColor: theme.accentBright },
                  ]}
                />
              </View>
              <View style={styles.stopBody}>
                <Text
                  style={[styles.stopText, { color: theme.textPrimary }]}
                  numberOfLines={1}
                >
                  {cleanStageName(stop)}
                </Text>
              </View>
            </View>
          );
        })}

      <View style={styles.tlStepHead}>
        <View style={styles.tlRail}>
          <View
            style={[
              styles.tlLine,
              styles.tlLineTop,
              { backgroundColor: theme.accentBright },
            ]}
          />
        </View>
        <View style={styles.tlHeadBody}>
          <View
            style={[
              styles.directChip,
              { backgroundColor: theme.surfaceSolidSecondary },
            ]}
          >
            <StageIcon name="check" size={13} color={smart.etaStrong} />
            <Text style={[styles.directText, { color: theme.textSecondary }]}>
              Direct route · no transfers listed in demo dataset
            </Text>
          </View>
        </View>
      </View>

      {/* 4. Alighting */}
      <View style={styles.tlStep}>
        <View style={styles.tlRail}>
          <View style={[styles.tlNode, { backgroundColor: smart.vehicleBg }]}>
            <StageIcon name="flag" size={15} color={smart.vehicleFg} />
          </View>
          <View
            style={[styles.tlLine, { backgroundColor: theme.accentBright }]}
          />
        </View>
        <View style={styles.tlBody}>
          <Text style={[styles.tlKickerAmber, { color: smart.vehicleFg }]}>
            Alight at {arrivalFullLabel}
          </Text>
          <View style={styles.tlHeadingRow}>
            <Text style={[styles.tlTitle, { color: theme.textPrimary }]}>
              {alightStop}
            </Text>
            <Text style={[styles.tlTime, { color: theme.textPrimary }]}>
              {arrivalFullLabel}
            </Text>
          </View>
          <Text style={[styles.tlSub, { color: theme.textSecondary }]}>
            Final listed stop on route {routeNumber} · {destinationArea}. Ask the
            conductor to confirm your drop-off.
          </Text>
        </View>
      </View>

      {/* 5. Destination */}
      <View style={[styles.tlStep, styles.tlStepLast]}>
        <View style={styles.tlRail}>
          <View
            style={[
              styles.tlDestination,
              { backgroundColor: smart.destinationBg },
            ]}
          >
            <View
              style={[
                styles.tlDestinationDot,
                { backgroundColor: smart.destinationDot },
              ]}
            />
          </View>
        </View>
        <View style={styles.tlBodyLast}>
          <Text style={[styles.tlKickerRed, { color: smart.dangerKicker }]}>
            Destination
          </Text>
          <Text style={[styles.tlTitle, { color: theme.textPrimary }]}>
            {destinationName}
          </Text>
          <Text style={[styles.tlSub, { color: theme.textSecondary }]}>
            {destinationArea}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  timeline: {
    paddingTop: 4,
  },
  tlStep: {
    flexDirection: 'row',
    columnGap: 12,
  },
  tlStepLast: {
    marginBottom: 4,
  },
  tlStepHead: {
    flexDirection: 'row',
    columnGap: 12,
  },
  tlRail: {
    width: 38,
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  tlNode: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  tlNodeBus: {
    shadowColor: '#0E7544',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  tlDots: {
    flex: 1,
    width: 0,
    minHeight: 26,
    marginVertical: 4,
    borderLeftWidth: 2.5,
    borderStyle: 'dotted',
  },
  tlLine: {
    flex: 1,
    width: 2.5,
    minHeight: 20,
    marginVertical: 3,
    borderRadius: 2,
  },
  tlLineTop: {
    minHeight: 18,
  },
  tlBody: {
    flex: 1,
    minWidth: 0,
    paddingBottom: 20,
  },
  tlHeadBody: {
    flex: 1,
    minWidth: 0,
    paddingBottom: 2,
  },
  tlBodyLast: {
    flex: 1,
    minWidth: 0,
    paddingBottom: 6,
  },
  tlHeadingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 10,
  },
  tlTitle: {
    flexShrink: 1,
    fontFamily: FONTS.extraBold,
    fontSize: 16.5,
    lineHeight: 22,
    fontWeight: '800',
    letterSpacing: -0.35,
  },
  tlTime: {
    flexShrink: 0,
    fontFamily: FONTS.bold,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  tlName: {
    marginTop: 2,
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  tlWalkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
  },
  tlWalk: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '500',
    fontStyle: 'italic',
    flexShrink: 1,
  },
  walkToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  walkToggleText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
  },
  walkSteps: {
    marginTop: 10,
    gap: 10,
  },
  walkStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  walkStepNum: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  walkStepNumText: {
    fontFamily: FONTS.extraBold,
    fontSize: 10,
    fontWeight: '800',
  },
  walkStepTitle: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  walkStepSub: {
    marginTop: 1,
    fontFamily: FONTS.regular,
    fontSize: 10.5,
    lineHeight: 14,
  },
  tlKickerGreen: {
    marginBottom: 2,
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '700',
  },
  tlKickerAmber: {
    marginBottom: 2,
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '700',
  },
  tlKickerRed: {
    marginBottom: 2,
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '700',
  },
  tlBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 7,
  },
  tlSub: {
    marginTop: 7,
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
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
  stopsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 6,
    paddingBottom: 8,
  },
  stopsToggleText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  stopsToggleStrong: {
    fontFamily: FONTS.extraBold,
    fontWeight: '800',
  },
  stopStep: {
    flexDirection: 'row',
    columnGap: 12,
    minHeight: 32,
  },
  stopLine: {
    flex: 1,
    width: 2.5,
    minHeight: 0,
  },
  stopDot: {
    width: 13,
    height: 13,
    borderRadius: 6.5,
    borderWidth: 2.5,
    flexShrink: 0,
  },
  stopBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    paddingLeft: 2,
  },
  stopText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
  },
  directChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 14,
  },
  directText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '600',
    flexShrink: 1,
  },
  tlDestination: {
    width: 28,
    height: 28,
    marginTop: 4,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tlDestinationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});
