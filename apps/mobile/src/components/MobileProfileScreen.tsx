import React from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from './icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemePreference } from '@stage/shared';
import { useStageTheme } from '../theme/themeContext';
import { FONTS, RADIUS, SHADOW } from '../theme/tokens';
import { SmartScreenHeader } from './SmartScreenHeader';
import { Button, Card, Pill, SegmentedControl } from './ui';
import { ServiceAlertCard } from './journey/ServiceAlertCard';

interface Props {
  themePreference: ThemePreference;
  onChangeThemePreference: (pref: ThemePreference) => void;
  isGpsActive: boolean;
  isGpsLoading: boolean;
  locationMessage: string;
  locationBlocked: boolean;
  permissionBlocked: boolean;
  originName: string;
  onUseLocation: () => void;
  onOpenOriginPicker: () => void;
  onOpenSettings: () => void;
  savedRouteCount: number;
  savedStageCount: number;
  recentSearchCount: number;
  onClearRecentSearches: () => void;
  onClearSaved: () => void;
  reduceMotion: boolean;
  appVersion: string;
}

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  icon: 'smartphone' | 'sun' | 'moon';
}> = [
  { value: 'system', label: 'System', icon: 'smartphone' },
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'dark', label: 'Dark', icon: 'moon' },
];

export const MobileProfileScreen: React.FC<Props> = ({
  themePreference,
  onChangeThemePreference,
  isGpsActive,
  isGpsLoading,
  locationMessage,
  locationBlocked,
  permissionBlocked,
  originName,
  onUseLocation,
  onOpenOriginPicker,
  onOpenSettings,
  savedRouteCount,
  savedStageCount,
  recentSearchCount,
  onClearRecentSearches,
  onClearSaved,
  reduceMotion,
  appVersion,
}) => {
  const { theme, mode } = useStageTheme();
  const insets = useSafeAreaInsets();

  const confirmClearSaved = () => {
    if (savedRouteCount + savedStageCount === 0) return;
    Alert.alert(
      'Clear saved items?',
      'This removes all saved journeys and saved stages from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: onClearSaved },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 118 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <SmartScreenHeader
          eyebrow="Profile"
          title="Settings & appearance"
          subtitle="STAGE works without an account. Your theme, saved items and history stay on this device."
          chips={[
            {
              label: isGpsActive ? 'Live GPS active' : 'Manual starting point',
              icon: isGpsActive ? 'crosshair' : 'map-pin',
            },
            {
              label: mode === 'dark' ? 'Dark appearance' : 'Light appearance',
              icon: mode === 'dark' ? 'moon' : 'sun',
            },
          ]}
        />

        <View style={styles.body}>
      <Card style={{ gap: 12 }}>
        <View style={styles.identityRow}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: theme.accentTint, borderColor: theme.accentBorder },
            ]}
            accessible={false}
          >
            <Image
              source={require('../assets/avatars/untitled-ui-phoenix-baker.png')}
              style={styles.avatarImage}
            />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Text style={[styles.identityName, { color: theme.textPrimary }]}>
              Nairobi commuter
            </Text>
            <Text style={[styles.identitySub, { color: theme.textSecondary }]}>
              STAGE works without an account. Your theme, saved items and
              history stay on this device.
            </Text>
          </View>
        </View>
        <View style={styles.pillRow}>
          <Pill
            label={isGpsActive ? 'Live GPS active' : 'Manual starting point'}
            tone={isGpsActive ? 'accent' : 'neutral'}
            icon={isGpsActive ? 'crosshair' : 'map-pin'}
          />
          <Pill
            label={mode === 'dark' ? 'Dark appearance' : 'Light appearance'}
            icon={mode === 'dark' ? 'moon' : 'sun'}
          />
        </View>
      </Card>

      <View style={{ gap: 10 }}>
        <Text style={[styles.section, { color: theme.textSecondary }]}>
          APPEARANCE
        </Text>
        <Card style={{ gap: 12 }}>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={themePreference}
            onChange={onChangeThemePreference}
            accessibilityLabel="Theme preference"
          />
          <Text style={[styles.helper, { color: theme.textSecondary }]}>
            {themePreference === 'system'
              ? `Following your device setting. STAGE is currently ${mode}.`
              : `Always using the ${themePreference} theme, regardless of your device setting.`}
          </Text>
        </Card>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={[styles.section, { color: theme.textSecondary }]}>
          LOCATION
        </Text>
        <Card style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Starting point
              </Text>
              <Text
                style={[styles.helper, { color: theme.textSecondary }]}
                numberOfLines={2}
              >
                {isGpsActive
                  ? 'Using your live device location for walk times.'
                  : originName}
              </Text>
            </View>
            <StageIcon
              name={isGpsActive ? 'crosshair' : 'map-pin'}
              size={20}
              color={theme.accentPrimary}
            />
          </View>

          {locationBlocked ? (
            <Text style={[styles.helper, { color: theme.warningText }]}>
              {locationMessage}
            </Text>
          ) : null}

          <View style={{ gap: 8 }}>
            <Button
              label={
                isGpsLoading
                  ? 'Finding your location…'
                  : isGpsActive
                    ? 'Refresh live location'
                    : 'Use my current location'
              }
              icon="crosshair"
              variant={isGpsActive ? 'secondary' : 'primary'}
              onPress={onUseLocation}
              disabled={isGpsLoading}
            />
            <View style={styles.twoUp}>
              <Button
                label="Change starting point"
                icon="map-pin"
                variant="secondary"
                onPress={onOpenOriginPicker}
                style={{ flex: 1 }}
              />
              {permissionBlocked ? (
                <Button
                  label="Settings"
                  icon="settings"
                  variant="secondary"
                  onPress={onOpenSettings}
                  style={{ flex: 1 }}
                />
              ) : null}
            </View>
          </View>
        </Card>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={[styles.section, { color: theme.textSecondary }]}>
          YOUR DATA
        </Text>
        <Card style={{ gap: 0, paddingVertical: 4 }}>
          <View style={styles.dataRow}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              Saved journeys
            </Text>
            <Text style={[styles.dataValue, { color: theme.textSecondary }]}>
              {savedRouteCount}
            </Text>
          </View>
          <View
            style={[styles.dataRow, { borderTopColor: theme.borderSubtle, borderTopWidth: StyleSheet.hairlineWidth }]}
          >
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              Saved stages
            </Text>
            <Text style={[styles.dataValue, { color: theme.textSecondary }]}>
              {savedStageCount}
            </Text>
          </View>
          <View
            style={[styles.dataRow, { borderTopColor: theme.borderSubtle, borderTopWidth: StyleSheet.hairlineWidth }]}
          >
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              Recent searches
            </Text>
            <View style={styles.dataRight}>
              <Text style={[styles.dataValue, { color: theme.textSecondary }]}>
                {recentSearchCount}
              </Text>
              {recentSearchCount > 0 ? (
                <Pressable
                  onPress={onClearRecentSearches}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Clear recent searches"
                >
                  <Text style={[styles.link, { color: theme.accentPrimary }]}>
                    Clear
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
          <View
            style={[styles.dataRow, { borderTopColor: theme.borderSubtle, borderTopWidth: StyleSheet.hairlineWidth }]}
          >
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              Reduce motion
            </Text>
            <Text style={[styles.dataValue, { color: theme.textSecondary }]}>
              {reduceMotion ? 'On' : 'Off'}
            </Text>
          </View>
          <Pressable
            onPress={confirmClearSaved}
            disabled={savedRouteCount + savedStageCount === 0}
            style={[
              styles.dataRow,
              {
                borderTopColor: theme.borderSubtle,
                borderTopWidth: StyleSheet.hairlineWidth,
                opacity: savedRouteCount + savedStageCount === 0 ? 0.45 : 1,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Clear all saved journeys and stages"
          >
            <Text style={[styles.rowTitle, { color: theme.dangerText }]}>
              Clear saved journeys & stages
            </Text>
            <StageIcon name="trash-2" size={16} color={theme.dangerText} />
          </Pressable>
        </Card>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={[styles.section, { color: theme.textSecondary }]}>
          ABOUT
        </Text>
        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
              STAGE Nairobi
            </Text>
            <Text style={[styles.dataValue, { color: theme.textSecondary }]}>
              v{appVersion}
            </Text>
          </View>
          <Text style={[styles.helper, { color: theme.textSecondary }]}>
            Route, stage, walking and operator details come from the demo
            dataset for interface evaluation. Confirm on the ground before
            boarding. Live vehicle tracking and payments are not part of STAGE.
          </Text>
          <ServiceAlertCard tone="warning" icon="shield">
            Fares are not shown because no reliable fare source is connected.
          </ServiceAlertCard>
        </Card>
      </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 26,
    gap: 18,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 58,
    height: 58,
    borderRadius: 29,
  },
  identityName: {
    fontFamily: FONTS.extraBold,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  identitySub: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  section: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  helper: {
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    fontWeight: '600',
  },
  twoUp: {
    flexDirection: 'row',
    gap: 8,
  },
  dataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 48,
    paddingVertical: 10,
  },
  dataRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dataValue: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    fontWeight: '600',
  },
  link: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
});
