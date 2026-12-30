import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from './icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BoardingStage, cleanStageName, SearchMatchResult } from '@stage/shared';
import { useStageTheme } from '../theme/themeContext';
import { FONTS, RADIUS, SHADOW } from '../theme/tokens';
import { MobileRouteCard } from './MobileRouteCard';
import { SmartScreenHeader } from './SmartScreenHeader';
import { EmptyState } from './ui';
import { StageInformationCard } from './journey/StageInformationCard';

interface Props {
  matches: SearchMatchResult[];
  onSelectRoute: (m: SearchMatchResult) => void;
  onToggleSave: (routeId: string) => void;
  savedStages?: BoardingStage[];
  onToggleSaveStage?: (stageId: string) => void;
  onExplore?: () => void;
}

/**
 * Saved journeys + saved boarding stages. Saved stages are listed first with
 * direct access when a route from the catalogue boards there, otherwise they
 * remain visible as bookmarked stage references.
 */
export const MobileSavedScreen: React.FC<Props> = React.memo(
  ({
    matches,
    onSelectRoute,
    onToggleSave,
    savedStages = [],
    onToggleSaveStage,
    onExplore,
  }) => {
    const { theme } = useStageTheme();
    const insets = useSafeAreaInsets();
    const savedCount = matches.length + savedStages.length;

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
            eyebrow="Saved journeys"
            title="Your saved journeys & stages"
            subtitle="Bookmarked routes and boarding stages stay on this device for quick access."
            chips={[
              {
                label: `${matches.length} ${
                  matches.length === 1 ? 'journey' : 'journeys'
                }`,
                icon: 'bookmark',
              },
              {
                label: `${savedStages.length} ${
                  savedStages.length === 1 ? 'stage' : 'stages'
                }`,
                icon: 'map-pin',
              },
            ]}
          />

          <View style={styles.body}>
        {savedCount === 0 ? (
          <EmptyState
            icon="bookmark"
            title="Nothing saved yet"
            description="Tap the bookmark on any route or stage to keep it here for quick access, even offline."
            actionLabel={onExplore ? 'Explore routes' : undefined}
            onAction={onExplore}
          />
        ) : (
          <>
            {savedStages.length > 0 && (
              <View style={{ gap: 10 }}>
                <Text style={[styles.section, { color: theme.textSecondary }]}>
                  SAVED STAGES
                </Text>
                {savedStages.map((stage) => {
                  const stageShort = cleanStageName(stage.name);
                  return (
                    <StageInformationCard
                      key={stage.id}
                      title={stageShort}
                      subtitle={stage.streetAddress}
                      landmark={stage.nearestLandmark}
                      leading={
                        <View
                          style={[
                            styles.stageIcon,
                            { backgroundColor: theme.accentTint },
                          ]}
                        >
                          <StageIcon
                            name="map-pin"
                            size={17}
                            color={theme.accentPrimary}
                          />
                        </View>
                      }
                      saved
                      onToggleSave={
                        onToggleSaveStage
                          ? () => onToggleSaveStage(stage.id)
                          : undefined
                      }
                      accessibilityLabel={`Saved boarding stage ${stageShort}, ${stage.streetAddress}`}
                    />
                  );
                })}
              </View>
            )}

            {matches.length > 0 && (
              <View style={{ gap: 10 }}>
                <Text style={[styles.section, { color: theme.textSecondary }]}>
                  SAVED JOURNEYS
                </Text>
                {matches.map((m) => (
                  <MobileRouteCard
                    key={m.route.id}
                    match={m}
                    variant="result"
                    onSelectMatch={onSelectRoute}
                    saved
                    onToggleSaveRoute={onToggleSave}
                  />
                ))}
              </View>
            )}
          </>
        )}
          </View>
        </ScrollView>
      </View>
    );
  }
);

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
  section: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  stageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
  },
  stageIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageName: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    fontWeight: '700',
  },
  stageSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 2,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
