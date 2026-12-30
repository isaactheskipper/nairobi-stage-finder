import React from 'react';
import {
  Bookmark,
  ChevronRight,
  Footprints,
  MapPin,
  Navigation,
  Umbrella,
} from '../icons';
import {
  cleanStageName,
  type BoardingStage,
  type SearchMatchResult,
} from '@stage/shared';

export interface StageInformationCardProps {
  stage: BoardingStage;
  matchesForStage: SearchMatchResult[];
  saved: boolean;
  onToggleSave: () => void;
  onOpenStageRoute: (match: SearchMatchResult) => void;
  onWalkToStage?: (match: SearchMatchResult) => void;
  /** Optional index shown before the stage name in directory lists. */
  index?: number;
  selectable?: boolean;
  selected?: boolean;
}

function formatWalkDistance(meters: number): string {
  return meters >= 1000
    ? `${(meters / 1000).toFixed(1)} km`
    : `${Math.round(meters)} m`;
}

/**
 * Reusable boarding-stage card for nearby stages, all-stages directory and
 * saved stages. Shows only catalogue stage/route data plus walking estimates.
 */
export const StageInformationCard: React.FC<StageInformationCardProps> = ({
  stage,
  matchesForStage,
  saved,
  onToggleSave,
  onOpenStageRoute,
  onWalkToStage,
  index,
  selectable = true,
  selected = false,
}) => {
  const primaryMatch = matchesForStage[0];
  const stageShort = cleanStageName(stage.name);
  const walkLabel = primaryMatch
    ? primaryMatch.walking.totalDistanceMeters > 2500
      ? `${(primaryMatch.walking.totalDistanceMeters / 1000).toFixed(1)} km away`
      : `${primaryMatch.walking.estimatedMinutes} min walk (${formatWalkDistance(
          primaryMatch.walking.totalDistanceMeters
        )})`
    : 'Walk estimate unavailable';

  return (
    <article
      className={`m-stage-card stage-info-card ${
        selected ? 'stage-info-card--selected' : ''
      }`}
      role={selectable && primaryMatch ? 'button' : undefined}
      tabIndex={selectable && primaryMatch ? 0 : undefined}
      onClick={
        selectable && primaryMatch
          ? () => onOpenStageRoute(primaryMatch)
          : undefined
      }
      onKeyDown={(e) => {
        if (
          selectable &&
          primaryMatch &&
          (e.key === 'Enter' || e.key === ' ')
        ) {
          e.preventDefault();
          onOpenStageRoute(primaryMatch);
        }
      }}
      aria-label={`Boarding stage ${stageShort}, ${matchesForStage.length} routes`}
    >
      <div className="m-stage-code-tile" aria-hidden="true">
        {typeof index === 'number' ? (
          <span>{String(index + 1).padStart(2, '0')}</span>
        ) : (
          <>
            <MapPin size={15} />
            <span>{stage.code.replace('STG-', '')}</span>
          </>
        )}
      </div>

      <div className="m-stage-card__body">
        <div className="m-stage-card__title">{stageShort}</div>
        <div className="m-stage-card__address">{stage.streetAddress}</div>
        <div className="m-stage-card__landmark">{stage.nearestLandmark}</div>

        {matchesForStage.length > 0 && (
          <div className="m-stage-card__routes">
            {matchesForStage.map((m) => (
              <span key={m.route.id} className="m-stage-route-pill">
                #{m.route.routeNumber} {m.route.destinationName}
              </span>
            ))}
          </div>
        )}

        <div className="m-route-card__meta stage-info-card__meta">
          <span className="m-route-card__walk">
            <Footprints size={13} />
            {walkLabel}
          </span>
          {stage.shelterAvailable ? (
            <span className="m-route-card__walk">
              <Umbrella size={13} />
              Covered
            </span>
          ) : null}
          {primaryMatch && onWalkToStage ? (
            <button
              type="button"
              className="m-chip stage-info-card__walk-btn"
              onClick={(e) => {
                e.stopPropagation();
                onWalkToStage(primaryMatch);
              }}
            >
              <Navigation size={12} />
              Walk there
            </button>
          ) : null}
        </div>

        {primaryMatch && (
          <div
            className="stage-info-card__actions"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="m-chip"
              onClick={() => onOpenStageRoute(primaryMatch)}
            >
              View routes
              <ChevronRight size={13} />
            </button>
          </div>
        )}
      </div>

      <div
        className="m-route-card__action"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className={`m-bookmark-btn ${saved ? 'm-bookmark-btn--saved' : ''}`}
          onClick={onToggleSave}
          aria-label={saved ? 'Remove stage from saved' : 'Save boarding stage'}
          aria-pressed={saved}
        >
          <Bookmark size={20} weight={saved ? 'fill' : 'regular'} />
        </button>
      </div>
    </article>
  );
};
