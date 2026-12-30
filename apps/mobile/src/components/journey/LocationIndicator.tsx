import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from '../icons';
import { useStageTheme } from '../../theme/themeContext';
import { getSmartColors } from '../../theme/smartTokens';
import { COMPONENT_ICON, FONTS, RADIUS } from '../../theme/tokens';

export interface LocationIndicatorProps {
  label: string;
  isGpsActive: boolean;
  isGpsLoading?: boolean;
  onPress: () => void;
  /** `hero` = Home header chip; `page` = starting-point card in screen bodies. */
  variant?: 'hero' | 'page';
  eyebrow?: string;
  actionLabel?: string;
  accessibilityLabel?: string;
}

/**
 * Circular location / GPS indicator. Uses Phosphor Crosshair for live GPS and
 * MapPin for a manually selected starting landmark (Regular weight).
 */
export const LocationIndicator: React.FC<LocationIndicatorProps> = ({
  label,
  isGpsActive,
  isGpsLoading = false,
  onPress,
  variant = 'hero',
  eyebrow = 'Starting from',
  actionLabel = 'Change',
  accessibilityLabel = 'Change starting point',
}) => {
  const { theme } = useStageTheme();
  const smart = getSmartColors(theme);
  const displayLabel = isGpsLoading ? 'Locating…' : label;

  if (variant === 'page') {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.pageCard,
          {
            backgroundColor: theme.surfaceSolid,
            borderColor: theme.borderSubtle,
            opacity: pressed ? 0.86 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        <View style={[styles.pageDisc, { backgroundColor: theme.accentTint }]}>
          <StageIcon
            name={isGpsActive ? 'crosshair' : 'map-pin'}
            size={COMPONENT_ICON.md}
            color={theme.accentPrimary}
          />
        </View>
        <View style={styles.pageBody}>
          <Text style={[styles.pageEyebrow, { color: theme.textMuted }]}>
            {eyebrow.toUpperCase()}
          </Text>
          <Text
            style={[styles.pageValue, { color: theme.textPrimary }]}
            numberOfLines={1}
          >
            {displayLabel}
          </Text>
        </View>
        <Text style={[styles.pageAction, { color: theme.accentPrimary }]}>
          {actionLabel}
        </Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.heroChip,
        {
          backgroundColor: smart.heroChip,
          borderColor: smart.heroBorder,
          opacity: pressed ? 0.82 : 1,
        },
      ]}
    >
      <StageIcon
        name={isGpsActive ? 'crosshair' : 'map-pin'}
        size={13}
        color="#FFFFFF"
      />
      <Text style={styles.heroText} numberOfLines={1}>
        {displayLabel}
      </Text>
      <StageIcon name="chevron-down" size={13} color="#FFFFFF" />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  heroText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    fontWeight: '600',
  },
  pageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  pageDisc: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBody: {
    flex: 1,
    minWidth: 0,
  },
  pageEyebrow: {
    fontFamily: FONTS.bold,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  pageValue: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
    fontWeight: '600',
    marginTop: 1,
  },
  pageAction: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
  },
});
