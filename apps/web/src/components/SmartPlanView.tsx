import React from 'react';
import { ArrowLeft, Compass, MapPin, Moon, Sun } from './icons';
import { OriginLandmark, SearchMatchResult } from '@stage/shared';
import { SmartRouteCard } from './SmartRouteCard';
import { JourneySearchPanel } from './journey/JourneySearchPanel';

interface SmartPlanViewProps {
  origin: OriginLandmark;
  isGpsActive: boolean;
  onOpenOriginPicker: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  onSubmitSearch: () => void;
  onSwap: () => void;
  onBack: () => void;
  resolvedMode: 'light' | 'dark';
  onToggleTheme: () => void;
  routes: SearchMatchResult[];
  selectedRouteId: string | null;
  onOpenRoute: (match: SearchMatchResult) => void;
  isRouteSaved: (routeId: string) => boolean;
  onToggleSaveRoute: (routeId: string) => void;
  now: Date;
  suggestions: string[];
  onPickSuggestion: (term: string) => void;
  beforeRoutes?: React.ReactNode;
  children?: React.ReactNode;
}

export const SmartPlanView: React.FC<SmartPlanViewProps> = ({
  origin,
  isGpsActive,
  onOpenOriginPicker,
  query,
  onQueryChange,
  onSubmitSearch,
  onSwap,
  onBack,
  resolvedMode,
  onToggleTheme,
  routes,
  selectedRouteId,
  onOpenRoute,
  isRouteSaved,
  onToggleSaveRoute,
  now,
  suggestions,
  onPickSuggestion,
  beforeRoutes,
  children,
}) => {
  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(now);

  return (
    <div className="sm-plan">
      {/* Coloured top section: title + origin/destination selector */}
      <header className="sm-plan__header">
        <div className="sm-plan__nav">
          <button
            type="button"
            className="sm-plan__circle-btn"
            onClick={onBack}
            aria-label="Back to Home"
          >
            <ArrowLeft size={20} />
          </button>
          <h1>Plan your journey</h1>
          <button
            type="button"
            className="sm-plan__circle-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${
              resolvedMode === 'dark' ? 'light' : 'dark'
            } theme`}
          >
            {resolvedMode === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <JourneySearchPanel
          variant="plan"
          originLabel={isGpsActive ? 'My live location' : origin.name}
          onOpenOriginPicker={onOpenOriginPicker}
          query={query}
          onQueryChange={onQueryChange}
          onSubmit={onSubmitSearch}
          placeholder="Enter destination or stage"
          inputLabel="Destination, stage or route"
          onSwap={onSwap}
        />
      </header>

      {/* Body: Suggested Routes */}
      <div className="sm-plan__body">
        <div className="sm-plan__body-head">
          <h2>Suggested Routes</h2>
          <p>
            {dateLabel} <span>·</span> Estimated from demo travel ranges, not live
          </p>
        </div>

        {query.trim().length === 0 && suggestions.length > 0 && (
          <div className="sm-quick-places" aria-label="Popular destinations">
            {suggestions.slice(0, 8).map((term) => (
              <button
                key={term}
                type="button"
                className="sm-quick-chip"
                onClick={() => onPickSuggestion(term)}
              >
                <MapPin size={12} />
                {term}
              </button>
            ))}
          </div>
        )}

        {beforeRoutes && <div className="sm-plan__filters">{beforeRoutes}</div>}

        {routes.length > 0 ? (
          <div className="sm-route-list">
            {routes.map((match) => (
              <SmartRouteCard
                key={match.route.id}
                match={match}
                now={now}
                selected={selectedRouteId === match.route.id}
                onPress={() => onOpenRoute(match)}
                saved={isRouteSaved(match.route.id)}
                onToggleSave={() => onToggleSaveRoute(match.route.id)}
              />
            ))}
          </div>
        ) : (
          <div className="sm-empty-card">
            <Compass size={24} />
            <div>
              <h3>No matching routes yet</h3>
              <p>
                Try a destination like Westlands, a corridor such as Thika Road,
                or a route number like 105. Submit to search Kenya places on
                OpenStreetMap.
              </p>
            </div>
          </div>
        )}

        {children}
      </div>
    </div>
  );
};
