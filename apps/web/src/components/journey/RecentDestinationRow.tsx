import React from 'react';
import { MapPin } from '../icons';

export interface RecentDestinationRowProps {
  name: string;
  sub: string;
  onClick: () => void;
  /** Optional trailing node, e.g. a quick action or saved badge. */
  trailing?: React.ReactNode;
  showDivider?: boolean;
}

/**
 * Reusable place row for Recently searched / Suggested places lists.
 * Uses the Phosphor Regular MapPin inside the soft green icon disc.
 */
export const RecentDestinationRow: React.FC<RecentDestinationRowProps> = ({
  name,
  sub,
  onClick,
  trailing,
  showDivider = false,
}) => (
  <button
    type="button"
    className="sm-place-row"
    onClick={onClick}
    aria-label={`${name}. ${sub}`}
  >
    <span className="sm-place-row__icon" aria-hidden="true">
      <MapPin size={17} />
    </span>
    <span className="sm-place-row__text">
      <span className="sm-place-row__name">{name}</span>
      <span className="sm-place-row__sub">{sub}</span>
    </span>
    {trailing}
    {showDivider && (
      <span className="sm-place-row__divider" aria-hidden="true" />
    )}
  </button>
);
