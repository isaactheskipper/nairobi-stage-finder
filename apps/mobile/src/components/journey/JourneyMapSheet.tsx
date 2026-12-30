import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStageTheme } from '../../theme/themeContext';
import { getSmartComponentTheme } from '../../theme/smartTokens';
import { COMPONENT, SHADOW } from '../../theme/tokens';

export interface JourneyMapSheetProps {
  /** Full-bleed map region (MapPreview + floating controls). */
  map: React.ReactNode;
  /** Sheet body: summary, alerts, timeline and route details. */
  children: React.ReactNode;
  /** Optional sticky action bar pinned to the bottom of the screen. */
  bottomBar?: React.ReactNode;
}

/**
 * Shared map-top + overlapping bottom-sheet layout used by Journey Details on
 * mobile. Handles scroll padding, grab handle, sheet surface tokens and the
 * bottom action bar safe area.
 */
export const JourneyMapSheet: React.FC<JourneyMapSheetProps> = ({
  map,
  children,
  bottomBar,
}) => {
  const { theme } = useStageTheme();
  const component = getSmartComponentTheme(theme);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        {map}
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: component.surface.sheet,
              borderTopColor: component.border.subtle,
              ...SHADOW.sheet,
            },
          ]}
        >
          <View style={[styles.grab, { backgroundColor: theme.borderStrong }]} />
          {children}
        </View>
      </ScrollView>

      {bottomBar ? (
        <View
          style={[
            styles.stickyBar,
            {
              backgroundColor: theme.navSurface,
              borderTopColor: theme.borderSubtle,
              paddingBottom: Math.max(insets.bottom, 10),
            },
          ]}
        >
          {bottomBar}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  sheet: {
    marginTop: -26,
    paddingTop: 8,
    paddingHorizontal: COMPONENT.spacing.sheetX,
    paddingBottom: 26,
    borderTopLeftRadius: COMPONENT.radius.sheet,
    borderTopRightRadius: COMPONENT.radius.sheet,
    borderTopWidth: 1,
    zIndex: 20,
  },
  grab: {
    width: 42,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
  },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    zIndex: 30,
  },
});
