import React from 'react';
import { Clock, Crosshair, User, X } from './icons';
import {
  canonicalDestinationKey,
  Coordinates,
  NAIROBI_CBD_ORIGINS,
  OriginLandmark,
  QUICK_DESTINATION_SUGGESTIONS,
  VehicleType,
} from '@stage/shared';
import { webAnalytics } from '../analytics/client';

const VEHICLE_FILTERS: Array<{ label: string; value: VehicleType | 'ALL' }> = [
  { label: 'All Vehicles', value: 'ALL' },
  { label: 'City Bus', value: 'City Bus (33–60 Seater)' },
  { label: '14-Seater Matatu', value: 'Matatu (14-Seater)' },
];

interface DestinationSearchConsoleProps {
  query: string;
  onQueryChange: (val: string) => void;
  selectedOriginId: string;
  onSelectOrigin: (originId: string) => void;
  vehicleFilter: VehicleType | 'ALL';
  onSelectVehicleFilter: (filter: VehicleType | 'ALL') => void;
  totalResultsCount: number;
  userGpsCoords?: Coordinates | null;
  onRequestGps?: () => void;
  onClearGps?: () => void;
}

export const DestinationSearchConsole: React.FC<
  DestinationSearchConsoleProps
> = ({
  query,
  onQueryChange,
  selectedOriginId,
  onSelectOrigin,
  vehicleFilter,
  onSelectVehicleFilter,
  totalResultsCount,
  userGpsCoords,
  onRequestGps,
  onClearGps,
}) => {
  const currentOrigin: OriginLandmark =
    NAIROBI_CBD_ORIGINS.find((o) => o.id === selectedOriginId) ??
    NAIROBI_CBD_ORIGINS[0];

  const isGpsActive = Boolean(userGpsCoords);

  const cycleVehicle = () => {
    const idx = VEHICLE_FILTERS.findIndex((v) => v.value === vehicleFilter);
    const next = VEHICLE_FILTERS[(idx + 1) % VEHICLE_FILTERS.length];
    onSelectVehicleFilter(next.value);
  };

  const currentVehicleLabel =
    VEHICLE_FILTERS.find((v) => v.value === vehicleFilter)?.label ??
    'All Vehicles';

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      const destinationKey = canonicalDestinationKey(query);
      if (destinationKey) {
        webAnalytics.track({
          event_type: 'destination_search',
          destination_key: destinationKey,
          metadata: {
            origin_id: isGpsActive ? 'origin-gps' : selectedOriginId,
            source: 'submit',
            result_count: Math.min(totalResultsCount, 100),
          },
        });
      }
    }
  };

  return (
    <section
      className="d-search-console"
      aria-label="Plan your stage — destination search"
    >
      {/* Green header */}
      <div className="d-search-header">
        <div className="d-search-header-content">
          <h2 className="d-search-header-title">Plan your journey</h2>
          <p className="d-search-header-subtitle">
            Pick your start and destination
          </p>
        </div>
      </div>

      {/* Top Row: Clean Title + result count */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h1 className="d-search-console__headline">Plan your stage</h1>
          <span
            style={{
              fontFamily: 'var(--stage-font-mono)',
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--stage-ink-secondary)',
              background: 'var(--stage-surface-secondary)',
              padding: '4px 9px',
              borderRadius: 999,
            }}
          >
            {totalResultsCount} {totalResultsCount === 1 ? 'stage' : 'stages'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="origin-pill"
            onClick={isGpsActive ? onClearGps : onRequestGps}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              borderRadius: 999,
              padding: '7px 13px',
            }}
          >
            <Clock size={13} />
            {isGpsActive ? 'Live GPS now' : `From ${currentOrigin.shortName}`}
          </button>

          <button
            type="button"
            className="origin-pill"
            onClick={cycleVehicle}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              borderRadius: 999,
              padding: '7px 13px',
            }}
          >
            <User size={13} />
            {currentVehicleLabel} ▾
          </button>
        </div>
      </div>

      {/* Prominent Origin / Destination dual input */}
      <div className="d-search-row">
        {/* Left Vertical ●───■ Connector */}
        <div className="d-search-row__connector">
          <span className="d-search-row__dot" />
          <span className="d-search-row__line" />
          <span className="d-search-row__end" />
        </div>

        {/* Right 2-Row Stack */}
        <div className="d-search-row__stack">
          {/* Top Row: Origin */}
          <div className="d-search-row__origin">
            <span className="d-search-row__origin-label">
              {isGpsActive && userGpsCoords
                ? `My Live GPS (${userGpsCoords.lat.toFixed(4)}, ${userGpsCoords.lng.toFixed(4)})`
                : `${currentOrigin.name}, Nairobi CBD`}
            </span>
            <div className="d-search-row__origin-pills">
              {NAIROBI_CBD_ORIGINS.map((origin) => {
                const active = !isGpsActive && origin.id === currentOrigin.id;
                return (
                  <button
                    key={origin.id}
                    type="button"
                    onClick={() => {
                      onClearGps?.();
                      onSelectOrigin(origin.id);
                    }}
                    className={`d-search-row__origin-pill ${
                      active ? 'd-search-row__origin-pill--active' : ''
                    }`}
                  >
                    {origin.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Row: Focused "Where to?" Input */}
          <div className="d-search-row__dest">
            <input
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="d-search-row__input"
              placeholder="Where to? (e.g. Kikuyu, Westlands, Ngong, JKIA, 105)..."
              aria-label="Where to? Search destination or route number"
            />
            {query.trim().length > 0 && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                className="d-search-row__clear"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
            {onRequestGps && (
              <button
                type="button"
                onClick={isGpsActive ? onClearGps : onRequestGps}
                title="Use my live geological GPS position"
                aria-label="Use my live geological GPS position"
                className={`d-search-row__gps ${
                  isGpsActive ? 'd-search-row__gps--active' : ''
                }`}
              >
                <Crosshair size={18} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Compact Quick Destination Chips */}
      <div
        className="quick-destinations"
        role="group"
        aria-label="Quick destination suggestions"
      >
        {QUICK_DESTINATION_SUGGESTIONS.map((suggestion) => {
          const isSelected =
            query.trim().toLowerCase() === suggestion.toLowerCase();
          return (
            <button
              key={suggestion}
              type="button"
              className={`dest-chip ${isSelected ? 'dest-chip--active' : ''}`}
              onClick={() => {
                if (!isSelected) {
                  const destinationKey = canonicalDestinationKey(suggestion);
                  if (destinationKey) {
                    webAnalytics.track({
                      event_type: 'destination_search',
                      destination_key: destinationKey,
                      metadata: {
                        origin_id: isGpsActive
                          ? 'origin-gps'
                          : selectedOriginId,
                        source: 'popular_chip',
                      },
                    });
                  }
                }
                onQueryChange(isSelected ? '' : suggestion);
              }}
            >
              {suggestion}
            </button>
          );
        })}
      </div>
    </section>
  );
};
