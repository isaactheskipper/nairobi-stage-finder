import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useStageTheme } from '../../theme/themeContext';
import { RADIUS, SHADOW } from '../../theme/tokens';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'elevated' | 'muted' | 'accent' | 'inset';
  padded?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  tone = 'elevated',
  padded = true,
}) => {
  const { theme } = useStageTheme();
  const backgroundColor =
    tone === 'muted'
      ? theme.surfaceSolidSecondary
      : tone === 'accent'
        ? theme.accentTint
        : tone === 'inset'
          ? theme.surfaceInset
          : theme.surfaceSolid;
  return (
    <View
      style={[
        styles.card,
        padded && styles.padded,
        {
          backgroundColor,
          borderColor: tone === 'accent' ? theme.accentBorder : theme.borderSubtle,
          ...(tone === 'elevated' ? SHADOW.card : null),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

interface PressableCardProps extends CardProps {
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link';
  selected?: boolean;
}

export const PressableCard: React.FC<PressableCardProps> = ({
  children,
  style,
  tone = 'elevated',
  padded = true,
  onPress,
  accessibilityLabel,
  accessibilityRole = 'button',
  selected,
}) => {
  const { theme } = useStageTheme();
  const backgroundColor =
    tone === 'muted'
      ? theme.surfaceSolidSecondary
      : tone === 'accent'
        ? theme.accentTint
        : tone === 'inset'
          ? theme.surfaceInset
          : theme.surfaceSolid;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: Boolean(selected) }}
      style={({ pressed }) => [
        styles.card,
        padded && styles.padded,
        {
          backgroundColor,
          borderColor: selected
            ? theme.accentElectric
            : tone === 'accent'
              ? theme.accentBorder
              : theme.borderSubtle,
          ...(tone === 'elevated' ? SHADOW.card : null),
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  padded: {
    padding: 16,
  },
});
