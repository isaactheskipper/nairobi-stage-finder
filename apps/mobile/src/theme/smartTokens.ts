import {
  getStageComponentTheme,
  type StageComponentTheme,
} from '@stage/shared';
import type { StageThemeColors } from './themeContext';

/**
 * Smartraveller-inspired visual tokens for STAGE mobile screens.
 * Mirrors the web `smartraveller.css` layer while keeping the STAGE palette
 * (#0E7544 / #00B84C / #16E065 / #2BD985) in both light and dark themes.
 */

export interface SmartColors {
  heroStops: [string, string, string];
  onHero: string;
  onHeroSoft: string;
  onHeroEyebrow: string;
  heroChip: string;
  heroBorder: string;
  heroPanel: string;
  eta: string;
  etaStrong: string;
  routeBg: string;
  routeFg: string;
  vehicleBg: string;
  vehicleFg: string;
  destinationDot: string;
  destinationBg: string;
  dangerKicker: string;
  pinGradient: [string, string];
}

export function getSmartColors(theme: StageThemeColors): SmartColors {
  if (theme.isDark) {
    return {
      heroStops: ['#0A5A35', '#08492B', '#063D24'],
      onHero: '#FFFFFF',
      onHeroSoft: 'rgba(255, 255, 255, 0.86)',
      onHeroEyebrow: 'rgba(255, 255, 255, 0.76)',
      heroChip: 'rgba(255, 255, 255, 0.13)',
      heroBorder: 'rgba(255, 255, 255, 0.16)',
      heroPanel: 'rgba(0, 0, 0, 0.26)',
      eta: '#2BD985',
      etaStrong: '#2BD985',
      routeBg: 'rgba(99, 102, 241, 0.24)',
      routeFg: '#B8C4FF',
      vehicleBg: 'rgba(245, 183, 59, 0.18)',
      vehicleFg: '#F5C56B',
      destinationDot: '#F87171',
      destinationBg: 'rgba(239, 68, 68, 0.18)',
      dangerKicker: '#F87171',
      pinGradient: ['#0E7544', '#00B84C'],
    };
  }
  return {
    heroStops: ['#0E7544', '#0C6A3E', '#0A5C35'],
    onHero: '#FFFFFF',
    onHeroSoft: 'rgba(255, 255, 255, 0.86)',
    onHeroEyebrow: 'rgba(255, 255, 255, 0.76)',
    heroChip: 'rgba(255, 255, 255, 0.16)',
    heroBorder: 'rgba(255, 255, 255, 0.22)',
    heroPanel: 'rgba(3, 38, 21, 0.32)',
    eta: '#0B8A46',
    etaStrong: '#0E7544',
    routeBg: '#E9EDFF',
    routeFg: '#3B52CF',
    vehicleBg: '#FDF1D2',
    vehicleFg: '#9A6206',
    destinationDot: '#E5484D',
    destinationBg: 'rgba(239, 68, 68, 0.14)',
    dangerKicker: '#D9383D',
    pinGradient: ['#0E7544', '#00B84C'],
  };
}

/** Resolve the shared light/dark component token set for React Native. */
export function getSmartComponentTheme(theme: StageThemeColors): StageComponentTheme {
  return getStageComponentTheme(theme.isDark ? 'dark' : 'light');
}

export const SMART_GRADIENTS = {
  pin: ['#0E7544', '#00B84C'] as [string, string],
  headerDecor: 'rgba(255, 255, 255, 0.08)',
} as const;
