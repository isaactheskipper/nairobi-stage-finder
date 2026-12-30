import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from '../icons';
import { useStageTheme } from '../../theme/themeContext';
import { FONTS, RADIUS } from '../../theme/tokens';

interface ChipProps {
  label: string;
  onPress?: () => void;
  active?: boolean;
  icon?: React.ComponentProps<typeof StageIcon>['name'];
  accessibilityLabel?: string;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  onPress,
  active,
  icon,
  accessibilityLabel,
}) => {
  const { theme } = useStageTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: Boolean(active) }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? theme.accentPrimary : theme.surfaceSolid,
          borderColor: active ? theme.accentPrimary : theme.borderSubtle,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      {icon ? (
        <StageIcon
          name={icon}
          size={13}
          color={active ? theme.textOnAccent : theme.textSecondary}
        />
      ) : null}
      <Text
        style={[
          styles.label,
          { color: active ? theme.textOnAccent : theme.textPrimary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
};

export const Pill: React.FC<{
  label: string;
  tone?: 'neutral' | 'accent' | 'warning';
  icon?: React.ComponentProps<typeof StageIcon>['name'];
}> = ({ label, tone = 'neutral', icon }) => {
  const { theme } = useStageTheme();
  const bg =
    tone === 'accent'
      ? theme.accentTint
      : tone === 'warning'
        ? theme.warningBg
        : theme.surfaceSolidSecondary;
  const fg =
    tone === 'accent'
      ? theme.accentPrimary
      : tone === 'warning'
        ? theme.warningText
        : theme.textSecondary;
  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: bg,
          borderColor:
            tone === 'warning'
              ? theme.warningBorder
              : tone === 'accent'
                ? theme.accentBorder
                : theme.borderSubtle,
        },
      ]}
    >
      {icon ? <StageIcon name={icon} size={11} color={fg} /> : null}
      <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  label: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    fontWeight: '600',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  pillText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    fontWeight: '600',
  },
});
