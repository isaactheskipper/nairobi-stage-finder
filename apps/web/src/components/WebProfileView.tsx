import React from 'react';
import {
  Check,
  Crosshair,
  MapPin,
  Monitor,
  Moon,
  Shield,
  Sun,
} from './icons';
import { ThemePreference } from '@stage/shared';

interface WebProfileViewProps {
  themePreference: ThemePreference;
  onChangeThemePreference: (pref: ThemePreference) => void;
  resolvedMode: 'light' | 'dark';
  isGpsActive: boolean;
  isGpsLoading: boolean;
  locationMessage: string | null;
  permissionBlocked: boolean;
  originName: string;
  savedRouteCount: number;
  savedStageCount: number;
  onRequestGps: () => void;
  onClearGps: () => void;
}

const OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    value: 'system',
    label: 'System',
    description: 'Follow your device appearance setting',
    icon: <Monitor size={17} />,
  },
  {
    value: 'light',
    label: 'Light',
    description: 'Bright surfaces for daylight use',
    icon: <Sun size={17} />,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Low-glare night surfaces',
    icon: <Moon size={17} />,
  },
];

export const WebProfileView: React.FC<WebProfileViewProps> = ({
  themePreference,
  onChangeThemePreference,
  resolvedMode,
  isGpsActive,
  isGpsLoading,
  locationMessage,
  permissionBlocked,
  originName,
  savedRouteCount,
  savedStageCount,
  onRequestGps,
  onClearGps,
}) => {
  return (
    <div className="desktop-profile">
      <header className="desktop-view-header">
        <div>
          <span className="desktop-eyebrow">PROFILE</span>
          <h1 className="desktop-view-title">Settings &amp; appearance</h1>
          <p className="desktop-view-subtitle">
            STAGE works without an account. Your theme, saved items and history
            stay in this browser.
          </p>
        </div>
      </header>

      <div className="desktop-profile-grid">
        <section className="desktop-panel desktop-profile-identity">
          <div className="desktop-profile-identity__mark" aria-hidden="true">
            <img
              src="/avatars/untitled-ui-phoenix-baker.png"
              alt=""
              className="desktop-profile-identity__avatar"
            />
          </div>
          <div>
            <h2>Nairobi commuter</h2>
            <p>
              Local mode · no sign-in required. Anonymous usage analytics are
              only sent when the analytics endpoint is configured.
            </p>
          </div>
          <div className="desktop-profile-identity__pills">
            <span className="desktop-meta-pill desktop-meta-pill--accent">
              <Crosshair size={12} />
              {isGpsActive ? 'Live GPS active' : 'Manual starting point'}
            </span>
            <span className="desktop-meta-pill">
              {resolvedMode === 'dark' ? (
                <Moon size={12} />
              ) : (
                <Sun size={12} />
              )}
              {resolvedMode === 'dark' ? 'Dark appearance' : 'Light appearance'}
            </span>
          </div>
        </section>

        <section className="desktop-panel">
          <span className="desktop-panel__label">APPEARANCE</span>
          <h2 className="desktop-panel__title">Theme</h2>
          <div className="desktop-theme-options" role="radiogroup" aria-label="Theme preference">
            {OPTIONS.map((option) => {
              const active = themePreference === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`desktop-theme-option ${
                    active ? 'desktop-theme-option--active' : ''
                  }`}
                  onClick={() => onChangeThemePreference(option.value)}
                >
                  <span className="desktop-theme-option__icon">
                    {option.icon}
                  </span>
                  <span className="desktop-theme-option__body">
                    <strong>{option.label}</strong>
                    <small>{option.description}</small>
                  </span>
                  {active && (
                    <span className="desktop-theme-option__check">
                      <Check size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="desktop-panel__hint">
            {themePreference === 'system'
              ? `Following your device setting — STAGE is currently ${resolvedMode}.`
              : `STAGE always uses the ${themePreference} theme on this browser.`}
          </p>
        </section>

        <section className="desktop-panel">
          <span className="desktop-panel__label">LOCATION</span>
          <h2 className="desktop-panel__title">Starting point</h2>
          <p className="desktop-panel__hint">
            {isGpsActive
              ? 'Using your live browser location for walking distances.'
              : originName}
          </p>
          {locationMessage && !isGpsActive && (
            <p className="desktop-panel__hint desktop-panel__hint--warn">
              {locationMessage}
            </p>
          )}
          <div className="desktop-profile-actions">
            <button
              type="button"
              className="btn-stage-action"
              onClick={onRequestGps}
              disabled={isGpsLoading}
            >
              <Crosshair size={14} />
              {isGpsLoading
                ? 'Finding your location…'
                : isGpsActive
                  ? 'Refresh live location'
                  : 'Use my current location'}
            </button>
            {isGpsActive && (
              <button
                type="button"
                className="btn-stage-secondary"
                onClick={onClearGps}
              >
                <MapPin size={13} />
                Use CBD landmark
              </button>
            )}
          </div>
          {permissionBlocked && (
            <p className="desktop-panel__hint desktop-panel__hint--warn">
              Browser location permission is blocked. Allow location for this
              site in your browser settings, then try again.
            </p>
          )}
        </section>

        <section className="desktop-panel">
          <span className="desktop-panel__label">YOUR DATA</span>
          <h2 className="desktop-panel__title">Saved on this device</h2>
          <dl className="desktop-data-list">
            <div>
              <dt>Saved routes</dt>
              <dd>{savedRouteCount}</dd>
            </div>
            <div>
              <dt>Saved stages</dt>
              <dd>{savedStageCount}</dd>
            </div>
          </dl>
          <p className="desktop-panel__hint">
            Theme, saved journeys, saved stages and recent searches are stored
            locally in this browser. No account or personal profile is created.
          </p>
        </section>

        <section className="desktop-panel desktop-panel--wide">
          <span className="desktop-panel__label">ABOUT</span>
          <h2 className="desktop-panel__title">STAGE Nairobi · v0.2.0</h2>
          <p className="desktop-panel__hint">
            Route, stage, walking and operator details come from a demo
            dataset for interface evaluation. Confirm details on the ground
            before boarding. Live vehicle tracking, payments and fares are not
            part of STAGE.
          </p>
          <div className="desktop-warning-strip">
            <Shield size={14} />
            <span>
              Fares are intentionally omitted because no reliable fare source is
              connected.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
