import React from 'react';
import { ChevronDown, ChevronRight, Crosshair, MapPin } from '../icons';

export interface LocationIndicatorProps {
  label: string;
  isGpsActive: boolean;
  isGpsLoading?: boolean;
  onPress: () => void;
  /** `hero` matches the green Home header chip; `page` matches screen-body rows. */
  variant?: 'hero' | 'page';
  ariaLabel?: string;
  actionLabel?: string;
}

/**
 * Circular location / GPS indicator with a consistent Phosphor Crosshair or
 * MapPin icon. `hero` is used in the Home header, `page` in screen bodies.
 */
export const LocationIndicator: React.FC<LocationIndicatorProps> = ({
  label,
  isGpsActive,
  isGpsLoading = false,
  onPress,
  variant = 'hero',
  ariaLabel = 'Change starting location',
}) => {
  const displayLabel = isGpsLoading ? 'Locating…' : label;
  if (variant === 'page') {
    return (
      <button
        type="button"
        className="m-loc-btn"
        onClick={onPress}
        aria-label={ariaLabel}
      >
        <span className="stage-location-disc" aria-hidden="true">
          {isGpsActive ? <Crosshair size={16} /> : <MapPin size={16} />}
        </span>
        <span className="m-loc-btn__label">{displayLabel}</span>
        <ChevronRight size={17} className="stage-location-chev" />
      </button>
    );
  }
  return (
    <button
      type="button"
      className="sm-hero__loc"
      onClick={onPress}
      aria-label={ariaLabel}
    >
      {isGpsActive ? <Crosshair size={13} /> : <MapPin size={13} />}
      <span>{displayLabel}</span>
      <ChevronDown size={13} />
    </button>
  );
};
