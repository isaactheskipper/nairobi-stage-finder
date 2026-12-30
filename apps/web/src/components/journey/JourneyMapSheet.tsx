import React from 'react';

export interface JourneyMapSheetProps {
  /** Full-bleed map region (canvas / schematic + map overlays). */
  map: React.ReactNode;
  /** Rounded sheet content overlapped onto the map. */
  children: React.ReactNode;
  /** Optional sticky bottom action bar. */
  actionBar?: React.ReactNode;
  className?: string;
}

/**
 * Shared map-top + overlapping bottom-sheet layout used by Journey Details.
 * Keeps map controls, the grab handle and the sheet surface consistent across
 * route detail contexts while letting each screen supply its own map content.
 */
export const JourneyMapSheet: React.FC<JourneyMapSheetProps> = ({
  map,
  children,
  actionBar,
  className = '',
}) => (
  <div className={`sm-journey ${className}`.trim()}>
    <div className="sm-journey__map">{map}</div>
    <div className="sm-journey__sheet">
      <span className="sm-sheet-grab" aria-hidden="true" />
      {children}
    </div>
    {actionBar ? <div className="sm-journey__bar">{actionBar}</div> : null}
  </div>
);
