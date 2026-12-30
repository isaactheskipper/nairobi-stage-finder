import React, { useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  MapPin,
  Search,
  X,
  XCircle,
} from '../icons';

export interface JourneySearchPanelProps {
  variant?: 'home' | 'plan';
  originLabel: string;
  onOpenOriginPicker: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  inputLabel?: string;
  submitLabel?: string;
  onSwap?: () => void;
}

/**
 * Shared origin → destination search panel used on Home (white card over the
 * body) and Plan your journey (translucent selector inside the green header).
 */
export const JourneySearchPanel: React.FC<JourneySearchPanelProps> = ({
  variant = 'home',
  originLabel,
  onOpenOriginPicker,
  query,
  onQueryChange,
  onSubmit,
  placeholder = 'Enter destination or stage',
  inputLabel = 'Destination, stage or route',
  submitLabel = 'Plan this journey',
  onSwap,
}) => {
  const [focused, setFocused] = useState(false);
  const isPlan = variant === 'plan';

  const clearIcon = isPlan ? <X size={17} /> : <XCircle size={19} />;
  const submitIcon = <Search size={16} />;

  return (
    <div className={isPlan ? 'sm-plan__selector' : 'sm-search-card'}>
      <div
        className={isPlan ? 'sm-plan__selector-rail' : 'sm-search-card__rail'}
        aria-hidden="true"
      >
        {isPlan ? (
          <>
            <span className="sm-plan__selector-pin" />
            <span className="sm-plan__selector-dots" />
            <span className="sm-plan__selector-ring" />
          </>
        ) : (
          <>
            <span className="sm-rail-pin">
              <MapPin size={14} />
            </span>
            <span className="sm-rail-dots" />
            <span className="sm-rail-ring" />
          </>
        )}
      </div>

      <div
        className={
          isPlan ? 'sm-plan__selector-fields' : 'sm-search-card__fields'
        }
      >
        <button
          type="button"
          className={isPlan ? 'sm-plan__selector-row' : 'sm-search-row'}
          onClick={onOpenOriginPicker}
          aria-label="Change starting point"
        >
          <span
            className={
              isPlan ? 'sm-plan__selector-value' : 'sm-search-row__value'
            }
          >
            {originLabel}
          </span>
          {!isPlan && <ChevronDown size={16} className="sm-search-row__chev" />}
        </button>

        <div
          className={
            isPlan ? 'sm-plan__selector-divider' : 'sm-search-card__divider'
          }
        />

        <form
          className={`${
            isPlan ? 'sm-plan__selector-row' : 'sm-search-row'
          } sm-search-row--form ${
            focused ? 'sm-search-row--focused' : ''
          }`}
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <input
            type="search"
            className={
              isPlan ? 'sm-plan__selector-input' : 'sm-search-row__input'
            }
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={placeholder}
            aria-label={inputLabel}
            enterKeyHint="search"
          />
          {query.length > 0 ? (
            <button
              type="button"
              className={
                isPlan ? 'sm-plan__selector-clear' : 'sm-search-row__action'
              }
              onClick={() => onQueryChange('')}
              aria-label="Clear destination"
            >
              {clearIcon}
            </button>
          ) : (
            <button
              type="submit"
              className={
                isPlan ? 'sm-plan__selector-clear' : 'sm-search-row__submit'
              }
              aria-label={isPlan ? 'Search' : submitLabel}
            >
              {submitIcon}
            </button>
          )}
        </form>
      </div>

      {isPlan && onSwap ? (
        <button
          type="button"
          className="sm-plan__swap"
          onClick={onSwap}
          aria-label="Swap origin and destination"
          title="Swap origin and destination"
        >
          <ArrowUpDown size={19} />
        </button>
      ) : null}
    </div>
  );
};
