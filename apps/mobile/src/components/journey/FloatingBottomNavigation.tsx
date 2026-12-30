import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon, type IconName } from '../icons';
import { useStageTheme } from '../../theme/themeContext';
import { getSmartComponentTheme } from '../../theme/smartTokens';
import { COMPONENT, FONTS, SHADOW } from '../../theme/tokens';

export interface FloatingNavItem {
  id: string;
  label: string;
  icon: IconName;
  active: boolean;
  badgeCount?: number;
  onPress: () => void;
}

export interface FloatingBottomNavigationProps {
  items: FloatingNavItem[];
  bottomInset?: number;
  accessibilityLabel?: string;
}

const NavTab: React.FC<{ item: FloatingNavItem }> = ({ item }) => {
  const { theme, reduceMotion } = useStageTheme();
  const component = getSmartComponentTheme(theme);
  const progress = useRef(new Animated.Value(item.active ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(item.active ? 1 : 0);
      return;
    }
    Animated.timing(progress, {
      toValue: item.active ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [item.active, progress, reduceMotion]);

  const color = item.active
    ? component.state.selected.icon
    : component.state.unselected.icon;
  const pillBg = item.active ? component.state.selected.bg : 'transparent';

  return (
    <Pressable
      onPress={item.onPress}
      style={({ pressed }) => [styles.tab, pressed && { opacity: 0.85 }]}
      accessibilityRole="tab"
      accessibilityState={{ selected: item.active }}
      accessibilityLabel={`${item.label} tab`}
    >
      <View style={styles.iconWrap}>
        <Animated.View
          style={[
            styles.activePill,
            {
              backgroundColor: pillBg,
              borderColor: item.active
                ? component.state.selected.border
                : 'transparent',
              borderWidth: item.active ? 1 : 0,
              opacity: progress,
              transform: [
                {
                  scale: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.85, 1],
                  }),
                },
              ],
            },
          ]}
        />
        <StageIcon
          name={item.icon}
          size={COMPONENT.icon.lg}
          color={color}
          weight={item.active ? 'fill' : 'regular'}
        />
        {typeof item.badgeCount === 'number' && item.badgeCount > 0 ? (
          <View style={[styles.badge, { backgroundColor: theme.accentPrimary }]}>
            <Text style={[styles.badgeText, { color: theme.textOnAccent }]}>
              {item.badgeCount > 9 ? '9+' : item.badgeCount}
            </Text>
          </View>
        ) : null}
      </View>
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[
          styles.label,
          {
            color,
            fontFamily: item.active ? FONTS.bold : FONTS.semiBold,
            fontWeight: item.active ? '700' : '600',
          },
        ]}
      >
        {item.label}
      </Text>
    </Pressable>
  );
};

/**
 * Floating bottom navigation with a soft selected pill. Selected tabs use
 * Phosphor Fill icons; unselected tabs use Regular.
 */
export const FloatingBottomNavigation: React.FC<
  FloatingBottomNavigationProps
> = ({ items, bottomInset = 0, accessibilityLabel = 'Primary navigation' }) => {
  const { theme } = useStageTheme();
  const component = getSmartComponentTheme(theme);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: component.surface.nav,
          borderColor: component.border.subtle,
          bottom: Math.max(bottomInset, 10),
          ...SHADOW.floating,
        },
      ]}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      {items.map((item) => (
        <NavTab key={item.id} item={item} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 14,
    right: 14,
    alignSelf: 'center',
    maxWidth: 560,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 40,
    borderRadius: COMPONENT.radius.nav,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  tab: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 56,
  },
  iconWrap: {
    width: 56,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    width: 56,
    height: 32,
    borderRadius: COMPONENT.radius.navPill,
    borderWidth: 1,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: FONTS.bold,
    fontSize: 9,
    fontWeight: '800',
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
    includeFontPadding: false,
  },
});
