import React from 'react';
import * as Phosphor from '@phosphor-icons/react';
import type { IconProps as PhosphorIconProps, IconWeight } from '@phosphor-icons/react';

export type AppIconProps = Omit<PhosphorIconProps, 'weight' | 'size' | 'color'> & {
  size?: number | string;
  color?: string;
  weight?: IconWeight;
  /** Kept for compatibility with call sites that previously used Lucide. */
  strokeWidth?: number;
  /** Fill uses the Phosphor Fill weight when a non-none value is passed. */
  fill?: string;
};

export type IconComponent = React.ComponentType<AppIconProps>;

function makeIcon(Component: React.ComponentType<PhosphorIconProps>): IconComponent {
  const WrappedIcon: React.FC<AppIconProps> = ({
    fill,
    weight,
    strokeWidth,
    ...rest
  }) => {
    void strokeWidth;
    const resolvedWeight: IconWeight =
      fill && fill !== 'none' && fill !== 'transparent'
        ? 'fill'
        : weight ?? 'regular';
    return <Component weight={resolvedWeight} {...rest} />;
  };
  WrappedIcon.displayName = `AppIcon(${Component.displayName ?? Component.name ?? 'Phosphor'})`;
  return WrappedIcon;
}

/* Navigation */
export const ArrowLeft = makeIcon(Phosphor.ArrowLeft);
export const ArrowRight = makeIcon(Phosphor.ArrowRight);
export const ArrowUp = makeIcon(Phosphor.ArrowUp);
export const ArrowUpRight = makeIcon(Phosphor.ArrowUpRight);
export const ArrowUpDown = makeIcon(Phosphor.ArrowsDownUp);
export const ChevronDown = makeIcon(Phosphor.CaretDown);
export const ChevronRight = makeIcon(Phosphor.CaretRight);
export const ChevronUp = makeIcon(Phosphor.CaretUp);
export const CornerUpLeft = makeIcon(Phosphor.ArrowBendUpLeft);
export const CornerUpRight = makeIcon(Phosphor.ArrowBendUpRight);
export const Compass = makeIcon(Phosphor.Compass);
export const ExternalLink = makeIcon(Phosphor.ArrowSquareOut);

/* Location */
export const MapPin = makeIcon(Phosphor.MapPin);
export const Crosshair = makeIcon(Phosphor.Crosshair);
export const Globe = makeIcon(Phosphor.Globe);
export const Navigation = makeIcon(Phosphor.NavigationArrow);

/* Transport + walking */
export const Bus = makeIcon(Phosphor.Bus);
export const Footprints = makeIcon(Phosphor.Footprints);
export const Route = makeIcon(Phosphor.Path);
export const Repeat = makeIcon(Phosphor.Repeat);
export const Umbrella = makeIcon(Phosphor.Umbrella);

/* Journey status */
export const Flag = makeIcon(Phosphor.Flag);
export const Check = makeIcon(Phosphor.Check);
export const Clock = makeIcon(Phosphor.Clock);
export const CalendarClock = makeIcon(Phosphor.CalendarDots);
export const TrendingUp = makeIcon(Phosphor.TrendUp);
export const Bookmark = makeIcon(Phosphor.Bookmark);
export const User = makeIcon(Phosphor.User);
export const Users = makeIcon(Phosphor.Users);
export const UserPlus = makeIcon(Phosphor.UserPlus);
export const Shield = makeIcon(Phosphor.Shield);
export const ShieldCheck = makeIcon(Phosphor.ShieldCheck);
export const AlertTriangle = makeIcon(Phosphor.Warning);

/* Settings, search, feedback, controls */
export const Search = makeIcon(Phosphor.MagnifyingGlass);
export const Home = makeIcon(Phosphor.House);
export const Info = makeIcon(Phosphor.Info);
export const Layers = makeIcon(Phosphor.Stack);
export const Minus = makeIcon(Phosphor.Minus);
export const Plus = makeIcon(Phosphor.Plus);
export const Maximize2 = makeIcon(Phosphor.CornersOut);
export const X = makeIcon(Phosphor.X);
export const XCircle = makeIcon(Phosphor.XCircle);
export const CircleSmall = makeIcon(Phosphor.Circle);
export const Loader2 = makeIcon(Phosphor.CircleNotch);
export const RefreshCw = makeIcon(Phosphor.ArrowsClockwise);
export const RotateCcw = makeIcon(Phosphor.ArrowCounterClockwise);
export const Trash2 = makeIcon(Phosphor.Trash);
export const Sun = makeIcon(Phosphor.Sun);
export const Moon = makeIcon(Phosphor.Moon);
export const Monitor = makeIcon(Phosphor.Desktop);
export const Smartphone = makeIcon(Phosphor.DeviceMobile);
export const WifiOff = makeIcon(Phosphor.WifiSlash);
export const Volume1 = makeIcon(Phosphor.SpeakerLow);
export const Volume2 = makeIcon(Phosphor.SpeakerHigh);
export const VolumeX = makeIcon(Phosphor.SpeakerX);
export const Zap = makeIcon(Phosphor.Lightning);
export const Activity = makeIcon(Phosphor.Pulse);

/* Admin / generic */
export const LayoutDashboard = makeIcon(Phosphor.SquaresFour);
export const LogOut = makeIcon(Phosphor.SignOut);
export const Menu = makeIcon(Phosphor.List);
export const PanelLeftClose = makeIcon(Phosphor.SidebarSimple);
export const PanelLeftOpen = makeIcon(Phosphor.Sidebar);
export const MousePointerClick = makeIcon(Phosphor.CursorClick);
