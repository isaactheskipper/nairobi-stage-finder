import React, { useMemo } from 'react';
import { Moon, Sun } from './icons';
import {
  NAIROBI_DEMO_ROUTES,
  OriginLandmark,
  SearchMatchResult,
} from '@stage/shared';
import { StageBrandMark } from './StageLogo';
import { MatatuIllustration } from './MatatuIllustration';
import { JourneySearchPanel } from './journey/JourneySearchPanel';
import { LocationIndicator } from './journey/LocationIndicator';
import { RecentDestinationRow } from './journey/RecentDestinationRow';

interface SmartHomeViewProps {
  origin: OriginLandmark;
  isGpsActive: boolean;
  isGpsLoading: boolean;
  gpsError: string | null;
  onOpenOriginPicker: () => void;
  resolvedMode: 'light' | 'dark';
  onToggleTheme: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  onSubmit: () => void;
  recentSearches: string[];
  onPickPlace: (term: string) => void;
  onClearRecents: () => void;
  allMatches: SearchMatchResult[];
}

interface PlaceRow {
  key: string;
  name: string;
  sub: string;
  term: string;
}

function titleCase(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

export const SmartHomeView: React.FC<SmartHomeViewProps> = ({
  origin,
  isGpsActive,
  isGpsLoading,
  gpsError,
  onOpenOriginPicker,
  resolvedMode,
  onToggleTheme,
  query,
  onQueryChange,
  onSubmit,
  recentSearches,
  onPickPlace,
  onClearRecents,
  allMatches,
}) => {
  const rows: PlaceRow[] = useMemo(() => {
    const matches = allMatches.length > 0 ? allMatches : [];
    if (recentSearches.length > 0) {
      return recentSearches.slice(0, 6).map((term) => {
        const needle = term.toLowerCase();
        const match =
          matches.find(
            (m) =>
              m.route.routeNumber.toLowerCase() === needle ||
              m.route.destinationName.toLowerCase().includes(needle) ||
              m.route.destinationArea.toLowerCase().includes(needle) ||
              m.route.corridorName.toLowerCase().includes(needle) ||
              m.stage.name.toLowerCase().includes(needle)
          ) ?? null;
        if (match) {
          const isRouteNumber = /^\d+[A-Za-z]?$/.test(term.trim());
          return {
            key: term,
            name: isRouteNumber
              ? `Route ${match.route.routeNumber} · ${match.route.destinationName}`
              : titleCase(term),
            sub: isRouteNumber
              ? `${match.route.destinationArea} · departs ${match.stage.name.replace(' (Demo)', '')}`
              : `${match.route.destinationArea} · ${match.route.corridorName}`,
            term,
          };
        }
        return {
          key: term,
          name: titleCase(term),
          sub: 'Nairobi, Kenya',
          term,
        };
      });
    }

    const seen = new Set<string>();
    const suggested: PlaceRow[] = [];
    for (const route of NAIROBI_DEMO_ROUTES) {
      if (seen.has(route.destinationName)) continue;
      seen.add(route.destinationName);
      const routeCount = NAIROBI_DEMO_ROUTES.filter(
        (r) => r.destinationName === route.destinationName
      ).length;
      suggested.push({
        key: route.id,
        name: route.destinationName,
        sub: `${route.destinationArea} · ${routeCount} ${
          routeCount === 1 ? 'route' : 'routes'
        }`,
        term: route.destinationName,
      });
      if (suggested.length >= 6) break;
    }
    return suggested;
  }, [recentSearches, allMatches]);

  const hasRecents = recentSearches.length > 0;

  return (
    <div className="sm-home">
      {/* A. GREEN HERO / HEADER */}
      <header className="sm-hero">
        <div className="sm-hero__top">
          <button
            type="button"
            className="sm-hero__brand"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="STAGE — Home"
          >
            <StageBrandMark size={22} color="#FFFFFF" />
            <span>STAGE</span>
          </button>

          <div className="sm-hero__tools">
            <LocationIndicator
              variant="hero"
              isGpsActive={isGpsActive}
              isGpsLoading={isGpsLoading}
              label={
                isGpsLoading
                  ? 'Locating…'
                  : isGpsActive
                    ? 'Live GPS'
                    : `${origin.shortName} CBD`
              }
              onPress={onOpenOriginPicker}
              ariaLabel="Change starting location"
            />
            <button
              type="button"
              className="sm-hero__theme"
              onClick={onToggleTheme}
              aria-label={`Switch to ${
                resolvedMode === 'dark' ? 'light' : 'dark'
              } theme`}
            >
              {resolvedMode === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>

        <div className="sm-hero__main">
          <div className="sm-hero__copy">
            <span className="sm-hero__avatar" aria-hidden="true">
              <img
                src="/avatars/untitled-ui-phoenix-baker.png"
                alt=""
                className="sm-hero__avatar-img"
              />
            </span>
            <h1 className="sm-hero__title">
              Habari, commuter <span aria-hidden="true">👋</span>
            </h1>
            <p className="sm-hero__subtitle">
              Welcome to STAGE.
            </p>
          </div>
          <MatatuIllustration className="sm-hero__art" />
        </div>
      </header>

      <div className="sm-home__body">
        {/* B. JOURNEY SEARCH */}
        <JourneySearchPanel
          variant="home"
          originLabel={isGpsActive ? 'My live location' : origin.name}
          onOpenOriginPicker={onOpenOriginPicker}
          query={query}
          onQueryChange={onQueryChange}
          onSubmit={onSubmit}
          placeholder="Enter destination or route number"
          inputLabel="Enter destination or route number"
        />

        {gpsError && (
          <div className="sm-gps-warning">
            {gpsError} Using selected landmark instead.
          </div>
        )}

        {/* C. RECENTLY SEARCHED / SUGGESTED PLACES */}
        <section className="sm-recent" aria-label={hasRecents ? 'Recently searched' : 'Suggested places'}>
          <div className="sm-recent__head">
            <h2>{hasRecents ? 'Recently searched' : 'Suggested places'}</h2>
            {hasRecents && (
              <button type="button" onClick={onClearRecents}>
                Clear
              </button>
            )}
          </div>

          <div className="sm-recent__card">
            {rows.map((row, idx) => (
              <RecentDestinationRow
                key={row.key}
                name={row.name}
                sub={row.sub}
                onClick={() => onPickPlace(row.term)}
                showDivider={idx < rows.length - 1}
              />
            ))}
          </div>

          <p className="sm-recent__footnote">
            {hasRecents
              ? 'Your recent destination searches stay on this device.'
              : 'Popular Nairobi destinations from the STAGE demo route catalogue.'}
          </p>
        </section>
      </div>
    </div>
  );
};
