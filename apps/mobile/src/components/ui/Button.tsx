import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Icon as StageIcon } from '../icons';
import { useStageTheme } from '../../theme/themeContext';
import { FONTS, RADIUS, SHADOW } from '../../theme/tokens';

type FeatherName = React.ComponentProps<typeof StageIcon>['name'];

interface ButtonProps {
  label: string;
  onPress?: () => void;
  icon?: FeatherName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  icon,
  variant = 'primary',
  style,
  disabled,
  accessibilityLabel,
}) => {
  const { theme } = useStageTheme();
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';
  const isDanger = variant === 'danger';
  const backgroundColor = isPrimary
    ? theme.accentPrimary
    : isDanger
      ? theme.dangerBg
      : isSecondary
        ? theme.surfaceSolidSecondary
        : 'transparent';
  const color = isPrimary
    ? theme.textOnAccent
    : isDanger
      ? theme.dangerText
      : theme.textPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor,
          borderColor: isSecondary ? theme.borderSubtle : 'transparent',
          opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
          ...(isPrimary ? SHADOW.glow : null),
        },
        style,
      ]}
    >
      {icon ? <StageIcon name={icon} size={17} color={color} /> : null}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
};

interface IconButtonProps {
  icon: FeatherName;
  onPress?: () => void;
  accessibilityLabel: string;
  active?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
  color?: string;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onPress,
  accessibilityLabel,
  active,
  size = 42,
  style,
  color,
}) => {
  const { theme } = useStageTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: active ? theme.accentTint : theme.surfaceSolidSecondary,
          borderColor: active ? theme.accentBorder : theme.borderSubtle,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        },
        style,
      ]}
    >
      <StageIcon
        name={icon}
        size={Math.round(size * 0.44)}
        color={color ?? (active ? theme.accentElectric : theme.textPrimary)}
      />
    </Pressable>
  );
};

interface SegmentedControlProps<T extends string> {
  options: ReadonlyArray<{ value: T; label: string; icon?: FeatherName }>;
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  const { theme } = useStageTheme();
  return (
    <View
      style={[
        styles.segment,
        { backgroundColor: theme.surfaceSolidSecondary, borderColor: theme.borderSubtle },
      ]}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[
              styles.segmentItem,
              active && {
                backgroundColor: theme.surfaceSolid,
                ...SHADOW.card,
              },
            ]}
          >
            {opt.icon ? (
              <StageIcon
                name={opt.icon}
                size={14}
                color={active ? theme.accentElectric : theme.textSecondary}
              />
            ) : null}
            <Text
              style={[
                styles.segmentLabel,
                { color: active ? theme.textPrimary : theme.textSecondary },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 50,
    borderRadius: RADIUS.md,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
  },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    fontWeight: '700',
  },
  iconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  segment: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 38,
    borderRadius: RADIUS.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    fontWeight: '600',
  },
});
