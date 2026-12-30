import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon as StageIcon } from '../icons';
import { useStageTheme } from '../../theme/themeContext';
import { getSmartColors } from '../../theme/smartTokens';
import { COMPONENT_ICON, FONTS } from '../../theme/tokens';

export interface RecentDestinationRowProps {
  name: string;
  sub: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof StageIcon>['name'];
  showDivider?: boolean;
}

/**
 * Reusable row for Recently searched / Suggested places lists, matching the
 * web RecentDestinationRow. The green gradient pin disc is a circular icon
 * container; the MapPin glyph uses Phosphor Regular weight.
 */
export const RecentDestinationRow: React.FC<RecentDestinationRowProps> = ({
  name,
  sub,
  onPress,
  icon = 'map-pin',
  showDivider = false,
}) => {
  const { theme } = useStageTheme();
  const smart = getSmartColors(theme);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: theme.surfaceSolidSecondary },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${sub}`}
    >
      <LinearGradient
        colors={smart.pinGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconDisc}
      >
        <StageIcon name={icon} size={17} color="#FFFFFF" />
      </LinearGradient>
      <View style={styles.textCol}>
        <Text
          style={[styles.name, { color: theme.textPrimary }]}
          numberOfLines={1}
        >
          {name}
        </Text>
        <Text
          style={[styles.sub, { color: theme.textSecondary }]}
          numberOfLines={1}
        >
          {sub}
        </Text>
      </View>
      {showDivider ? (
        <View
          style={[styles.divider, { backgroundColor: theme.borderSubtle }]}
        />
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 66,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  iconDisc: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    lineHeight: 19,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16.5,
  },
  divider: {
    position: 'absolute',
    left: 66,
    right: 16,
    bottom: 0,
    height: 1,
  },
});
