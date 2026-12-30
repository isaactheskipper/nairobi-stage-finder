import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon as StageIcon } from './icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStageTheme } from '../theme/themeContext';
import { FONTS, RADIUS } from '../theme/tokens';
import { getSmartColors, SMART_GRADIENTS } from '../theme/smartTokens';

type FeatherName = React.ComponentProps<typeof StageIcon>['name'];

export interface SmartHeaderChip {
  label: string;
  icon: FeatherName;
  onPress?: () => void;
  accessibilityLabel?: string;
}

interface SmartScreenHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  chips?: SmartHeaderChip[];
  onBack?: () => void;
}

/**
 * Shared green header for supporting mobile screens (Nearby stages, All routes,
 * Saved, Profile). Mirrors the web `.sm-screen-header` pattern including the
 * weather/theme toggle that keeps the reference's top-right control.
 */
export const SmartScreenHeader: React.FC<SmartScreenHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  chips,
  onBack,
}) => {
  const { theme, mode, toggleTheme } = useStageTheme();
  const insets = useSafeAreaInsets();
  const smart = getSmartColors(theme);

  return (
    <LinearGradient
      colors={smart.heroStops}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + 16 }]}
    >
      <View
        pointerEvents="none"
        style={[styles.decor, { backgroundColor: SMART_GRADIENTS.headerDecor }]}
      />
      <View style={styles.row}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => [
              styles.themeBtn,
              {
                backgroundColor: smart.heroChip,
                borderColor: smart.heroBorder,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <StageIcon name="arrow-left" size={20} color={smart.onHero} />
          </Pressable>
        ) : null}
        <View style={styles.titleWrap}>
          <Text style={[styles.eyebrow, { color: smart.onHeroEyebrow }]}>
            {eyebrow}
          </Text>
          <Text style={[styles.title, { color: smart.onHero }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: smart.onHeroSoft }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Pressable
          onPress={toggleTheme}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Switch to ${
            mode === 'dark' ? 'light' : 'dark'
          } theme`}
          style={({ pressed }) => [
            styles.themeBtn,
            {
              backgroundColor: smart.heroChip,
              borderColor: smart.heroBorder,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <StageIcon
            name={mode === 'dark' ? 'sun' : 'moon'}
            size={18}
            color={smart.onHero}
          />
        </Pressable>
      </View>

      {chips && chips.length > 0 ? (
        <View style={styles.chips}>
          {chips.map((chip) => {
            const content = (
              <>
                <StageIcon name={chip.icon} size={13} color={smart.onHero} />
                <Text style={[styles.chipText, { color: smart.onHero }]}>
                  {chip.label}
                </Text>
              </>
            );
            if (chip.onPress) {
              return (
                <Pressable
                  key={chip.label}
                  onPress={chip.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={chip.accessibilityLabel ?? chip.label}
                  style={({ pressed }) => [
                    styles.chip,
                    {
                      backgroundColor: smart.heroChip,
                      borderColor: smart.heroBorder,
                      opacity: pressed ? 0.82 : 1,
                    },
                  ]}
                >
                  {content}
                </Pressable>
              );
            }
            return (
              <View
                key={chip.label}
                style={[
                  styles.chip,
                  {
                    backgroundColor: smart.heroChip,
                    borderColor: smart.heroBorder,
                  },
                ]}
              >
                {content}
              </View>
            );
          })}
        </View>
      ) : null}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 18,
    paddingBottom: 24,
    overflow: 'hidden',
  },
  decor: {
    position: 'absolute',
    right: -64,
    top: -74,
    width: 210,
    height: 210,
    borderRadius: 105,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  title: {
    fontFamily: FONTS.extraBold,
    fontSize: 23,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    lineHeight: 17.5,
    fontWeight: '500',
    marginTop: 4,
  },
  themeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  chips: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    fontWeight: '600',
  },
});
