import React from 'react';
import type { IconProps as PhosphorIconProps, IconWeight } from 'phosphor-react-native';
import {
  ArrowBendUpLeft,
  ArrowBendUpRight,
  ArrowCounterClockwise,
  ArrowDown,
  ArrowsClockwise,
  ArrowsLeftRight,
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  ArrowUp,
  ArrowUpRight,
  BellRinging,
  Bookmark,
  Bus,
  CaretDown,
  CaretRight,
  CaretUp,
  Check,
  CircleIcon,
  CircleNotch,
  Clock,
  Compass,
  CornersOut,
  Crosshair,
  DeviceMobile,
  DotsThree,
  Flag,
  Footprints,
  GearSix,
  Globe,
  House,
  Info,
  List,
  MagnifyingGlass,
  MapPin,
  MapTrifold,
  Microphone,
  Minus,
  Moon,
  NavigationArrow,
  Pause,
  PersonSimpleWalk,
  Play,
  Plus,
  Pulse,
  Repeat,
  Shield,
  ShieldCheck,
  Shuffle,
  SpeakerHigh,
  SpeakerX,
  Stack,
  Stop,
  Sun,
  Trash,
  TrendUp,
  Umbrella,
  User,
  Users,
  Warning,
  Wheelchair,
  WifiSlash,
  X,
  XCircle,
} from 'phosphor-react-native';

/**
 * Single Phosphor icon system for STAGE React Native.
 * Ordinary actions use Regular weight; selected navigation / saved states use Fill.
 */
const ICONS = {
  // Navigation + controls
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'arrow-up': ArrowUp,
  'arrow-up-right': ArrowUpRight,
  'arrow-down': ArrowDown,
  'arrow-bend-up-left': ArrowBendUpLeft,
  'arrow-bend-up-right': ArrowBendUpRight,
  'corner-up-left': ArrowBendUpLeft,
  'corner-up-right': ArrowBendUpRight,
  'chevron-down': CaretDown,
  'chevron-right': CaretRight,
  'chevron-up': CaretUp,
  'external-link': ArrowSquareOut,
  'maximize-2': CornersOut,
  'refresh-cw': ArrowsClockwise,
  'rotate-ccw': ArrowCounterClockwise,
  repeat: Repeat,
  shuffle: Shuffle,
  compass: Compass,
  minus: Minus,
  plus: Plus,
  x: X,
  'x-circle': XCircle,
  check: Check,
  circle: CircleIcon,
  'more-horizontal': DotsThree,

  // Location + maps
  'map-pin': MapPin,
  map: MapTrifold,
  crosshair: Crosshair,
  globe: Globe,
  navigation: NavigationArrow,
  layers: Stack,
  flag: Flag,

  // Transport + walking + journey
  truck: Bus,
  bus: Bus,
  walk: PersonSimpleWalk,
  footprints: Footprints,
  transfer: ArrowsLeftRight,
  route: ArrowBendUpRight,
  umbrella: Umbrella,
  clock: Clock,
  'trending-up': TrendUp,
  info: Info,
  shield: Shield,
  'shield-check': ShieldCheck,
  'alert-triangle': Warning,
  warning: Warning,
  pulse: Pulse,
  'wifi-off': WifiSlash,

  // Search + personal + settings
  search: MagnifyingGlass,
  bookmark: Bookmark,
  user: User,
  users: Users,
  home: House,
  settings: GearSix,
  smartphone: DeviceMobile,
  bell: BellRinging,
  accessibility: Wheelchair,
  sun: Sun,
  moon: Moon,
  list: List,
  'trash-2': Trash,

  // Voice / navigation controls
  'volume-2': SpeakerHigh,
  'volume-x': SpeakerX,
  microphone: Microphone,
  play: Play,
  pause: Pause,
  stop: Stop,
  'loader': CircleNotch,
} as const;

export type IconName = keyof typeof ICONS;

export type AppIconProps = Omit<PhosphorIconProps, 'weight'> & {
  name: IconName;
  weight?: IconWeight;
  /** Kept for compatibility with previous icon call sites. */
  strokeWidth?: number;
};

export const Icon: React.FC<AppIconProps> = ({
  name,
  weight,
  strokeWidth,
  ...rest
}) => {
  void strokeWidth;
  const Component = ICONS[name] ?? CircleIcon;
  return <Component weight={weight ?? 'regular'} {...rest} />;
};
