import React, { useCallback, useMemo, useState } from 'react';
import {
  Bookmark,
  MapPin,
  Navigation,
  Umbrella,
} from './icons';
import {
  BoardingStage,
  NAIROBI_DEMO_STAGES,
  SearchMatchResult,
} from '@stage/shared';

interface WebStagesViewProps {
  allRoutesFromOrigin: SearchMatchResult[];
  originName: string;
  selectedRouteId: string | null;
  onSelectRoute: (match: SearchMatchResult) => void;
  onInspectStage: (match: SearchMatchResult) => void;
  onStartWalking: (match: SearchMatchResult) => void;
  isGpsActive: boolean;
}

interface StageGroup {
  stage: BoardingStage;
  matches: SearchMatchResult[];
  nearest: SearchMatchResult;
}

const SAVED_STAGES_KEY = 'stage.mobile.savedStages.v1';

function loadSavedStages(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_STAGES_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((id): id is string => typeof id === 'string');
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function formatMeters(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

export const WebStagesView: React.FC<WebStagesViewProps> = ({
  allRoutesFromOrigin,
  originName,
  selectedRouteId,
  onSelectRoute,
  onInspectStage,
  onStartWalking,
  isGpsActive,
}) => {
  const [filter, setFilter] = useState<'all' | 'covered' | 'saved'>('all');
  const [savedStageIds, setSavedStageIds] = useState<string[]>(loadSavedStages);

  const toggleSavedStage = useCallback((stageId: string) => {
    setSavedStageIds((prev) => {
      const next = prev.includes(stageId)
        ? prev.filter((id) => id !== stageId)
        : [...prev, stageId];
      try {
        window.localStorage.setItem(SAVED_STAGES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const groups = useMemo<StageGroup[]>(() => {
    const byStage = new Map<string, SearchMatchResult[]>();
    for (const m of allRoutesFromOrigin) {
      const list = byStage.get(m.stage.id) ?? [];
      list.push(m);
      byStage.set(m.stage.id, list);
    }
    const entries: StageGroup[] = [];
    for (const stage of NAIROBI_DEMO_STAGES) {
      const matches = (byStage.get(stage.id) ?? []).slice().sort(
        (a, b) => a.walking.totalDistanceMeters - b.walking.totalDistanceMeters
      );
      if (matches.length === 0) continue;
      entries.push({ stage, matches, nearest: matches[0] });
    }
    return entries.sort(
      (a, b) => a.nearest.walking.totalDistanceMeters - b.nearest.walking.totalDistanceMeters
    );
  }, [allRoutesFromOrigin]);

  const visible = useMemo(() => {
    if (filter === 'covered') {
      return groups.filter((g) => g.stage.shelterAvailable);
    }
    if (filter === 'saved') {
      return groups.filter((g) => savedStageIds.includes(g.stage.id));
    }
    return groups;
  }, [filter, groups, savedStageIds]);

  return (
    <div className="desktop-stages">
      <header className="desktop-view-header">
        <div>
          <span className="desktop-eyebrow">STAGES NEAR YOU</span>
          <h1 className="desktop-view-title">Boarding stages in Nairobi CBD</h1>
          <p className="desktop-view-subtitle">
            Walking distances from {isGpsActive ? 'your live location' : originName}.
            Tap a stage to view routes and details.
          </p>
        </div>
        <div className="desktop-segmented" role="group" aria-label="Filter stages">
          {(
            [
              { id: 'all', label: `All · ${groups.length}` },
              { id: 'covered', label: 'Covered' },
              { id: 'saved', label: `Saved · ${savedStageIds.length}` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`desktop-segmented__btn ${
                filter === item.id ? 'desktop-segmented__btn--active' : ''
              }`}
              onClick={() => setFilter(item.id)}
              aria-pressed={filter === item.id}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {visible.length === 0 ? (
        <div className="desktop-empty">
          <Bookmark size={26} />
          <h2>
            {filter === 'saved'
              ? 'No saved stages yet'
              : 'No stages match that filter'}
          </h2>
          <p>
            {filter === 'saved'
              ? 'Tap the bookmark on any stage card to keep it here.'
              : 'Try another filter to see all boarding stages.'}
          </p>
          <button
            type="button"
            className="btn-stage-action"
            onClick={() => setFilter('all')}
          >
            Show all stages
          </button>
        </div>
      ) : (
        <div className="desktop-stages-grid">
          {visible.map(({ stage, matches, nearest }, index) => {
            const saved = savedStageIds.includes(stage.id);
            const stageShort = stage.name.replace(' (Demo)', '');
            const primarySelected =
              selectedRouteId === nearest.route.id;
            return (
              <article
                key={stage.id}
                className={`desktop-stage-card ${
                  primarySelected ? 'desktop-stage-card--selected' : ''
                }`}
              >
                <div className="desktop-stage-card__top">
                  <span className="desktop-stage-index">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="desktop-stage-card__heading">
                    <h2>{stageShort}</h2>
                    <p>{stage.streetAddress}</p>
                  </div>
                  <button
                    type="button"
                    className={`desktop-icon-btn ${
                      saved ? 'desktop-icon-btn--active' : ''
                    }`}
                    onClick={() => toggleSavedStage(stage.id)}
                    aria-label={saved ? 'Remove saved stage' : 'Save stage'}
                    aria-pressed={saved}
                  >
                    <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="desktop-stage-card__meta">
                  <span className="desktop-meta-pill desktop-meta-pill--accent">
                    <Navigation size={12} />
                    {nearest.walking.estimatedMinutes} min walk ·{' '}
                    {formatMeters(nearest.walking.totalDistanceMeters)}
                  </span>
                  <span className="desktop-meta-pill">
                    <MapPin size={12} />
                    {matches.length} {matches.length === 1 ? 'route' : 'routes'}
                  </span>
                  {stage.shelterAvailable && (
                    <span className="desktop-meta-pill">
                      <Umbrella size={12} />
                      Covered
                    </span>
                  )}
                </div>

                <p className="desktop-stage-card__landmark">
                  {stage.nearestLandmark}
                </p>

                <ul className="desktop-stage-card__routes">
                  {matches.map((m) => (
                    <li key={m.route.id}>
                      <button
                        type="button"
                        className="desktop-stage-route-btn"
                        onClick={() => onSelectRoute(m)}
                        aria-label={`Select route ${m.route.routeNumber} to ${m.route.destinationName}`}
                      >
                        <span className="desktop-stage-route-btn__num">
                          {m.route.routeNumber}
                        </span>
                        <span className="desktop-stage-route-btn__dest">
                          {m.route.destinationName}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="desktop-stage-card__actions">
                  <button
                    type="button"
                    className="btn-stage-secondary"
                    onClick={() => onInspectStage(nearest)}
                  >
                    Stage details
                  </button>
                  <button
                    type="button"
                    className="btn-stage-action"
                    onClick={() => onStartWalking(nearest)}
                  >
                    <Navigation size={13} />
                    Walk there
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
