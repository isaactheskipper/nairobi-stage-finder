import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon as StageIcon } from '../icons';
import { useStageTheme } from '../../theme/themeContext';
import { getSmartColors } from '../../theme/smartTokens';
import { COMPONENT_ICON, FONTS, RADIUS, SHADOW } from '../../theme/tokens';

export interface JourneySearchPanelProps {
  variant?: 'home' | 'plan';
  originLabel: string;
  onOpenOriginPicker: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  inputLabel?: string;
  onSwap?: () => void;
}

/**
 * Shared origin → destination search panel. `home` renders the white rounded
 * card over the Home body; `plan` renders the translucent selector inside the
 * green Plan your journey header.
 */
export const JourneySearchPanel: React.FC<JourneySearchPanelProps> = ({
  variant = 'home',
  originLabel,
  onOpenOriginPicker,
  query,
  onQueryChange,
  onSubmit,
  placeholder = 'Enter destination or route number',
  inputLabel = 'Destination, stage or route',
  onSwap,
}) => {
  const { theme } = useStageTheme();
  const smart = getSmartColors(theme);
  const [focused, setFocused] = useState(false);
  const isPlan = variant === 'plan';

  if (isPlan) {
    return (
      <View
        style={[
          styles.planPanel,
          {
            backgroundColor: smart.heroPanel,
            borderColor: 'rgba(255, 255, 255, 0.16)',
          },
        ]}
      >
        <View style={styles.planRail}>
          <View style={styles.planPin}>
            <View style={styles.planPinDot} />
          </View>
          <View style={styles.planDots} />
          <View style={styles.planRing} />
        </View>

        <View style={styles.planFields}>
          <Pressable
            onPress={onOpenOriginPicker}
            accessibilityRole="button"
            accessibilityLabel="Change starting point"
            style={styles.planRow}
          >
            <Text style={styles.planValue} numberOfLines={1}>
              {originLabel}
            </Text>
          </Pressable>

          <View style={styles.planDivider} />

          <View style={styles.planRow}>
            <TextInput
              style={styles.planInput}
              value={query}
              onChangeText={onQueryChange}
              onSubmitEditing={onSubmit}
              placeholder={placeholder}
              placeholderTextColor="rgba(255, 255, 255, 0.78)"
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel={inputLabel}
              selectionColor="#FFFFFF"
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => onQueryChange('')}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Clear destination"
                style={styles.planClear}
              >
                <StageIcon name="x" size={17} color="#FFFFFF" />
              </Pressable>
            ) : (
              <Pressable
                onPress={onSubmit}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Search"
                style={styles.planClear}
              >
                <StageIcon name="search" size={16} color="#FFFFFF" />
              </Pressable>
            )}
          </View>
        </View>

        {onSwap ? (
          <Pressable
            onPress={onSwap}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Swap origin and destination"
            style={({ pressed }) => [
              styles.swapBtn,
              { transform: [{ scale: pressed ? 0.94 : 1 }] },
            ]}
          >
            <StageIcon name="repeat" size={19} color="#0E7544" />
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.homeCard,
        {
          backgroundColor: theme.surfaceSolid,
          borderColor: focused ? theme.accentPrimary : theme.borderSubtle,
          ...SHADOW.floating,
        },
      ]}
    >
      <View style={styles.homeRail}>
        <LinearGradient
          colors={smart.pinGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.railPin}
        >
          <StageIcon
            name="map-pin"
            size={COMPONENT_ICON.sm}
            color="#FFFFFF"
          />
        </LinearGradient>
        <View style={[styles.railDots, { borderColor: theme.borderStrong }]} />
        <View
          style={[
            styles.railRing,
            {
              borderColor: theme.accentPrimary,
              backgroundColor: theme.surfaceSolid,
            },
          ]}
        />
      </View>

      <View style={styles.homeFields}>
        <Pressable
          onPress={onOpenOriginPicker}
          accessibilityRole="button"
          accessibilityLabel="Change starting location"
          style={styles.homeRow}
        >
          <Text
            style={[styles.homeValue, { color: theme.textPrimary }]}
            numberOfLines={1}
          >
            {originLabel}
          </Text>
          <StageIcon
            name="chevron-down"
            size={COMPONENT_ICON.md}
            color={theme.textMuted}
          />
        </Pressable>

        <View
          style={[styles.homeDivider, { backgroundColor: theme.borderSubtle }]}
        />

        <View style={styles.homeRow}>
          <TextInput
            style={[styles.homeInput, { color: theme.textPrimary }]}
            value={query}
            onChangeText={onQueryChange}
            onSubmitEditing={onSubmit}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={placeholder}
            placeholderTextColor={theme.inputPlaceholder}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel={inputLabel}
            selectionColor={theme.accentPrimary}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => onQueryChange('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear destination"
              style={[
                styles.homeIconBtn,
                { backgroundColor: theme.surfaceSolidSecondary },
              ]}
            >
              <StageIcon
                name="x-circle"
                size={17}
                color={theme.textSecondary}
              />
            </Pressable>
          ) : (
            <Pressable
              onPress={onSubmit}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Plan this journey"
              style={[
                styles.homeIconBtn,
                { backgroundColor: theme.accentSoft },
              ]}
            >
              <StageIcon name="search" size={16} color={smart.etaStrong} />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  homeCard: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: 24,
    borderWidth: 1,
  },
  homeRail: {
    width: 46,
    alignItems: 'center',
    paddingVertical: 15,
  },
  railPin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railDots: {
    flex: 1,
    minHeight: 14,
    marginVertical: 4,
    borderLeftWidth: 1.5,
    borderStyle: 'dotted',
  },
  railRing: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 5,
    marginVertical: 5,
  },
  homeFields: {
    flex: 1,
    minWidth: 0,
  },
  homeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    minHeight: 56,
    paddingHorizontal: 4,
  },
  homeValue: {
    flex: 1,
    minWidth: 0,
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  homeDivider: {
    height: 1,
    marginHorizontal: 2,
  },
  homeInput: {
    flex: 1,
    minWidth: 0,
    height: 54,
    padding: 0,
    fontFamily: FONTS.medium,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  homeIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  planPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    paddingTop: 11,
    paddingBottom: 11,
    paddingLeft: 13,
    paddingRight: 10,
    borderRadius: 24,
    borderWidth: 1,
  },
  planRail: {
    width: 20,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 9,
  },
  planPin: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planPinDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#0E7544',
  },
  planDots: {
    width: 0,
    height: 22,
    borderLeftWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.55)',
    borderStyle: 'dotted',
  },
  planRing: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 5,
    borderColor: '#FFFFFF',
  },
  planFields: {
    flex: 1,
    minWidth: 0,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 37,
  },
  planValue: {
    flex: 1,
    minWidth: 0,
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  planDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  planInput: {
    flex: 1,
    minWidth: 0,
    height: 37,
    padding: 0,
    fontFamily: FONTS.semiBold,
    fontSize: 14.5,
    lineHeight: 19,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  planClear: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
