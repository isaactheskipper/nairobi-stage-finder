import React from 'react';
import type { IconComponent } from '../icons';

export interface FloatingNavigationItem {
  id: string;
  label: string;
  icon: IconComponent;
  active: boolean;
  badgeCount?: number;
  onSelect: () => void;
}

export interface FloatingBottomNavigationProps {
  items: FloatingNavigationItem[];
  ariaLabel?: string;
}

/**
 * Floating bottom navigation shared across mobile web views. Selected tabs use
 * Phosphor Fill icons and the soft green pill; unselected tabs use Regular.
 */
export const FloatingBottomNavigation: React.FC<
  FloatingBottomNavigationProps
> = ({ items, ariaLabel = 'Primary navigation' }) => (
  <nav className="m-bottom-nav" role="tablist" aria-label={ariaLabel}>
    {items.map((item) => {
      const Icon = item.icon;
      return (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.active}
          aria-label={`${item.label} tab`}
          className={`m-bottom-nav__tab ${
            item.active ? 'm-bottom-nav__tab--active' : ''
          }`}
          onClick={item.onSelect}
        >
          <span className="m-bottom-nav__pill">
            <Icon
              size={20}
              weight={item.active ? 'fill' : 'regular'}
              aria-hidden="true"
            />
            {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
              <span
                className="m-bottom-nav__badge"
                aria-label={`${item.badgeCount} saved`}
              >
                {item.badgeCount}
              </span>
            )}
          </span>
          <span className="m-bottom-nav__label">{item.label}</span>
        </button>
      );
    })}
  </nav>
);
