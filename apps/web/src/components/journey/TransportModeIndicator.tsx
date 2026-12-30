import React from 'react';
import { Bus, ChevronRight, Footprints } from '../icons';

export interface TransportModeIndicatorProps {
  walkLabel: string;
  routeNumber: string;
  vehicleLabel: string;
  variant?: 'card' | 'summary';
  ariaLabel?: string;
}

/**
 * Shared "walk → bus → route badge → vehicle badge" leg indicator used by
 * journey option cards and journey detail summaries. Walking and bus icons use
 * Phosphor Regular weight because this is an informational (not selected) state.
 */
export const TransportModeIndicator: React.FC<TransportModeIndicatorProps> = ({
  walkLabel,
  routeNumber,
  vehicleLabel,
  variant = 'card',
  ariaLabel,
}) => (
  <div
    className={`sm-route-card__legs ${
      variant === 'summary' ? 'sm-route-card__legs--summary' : ''
    }`}
    aria-label={
      ariaLabel ??
      `Walk ${walkLabel}, then route ${routeNumber}, ${vehicleLabel}`
    }
  >
    <span className="sm-leg sm-leg--walk">
      <Footprints size={14} />
      {walkLabel}
    </span>
    <ChevronRight size={13} className="sm-leg-chevron" />
    <span className="sm-leg sm-leg--vehicle" aria-hidden="true">
      <Bus size={15} />
    </span>
    <span className="sm-pill sm-pill--route">{routeNumber}</span>
    <ChevronRight size={13} className="sm-leg-chevron" />
    <span className="sm-pill sm-pill--vehicle">{vehicleLabel}</span>
  </div>
);
