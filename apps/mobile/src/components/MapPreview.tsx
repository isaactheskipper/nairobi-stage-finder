import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { Icon as StageIcon } from './icons';
import { BoardingStage, Coordinates } from '@stage/shared';
import { useStageTheme } from '../theme/themeContext';
import { FONTS, RADIUS } from '../theme/tokens';

interface MapPreviewProps {
  originCoords: Coordinates;
  stages: BoardingStage[];
  selectedStageId?: string | null;
  onPress?: () => void;
  height?: number;
  label?: string;
  ctaLabel?: string;
  onSelectStage?: (stage: BoardingStage) => void;
  fullBleed?: boolean;
}

const BOUNDS = {
  minLat: -1.2922,
  maxLat: -1.2802,
  minLng: 36.8178,
  maxLng: 36.8298,
};

function project(coords: Coordinates, width: number, height: number) {
  const xRatio = (coords.lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng);
  const yRatio = 1 - (coords.lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat);
  return {
    x: Math.max(18, Math.min(width - 18, xRatio * (width - 36) + 18)),
    y: Math.max(18, Math.min(height - 18, yRatio * (height - 36) + 18)),
  };
}

/** Lightweight stylised CBD map preview (no WebView cost on scrolling screens). */
export const MapPreview: React.FC<MapPreviewProps> = ({
  originCoords,
  stages,
  selectedStageId,
  onPress,
  height = 168,
  label,
  ctaLabel = 'Open map',
  onSelectStage,
  fullBleed = false,
}) => {
  const { theme } = useStageTheme();
  const width = 340;
  const origin = project(originCoords, width, height);
  const visibleStages = stages.slice(0, 6);
  const projected = visibleStages.map((stage) => ({
    stage,
    point: project(stage.coordinates, width, height),
  }));
  const selected = projected.find((p) => p.stage.id === selectedStageId) ?? projected[0];

  return (
    <View
      style={[
        styles.wrap,
        fullBleed && styles.wrapFullBleed,
        { backgroundColor: theme.mapCanvas, borderColor: theme.borderSubtle },
      ]}
    >
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Rect x="0" y="0" width={width} height={height} fill={theme.mapCanvas} />
        {[0.2, 0.4, 0.6, 0.8].map((f) => (
          <Line
            key={`h-${f}`}
            x1="0"
            y1={height * f}
            x2={width}
            y2={height * f}
            stroke={theme.mapGridLine}
            strokeWidth="1"
          />
        ))}
        {[0.15, 0.35, 0.55, 0.75, 0.9].map((f) => (
          <Line
            key={`v-${f}`}
            x1={width * f}
            y1="0"
            x2={width * f}
            y2={height}
            stroke={theme.mapGridLine}
            strokeWidth="1"
          />
        ))}
        <Path
          d={`M ${width * 0.08} ${height * 0.72} C ${width * 0.3} ${height * 0.55}, ${width * 0.55} ${height * 0.5}, ${width * 0.92} ${height * 0.22}`}
          stroke={theme.mapCorridorStroke}
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
        />
        {selected ? (
          <Path
            d={`M ${origin.x} ${origin.y} Q ${(origin.x + selected.point.x) / 2} ${
              Math.min(origin.y, selected.point.y) - 18
            }, ${selected.point.x} ${selected.point.y}`}
            stroke={theme.accentPrimary}
            strokeWidth="2.5"
            strokeDasharray="5 5"
            fill="none"
            strokeLinecap="round"
          />
        ) : null}
        {projected.map(({ stage, point }) => {
          const active = stage.id === selected?.stage.id;
          return (
            <Circle
              key={stage.id}
              cx={point.x}
              cy={point.y}
              r={active ? 7 : 5}
              fill={active ? theme.accentPrimary : theme.mapStageInactive}
              stroke={active ? theme.surfaceSolid : theme.borderStrong}
              strokeWidth="2"
            />
          );
        })}
        <Circle
          cx={origin.x}
          cy={origin.y}
          r="6"
          fill={theme.surfaceSolid}
          stroke={theme.accentPrimary}
          strokeWidth="3"
        />
      </Svg>

      {label ? (
        <View style={[styles.labelPill, { backgroundColor: theme.surfaceSolid }]}>
          <StageIcon name="map-pin" size={12} color={theme.accentPrimary} />
          <Text style={[styles.labelText, { color: theme.textPrimary }]}>
            {label}
          </Text>
        </View>
      ) : null}

      {onPress ? (
        <Pressable
          onPress={onPress}
          style={[styles.cta, { backgroundColor: theme.surfaceSolid }]}
          accessibilityRole="button"
          accessibilityLabel={ctaLabel}
        >
          <Text style={[styles.ctaText, { color: theme.textPrimary }]}>
            {ctaLabel}
          </Text>
          <StageIcon name="arrow-up-right" size={13} color={theme.accentPrimary} />
        </Pressable>
      ) : null}

      {onSelectStage ? (
        <View style={styles.pinRow} pointerEvents="box-none">
          {projected.map(({ stage, point }) => (
            <Pressable
              key={stage.id}
              onPress={() => onSelectStage(stage)}
              hitSlop={10}
              style={[
                styles.pinHit,
                { left: `${(point.x / width) * 100}%`, top: `${(point.y / height) * 100}%` },
              ]}
              accessibilityLabel={`Select ${stage.name}`}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  wrapFullBleed: {
    borderRadius: 0,
    borderWidth: 0,
  },
  labelPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  labelText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    fontWeight: '600',
  },
  cta: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  ctaText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
  },
  pinRow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  pinHit: {
    position: 'absolute',
    width: 28,
    height: 28,
    marginLeft: -14,
    marginTop: -14,
    borderRadius: 14,
  },
});
