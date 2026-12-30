import React, { useMemo } from 'react';
import { Bookmark, TrendingUp } from '../icons';
import {
  cleanStageName,
  formatDurationMinutes,
  getJourneyEstimates,
  getVehicleShortLabel,
  getVerifiedFareLabel,
  SearchMatchResult,
} from '@stage/shared';
import { TransportModeIndicator } from './TransportModeIndicator';

function formatWalkDistance(meters: number): string {
  return meters >= 1000
    ? `${(meters / 1000).toFixed(1)} km`
    : `${Math.round(meters)} m`;
}

export interface JourneyOptionCardProps {
  match: SearchMatchResult;
  onPress: () => void;
  saved: boolean;
  onToggleSave: () => void;
  selected?: boolean;
  /** Reference "now" used for the estimated arrival clock. */
  now?: Date;
  compactAlight?: boolean;
}

/**
 * Shared route option card:
 * ETA column on the left, walk → route badge → vehicle badge on the right,
 * depart/alight captions, travel summary footer. Never shows numeric fares for
 * unverified routes and always labels arrival as an estimate.
 */
export const JourneyOptionCard: React.FC<JourneyOptionCardProps> = ({
  match,
  onPress,
  saved,
  onToggleSave,
  selected = false,
  now,
  compactAlight = false,
}) => {
  const { route, stage, walking } = match;
  const estimates = useMemo(
    () => getJourneyEstimates(match, now ?? new Date()),
    [match, now]
  );
  const stageShort = cleanStageName(stage.name);
  const vehicleLabel = getVehicleShortLabel(route.vehicleType);
  const fareLabel = getVerifiedFareLabel(route);
  const stops = route.popularStops;
  const alightStop = cleanStageName(
    stops.length > 0 ? stops[stops.length - 1] : route.destinationName
  );
  const walkLabel = formatWalkDistance(walking.totalDistanceMeters);

  return (
    <div
      role="button"
      tabIndex={0}
      className={`sm-route-card ${selected ? 'sm-route-card--selected' : ''}`}
      onClick={onPress}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPress();
        }
      }}
      aria-label={`Route ${route.routeNumber} to ${route.destinationName}. Estimated arrival ${estimates.arrivalLabel.full}, ${estimates.totalMinutes} minutes, walk ${walkLabel} to ${stageShort}.`}
    >
      <div className="sm-route-card__top">
        <div className="sm-route-card__eta">
          <span className="sm-arriving">
            <TrendingUp size={13} />
            {estimates.hasTravelEstimate ? 'Est. arrival' : 'At stage'}
          </span>
          <div className="sm-route-card__time">
            {estimates.arrivalLabel.time}
            <span>{estimates.arrivalLabel.period}</span>
          </div>
        </div>

        <div className="sm-route-card__info">
          <TransportModeIndicator
            walkLabel={walkLabel}
            routeNumber={route.routeNumber}
            vehicleLabel={vehicleLabel}
          />
          <div className="sm-route-card__from">
            Departs from <strong>{stageShort}</strong>
          </div>
          {!compactAlight && (
            <div className="sm-route-card__from sm-route-card__alight">
              Alight at <strong>{alightStop}</strong>
            </div>
          )}
        </div>
      </div>

      <div className="sm-route-card__divider" />

      <div className="sm-route-card__footer">
        <span className="sm-meta">
          Travel <strong>{formatDurationMinutes(estimates.totalMinutes)}</strong>
        </span>
        <span className="sm-meta">
          Walk <strong>{estimates.walkMinutes} min</strong>
        </span>
        <span className="sm-meta">
          Transfers <strong>Direct · 0</strong>
        </span>
        {fareLabel ? (
          <span className="sm-meta">
            Fare <strong>{fareLabel}</strong>
          </span>
        ) : (
          <span className="sm-meta sm-meta--muted">Fare not verified</span>
        )}
        <button
          type="button"
          className={`sm-save-btn ${saved ? 'sm-save-btn--saved' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave();
          }}
          aria-label={saved ? 'Remove journey from saved' : 'Save journey'}
          aria-pressed={saved}
        >
          <Bookmark size={16} weight={saved ? 'fill' : 'regular'} />
        </button>
      </div>
    </div>
  );
};
