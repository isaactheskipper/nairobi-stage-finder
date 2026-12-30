import React from 'react';
import {
  Bus,
  Check,
  ChevronDown,
  ChevronUp,
  Flag,
  Footprints,
  MapPin,
} from '../icons';

export interface JourneyTimelineStep {
  instruction: string;
  streetName: string;
  distanceMeters: number;
  stepNumber: number;
}

export interface JourneyTimelineProps {
  nowLabel: string;
  startLabel: string;
  walkDistanceLabel: string;
  walkMinutes: number;
  walkingSteps: JourneyTimelineStep[];
  departureFullLabel: string;
  stageName: string;
  stageStreetAddress: string;
  operators?: string;
  routeNumber: string;
  vehicleLabel: string;
  travelLabel: string;
  stops: string[];
  stopsOpen: boolean;
  onToggleStops: () => void;
  arrivalFullLabel: string;
  alightStop: string;
  destinationName: string;
  destinationArea: string;
  cleanStopName?: (value: string) => string;
}

/**
 * Vertical journey timeline: starting point (with optional turn-by-turn walking
 * directions), boarding stage, route stops, direct-route note, alighting point
 * and destination. Informational icons use Phosphor Regular weight.
 */
export const JourneyTimeline: React.FC<JourneyTimelineProps> = ({
  nowLabel,
  startLabel,
  walkDistanceLabel,
  walkMinutes,
  walkingSteps,
  departureFullLabel,
  stageName,
  stageStreetAddress,
  operators,
  routeNumber,
  vehicleLabel,
  travelLabel,
  stops,
  stopsOpen,
  onToggleStops,
  arrivalFullLabel,
  alightStop,
  destinationName,
  destinationArea,
  cleanStopName = (v: string) => v,
}) => (
  <div className="sm-timeline" aria-label="Journey step by step">
    {/* 1. Starting point */}
    <div className="sm-tl-step">
      <div className="sm-tl-rail">
        <span className="sm-tl-node sm-tl-node--origin">
          <MapPin size={17} />
        </span>
        <span className="sm-tl-dots" />
      </div>
      <div className="sm-tl-body">
        <div className="sm-tl-heading-row">
          <h3>Starting point</h3>
          <span className="sm-tl-time">{nowLabel}</span>
        </div>
        <p className="sm-tl-name">{startLabel}</p>
        <p className="sm-tl-walk">
          <Footprints size={14} />
          Walk {walkDistanceLabel} ({walkMinutes}{' '}
          {walkMinutes === 1 ? 'min' : 'mins'})
        </p>
        <details className="sm-walk-steps">
          <summary>
            Turn-by-turn walking directions
            <ChevronDown size={14} />
          </summary>
          <ol>
            {walkingSteps.map((step) => (
              <li key={step.stepNumber}>
                <span className="sm-walk-steps__num">{step.stepNumber}</span>
                <div>
                  <p>{step.instruction}</p>
                  <small>
                    {step.streetName} · {step.distanceMeters} m
                  </small>
                </div>
              </li>
            ))}
          </ol>
        </details>
      </div>
    </div>

    {/* 2. Boarding stage */}
    <div className="sm-tl-step">
      <div className="sm-tl-rail">
        <span className="sm-tl-node sm-tl-node--bus">
          <Bus size={16} />
        </span>
        <span className="sm-tl-line" />
      </div>
      <div className="sm-tl-body">
        <span className="sm-tl-kicker sm-tl-kicker--green">
          Board at {departureFullLabel}
        </span>
        <div className="sm-tl-heading-row">
          <h3>{stageName}</h3>
          <span className="sm-tl-time">{departureFullLabel}</span>
        </div>
        <div className="sm-tl-badges">
          <span className="sm-pill sm-pill--route">{routeNumber}</span>
          <span className="sm-pill sm-pill--vehicle">{vehicleLabel}</span>
        </div>
        <p className="sm-tl-sub">
          {stageStreetAddress}
          {operators ? ` · ${operators}` : ''}
        </p>
      </div>
    </div>

    {/* 3. Stops */}
    <div className="sm-tl-step sm-tl-step--head">
      <div className="sm-tl-rail">
        <span className="sm-tl-line sm-tl-line--top" />
      </div>
      <div className="sm-tl-body">
        <button
          type="button"
          className="sm-tl-stops-toggle"
          onClick={onToggleStops}
          aria-expanded={stopsOpen}
        >
          <span>
            <strong>{stops.length} stops</strong>
            <i> · </i>
            {travelLabel}
          </span>
          {stopsOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
        </button>
      </div>
    </div>

    {stopsOpen &&
      stops.map((stop, idx) => (
        <div key={`${stop}-${idx}`} className="sm-tl-step sm-tl-step--stop">
          <div className="sm-tl-rail">
            <span className="sm-tl-line" />
            <span
              className={`sm-tl-stop-dot ${
                idx === stops.length - 1 ? 'sm-tl-stop-dot--last' : ''
              }`}
            />
            <span className="sm-tl-line" />
          </div>
          <div className="sm-tl-body sm-tl-body--stop">
            <span>{cleanStopName(stop)}</span>
          </div>
        </div>
      ))}

    <div className="sm-tl-step sm-tl-step--head">
      <div className="sm-tl-rail">
        <span className="sm-tl-line sm-tl-line--top" />
      </div>
      <div className="sm-tl-body">
        <div className="sm-tl-direct">
          <Check size={13} />
          Direct route · no transfers listed in the demo dataset
        </div>
      </div>
    </div>

    {/* 4. Alighting */}
    <div className="sm-tl-step">
      <div className="sm-tl-rail">
        <span className="sm-tl-node sm-tl-node--alight">
          <Flag size={15} />
        </span>
        <span className="sm-tl-line" />
      </div>
      <div className="sm-tl-body">
        <span className="sm-tl-kicker sm-tl-kicker--amber">
          Alight at {arrivalFullLabel}
        </span>
        <div className="sm-tl-heading-row">
          <h3>{alightStop}</h3>
          <span className="sm-tl-time">{arrivalFullLabel}</span>
        </div>
        <p className="sm-tl-sub">
          Final listed stop on route {routeNumber} · {destinationArea}. Ask the
          conductor to confirm your drop-off.
        </p>
      </div>
    </div>

    {/* 5. Destination */}
    <div className="sm-tl-step sm-tl-step--last">
      <div className="sm-tl-rail">
        <span className="sm-tl-node sm-tl-node--destination">
          <span />
        </span>
      </div>
      <div className="sm-tl-body">
        <span className="sm-tl-kicker sm-tl-kicker--red">Destination</span>
        <div className="sm-tl-heading-row">
          <h3>{destinationName}</h3>
        </div>
        <p className="sm-tl-sub">{destinationArea}</p>
      </div>
    </div>
  </div>
);
