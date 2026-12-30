import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from './icons';
import { useStageTheme } from '../theme/themeContext';
import { FONTS, RADIUS } from '../theme/tokens';
import { BrandLockup } from './BrandLogo';

interface MobileHeaderProps {
  originShortName: string;
  isUsingGps: boolean;
  onPressLocation?: () => void;
  onPressBrand?: () => void;
  /** Status-bar / cutout inset; the header extends underneath it. */
  topInset?: number;
  onHeightChange?: (height: number) => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = React.memo(
  ({
    originShortName,
    isUsingGps,
    onPressLocation,
    onPressBrand,
    topInset = 0,
    onHeightChange,
  }) => {
    const { theme, mode, toggleTheme } = useStageTheme();
    const lastHeightRef = useRef(0);

    return (
      <View
        style={[
          styles.shell,
          {
            backgroundColor: theme.surfaceGlass,
            borderBottomColor: theme.borderSubtle,
          },
        ]}
        onLayout={(e) => {
          const h = Math.round(e.nativeEvent.layout.height);
          if (h > 0 && Math.abs(h - lastHeightRef.current) > 1) {
            lastHeightRef.current = h;
            onHeightChange?.(h);
          }
        }}
        pointerEvents="box-none"
      >
        <View style={[styles.row, { paddingTop: topInset + 10 }]}>
          <View style={styles.left}>
            <Pressable
              onPress={onPressBrand}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="STAGE — Return to Home"
            >
              <BrandLockup size={28} />
            </Pressable>
            <Pressable
              onPress={onPressLocation}
              style={[
                styles.loc,
                {
                  backgroundColor: theme.surfaceSolidSecondary,
                  borderColor: theme.borderSubtle,
                },
              ]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Change starting location"
            >
              <StageIcon
                name={isUsingGps ? 'crosshair' : 'map-pin'}
                size={12}
                color={theme.accentPrimary}
              />
              <Text style={[styles.locText, { color: theme.textPrimary }]}>
                {isUsingGps ? 'Live GPS' : `${originShortName} CBD`}
              </Text>
              <StageIcon name="chevron-down" size={13} color={theme.textSecondary} />
            </Pressable>
          </View>
          <Pressable
            onPress={toggleTheme}
            style={[
              styles.themeBtn,
              {
                backgroundColor: theme.surfaceSolidSecondary,
                borderColor: theme.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Switch to ${mode === 'dark' ? 'light' : 'dark'} theme`}
          >
            <StageIcon
              name={mode === 'dark' ? 'sun' : 'moon'}
              size={18}
              color={theme.textPrimary}
            />
          </Pressable>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  shell: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  left: {
    gap: 6,
  },
  loc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 30,
    paddingLeft: 10,
    paddingRight: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  locText: { fontFamily: FONTS.semiBold, fontSize: 12.5, fontWeight: '600' },
  themeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
