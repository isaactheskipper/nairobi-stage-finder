import React from 'react';
import { STAGE_NAV_ITEMS, StageViewMode } from '@stage/shared';
import type { IconName } from './icons';
import { FloatingBottomNavigation } from './journey/FloatingBottomNavigation';

interface BottomNavBarProps {
  activeMode: StageViewMode;
  onSelectMode: (mode: StageViewMode) => void;
  bottomInset?: number;
  savedCount?: number;
}

const ICONS: Record<string, IconName> = {
  overview: 'home',
  search: 'search',
  nearby: 'map-pin',
  saved: 'bookmark',
  profile: 'user',
};

/**
 * App-level wrapper that maps shared navigation items onto the reusable
 * FloatingBottomNavigation component.
 */
export const BottomNavBar: React.FC<BottomNavBarProps> = React.memo(
  ({ activeMode, onSelectMode, bottomInset = 0, savedCount = 0 }) => (
    <FloatingBottomNavigation
      bottomInset={bottomInset}
      items={STAGE_NAV_ITEMS.map((item) => ({
        id: item.id,
        label: item.label,
        icon: ICONS[item.id] ?? 'circle',
        active: item.matches.includes(activeMode),
        badgeCount: item.id === 'saved' ? savedCount : undefined,
        onPress: () => onSelectMode(item.id),
      }))}
    />
  )
);
