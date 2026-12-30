import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon as StageIcon } from './icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BoardingStage,
  cleanStageName,
  Coordinates,
  NAIROBI_DEMO_STAGES,
  SearchMatchResult,
} from '@stage/shared';
import { useStageTheme } from '../theme/themeContext';
import { FONTS, RADIUS, SHADOW } from '../theme/tokens';
import { MapPreview } from './MapPreview';
import { SmartScreenHeader } from './SmartScreenHeader';
import { RouteBadge } from './ui/RouteBadge';
import { Chip, EmptyState } from './ui';
import { formatWalkDistance } from '../utils/destinations';
import { LocationIndicator } from './journey/LocationIndicator';
import { StageInformationCard } from './journey/StageInformationCard';

interface Props {
  allMatches: SearchMatchResult[];
  originName: string;
  originCoords: Coordinates;
  isGpsActive: boolean;
  gpsLoading: boolean;
  onOpenOriginPicker: () => void;
  onSelectRoute: (m: SearchMatchResult) => void;
  savedStageIds: string[];
  onToggleSaveStage: (stageId: string) => void;
  onBack?: () => void;
}

type StageFilter = 'All' | 'Covered' | 'Saved';

interface StageGroup {
  stage: BoardingStage;
  matches: SearchMatchResult[];
  nearest: SearchMatchResult;
  stageSaved: boolean;
}

/**
 * Nearby stages — every boarding stage from the shared catalogue, grouped with
 * its real served routes and sorted by walking distance from the active origin.
 */
export const MobileNearbyScreen: React.FC<Props> = ({
  allMatches,
  originName,
  originCoords,
  isGpsActive,
  gpsLoading,
  onOpenOriginPicker,
  onSelectRoute,
  savedStageIds,
  onToggleSaveStage,
  onBack,
}) => {
  const { theme } = useStageTheme();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<StageFilter>('All');
  const [expandedStageId, setExpandedStageId] = useState<string | null>(null);

  const groups = useMemo<StageGroup[]>(() => {
    const byStage = new Map<string, SearchMatchResult[]>();
    for (const m of allMatches) {
      const list = byStage.get(m.stage.id) ?? [];
      list.push(m);
      byStage.set(m.stage.id, list);
    }
    const known = new Set(NAIROBI_DEMO_STAGES.map((s) => s.id));
    const entries: StageGroup[] = [];
    for (const stage of NAIROBI_DEMO_STAGES) {
      const matches = (byStage.get(stage.id) ?? []).slice().sort(
        (a, b) =>
          (a.walking?.totalDistanceMeters ?? 0) -
          (b.walking?.totalDistanceMeters ?? 0)
      );
      if (matches.length === 0) continue;
      entries.push({
        stage,
        matches,
        nearest: matches[0],
        stageSaved: savedStageIds.includes(stage.id),
      });
    }
    // Include any stage referenced by data that isn't in the static list.
    for (const [id, matches] of byStage.entries()) {
      if (known.has(id) || matches.length === 0) continue;
      entries.push({
        stage: matches[0].stage,
        matches,
        nearest: matches[0],
        stageSaved: savedStageIds.includes(id),
      });
    }
    return entries.sort(
      (a, b) =>
        (a.nearest.walking?.totalDistanceMeters ?? 0) -
        (b.nearest.walking?.totalDistanceMeters ?? 0)
    );
  }, [allMatches, savedStageIds]);

  const visibleGroups = useMemo(() => {
    if (filter === 'Covered') {
      return groups.filter((g) => g.stage.shelterAvailable);
    }
    if (filter === 'Saved') {
      return groups.filter((g) => g.stageSaved);
    }
    return groups;
  }, [filter, groups]);

  const stageCoords = useMemo(
    () => groups.map((g) => g.stage.coordinates),
    [groups]
  );

  const nearestGroup = visibleGroups[0];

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
          eyebrow="Nearby stages"
          title="Boarding stages near you"
          subtitle={`Walking distances from ${
            isGpsActive ? 'your live location' : originName
          }`}
          onBack={onBack}
          chips={[
            {
              label: gpsLoading
                ? 'Locating…'
                : isGpsActive
                  ? 'Live GPS'
                  : originName,
              icon: isGpsActive ? 'crosshair' : 'map-pin',
              onPress: onOpenOriginPicker,
              accessibilityLabel: 'Change starting point',
            },
            {
              label: `${groups.length} stages`,
              icon: 'map-pin',
            },
          ]}
        />

        <View style={styles.body}>
      <LocationIndicator
        variant="page"
        isGpsActive={isGpsActive}
        isGpsLoading={gpsLoading}
        label={isGpsActive ? 'My live location' : originName}
        onPress={onOpenOriginPicker}
        accessibilityLabel="Change starting point"
      />

      {stageCoords.length > 0 && nearestGroup ? (
        <MapPreview
          originCoords={originCoords}
          stages={groups.map((g) => g.stage)}
          selectedStageId={nearestGroup.stage.id}
          height={186}
          label={`${groups.length} stages · ${isGpsActive ? 'Live GPS' : originName}`}
          ctaLabel="Open details"
          onPress={() => onSelectRoute(nearestGroup.nearest)}
          onSelectStage={(stage) => {
            const group = groups.find((g) => g.stage.id === stage.id);
            if (group) onSelectRoute(group.nearest);
          }}
        />
      ) : null}

      <View style={styles.filterRow}>
        {(['All', 'Covered', 'Saved'] as StageFilter[]).map((f) => (
          <Chip
            key={f}
            label={
              f === 'All'
                ? `All · ${groups.length}`
                : f === 'Covered'
                  ? 'Covered'
                  : `Saved · ${groups.filter((g) => g.stageSaved).length}`
            }
            active={filter === f}
            icon={
              f === 'All'
                ? 'layers'
                : f === 'Covered'
                  ? 'umbrella'
                  : 'bookmark'
            }
            onPress={() => setFilter(f)}
          />
        ))}
      </View>

      {visibleGroups.length === 0 ? (
        <EmptyState
          icon="map-pin"
          title={
            filter === 'Saved' ? 'No saved stages yet' : 'No matching stages'
          }
          description={
            filter === 'Saved'
              ? 'Tap the bookmark on any stage to keep it handy here.'
              : 'Try another filter or change your starting point.'
          }
          actionLabel={filter !== 'All' ? 'Show all stages' : undefined}
          onAction={filter !== 'All' ? () => setFilter('All') : undefined}
        />
      ) : (
        <View style={{ gap: 12 }}>
          {visibleGroups.map((group, index) => {
            const { stage, matches, nearest, stageSaved } = group;
            const expanded = expandedStageId === stage.id;
            const stageShort = cleanStageName(stage.name);
            const routeCount = matches.length;
            return (
              <StageInformationCard
                key={stage.id}
                title={stageShort}
                subtitle={stage.streetAddress}
                accessibilityLabel={`${stageShort}, ${nearest.walking.estimatedMinutes} minutes walk, ${routeCount} routes`}
                leading={
                  <View
                    style={[
                      styles.indexBadge,
                      {
                        backgroundColor:
                          index === 0
                            ? theme.accentPrimary
                            : theme.surfaceSolidSecondary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.indexText,
                        {
                          color:
                            index === 0
                              ? theme.textOnAccent
                              : theme.textSecondary,
                        },
                      ]}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </Text>
                  </View>
                }
                meta={
                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <StageIcon
                        name="footprints"
                        size={12}
                        color={theme.accentPrimary}
                      />
                      <Text
                        style={[styles.metaStrong, { color: theme.accentPrimary }]}
                      >
                        {nearest.walking.estimatedMinutes} min walk ·{' '}
                        {formatWalkDistance(
                          nearest.walking.totalDistanceMeters
                        )}
                      </Text>
                    </View>
                    <View style={styles.metaItem}>
                      <StageIcon
                        name="truck"
                        size={12}
                        color={theme.textSecondary}
                      />
                      <Text
                        style={[styles.metaText, { color: theme.textSecondary }]}
                      >
                        {routeCount} {routeCount === 1 ? 'route' : 'routes'}
                      </Text>
                    </View>
                    {stage.shelterAvailable ? (
                      <View style={styles.metaItem}>
                        <StageIcon
                          name="umbrella"
                          size={12}
                          color={theme.textSecondary}
                        />
                        <Text
                          style={[styles.metaText, { color: theme.textSecondary }]}
                        >
                          Shelter
                        </Text>
                      </View>
                    ) : null}
                  </View>
                }
                saved={stageSaved}
                onToggleSave={() => onToggleSaveStage(stage.id)}
                onPress={() =>
                  setExpandedStageId(expanded ? null : stage.id)
                }
                expanded={expanded}
                onToggleExpand={() =>
                  setExpandedStageId(expanded ? null : stage.id)
                }
                expandLabel={
                  expanded ? 'Hide routes' : `View all ${routeCount} routes`
                }
              >
                {!expanded ? (
                  <View style={styles.previewRow}>
                    {matches.slice(0, 4).map((m) => (
                      <Pressable
                        key={m.route.id}
                        onPress={() => onSelectRoute(m)}
                        style={[
                          styles.routeChip,
                          {
                            backgroundColor: theme.surfaceSolidSecondary,
                            borderColor: theme.borderSubtle,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Route ${m.route.routeNumber} to ${m.route.destinationName}`}
                      >
                        <Text
                          style={[
                            styles.routeChipNum,
                            { color: theme.accentPrimary },
                          ]}
                        >
                          {m.route.routeNumber}
                        </Text>
                        <Text
                          style={[
                            styles.routeChipText,
                            { color: theme.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          {m.route.destinationName.split(' / ')[0]}
                        </Text>
                      </Pressable>
                    ))}
                    {matches.length > 4 ? (
                      <Text
                        style={[styles.moreText, { color: theme.textMuted }]}
                      >
                        +{matches.length - 4}
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <View
                    style={[
                      styles.routeList,
                      { borderTopColor: theme.borderSubtle },
                    ]}
                  >
                    {matches.map((m) => (
                      <Pressable
                        key={m.route.id}
                        onPress={() => onSelectRoute(m)}
                        style={styles.routeRow}
                        accessibilityRole="button"
                        accessibilityLabel={`Route ${m.route.routeNumber} to ${m.route.destinationName}, board at this stage`}
                      >
                        <RouteBadge value={m.route.routeNumber} size={38} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text
                            style={[
                              styles.routeRowTitle,
                              { color: theme.textPrimary },
                            ]}
                            numberOfLines={1}
                          >
                            {m.route.destinationName}
                          </Text>
                          <Text
                            style={[
                              styles.routeRowSub,
                              { color: theme.textSecondary },
                            ]}
                            numberOfLines={1}
                          >
                            {m.route.travelTimeSummary} ·{' '}
                            {m.walking.estimatedMinutes} min walk
                          </Text>
                        </View>
                        <StageIcon
                          name="chevron-right"
                          size={17}
                          color={theme.textMuted}
                        />
                      </Pressable>
                    ))}
                  </View>
                )}
              </StageInformationCard>
            );
          })}
        </View>
      )}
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
    gap: 14,
  },
  originBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  originIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  originLabel: {
    fontFamily: FONTS.bold,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  originValue: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
    fontWeight: '600',
    marginTop: 1,
  },
  originAction: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
  },
  indexBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  stageName: {
    fontFamily: FONTS.bold,
    fontSize: 15.5,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  stageStreet: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaStrong: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontWeight: '700',
  },
  metaText: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    fontWeight: '500',
  },
  saveBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  previewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 14,
    paddingBottom: 4,
  },
  routeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    maxWidth: 170,
  },
  routeChipNum: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
  },
  routeChipText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    fontWeight: '500',
    flexShrink: 1,
  },
  moreText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    alignSelf: 'center',
  },
  routeList: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 2,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
  },
  routeRowTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
    fontWeight: '600',
  },
  routeRowSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    marginTop: 1,
  },
  expandToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
  },
  expandText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
  },
});
