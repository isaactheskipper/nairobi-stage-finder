import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from '../icons';
import { useStageTheme } from '../../theme/themeContext';
import { getSmartColors } from '../../theme/smartTokens';
import { COMPONENT_ICON, FONTS, RADIUS } from '../../theme/tokens';

export interface TransportModeIndicatorProps {
  walkLabel: string;
  routeNumber: string;
  vehicleLabel: string;
  /** `card` is used in journey option cards; `summary` in journey details. */
  variant?: 'card' | 'summary';
}

/**
 * Walk → bus → route badge → vehicle badge sequence shared by route cards and
 * journey detail summaries. Icons use Phosphor Regular (informational state).
 */
export const TransportModeIndicator: React.FC<TransportModeIndicatorProps> = ({
  walkLabel,
  routeNumber,
  vehicleLabel,
  variant = 'card',
}) => {
  const { theme } = useStageTheme();
  const smart = getSmartColors(theme);
  const iconSize = variant === 'summary' ? 14 : 14;

  return (
    <View
      style={styles.legs}
      accessibilityLabel={`Walk ${walkLabel}, then route ${routeNumber}, ${vehicleLabel}`}
    >
      <View style={styles.leg}>
        <StageIcon
          name="footprints"
          size={iconSize}
          color={theme.textSecondary}
        />
        <Text style={[styles.legText, { color: theme.textSecondary }]}>
          {walkLabel}
        </Text>
      </View>
      <StageIcon
        name="chevron-right"
        size={COMPONENT_ICON.xs}
        color={theme.textMuted}
        style={styles.legChevron}
      />
      <StageIcon name="truck" size={15} color={theme.textPrimary} />
      <View style={[styles.pill, { backgroundColor: smart.routeBg }]}>
        <Text style={[styles.pillText, { color: smart.routeFg }]}>
          {routeNumber}
        </Text>
      </View>
      <StageIcon
        name="chevron-right"
        size={COMPONENT_ICON.xs}
        color={theme.textMuted}
        style={styles.legChevron}
      />
      <View style={[styles.pill, { backgroundColor: smart.vehicleBg }]}>
        <Text style={[styles.pillText, { color: smart.vehicleFg }]}>
          {vehicleLabel}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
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
    borderRadius: RADIUS.xs,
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
});
