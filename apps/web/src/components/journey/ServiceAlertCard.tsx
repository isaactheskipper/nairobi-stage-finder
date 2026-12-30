import React from 'react';
import { AlertTriangle, Check, Info } from '../icons';

export type ServiceAlertTone = 'info' | 'warning' | 'success' | 'danger';

export interface ServiceAlertCardProps {
  tone?: ServiceAlertTone;
  title?: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

function defaultIcon(tone: ServiceAlertTone) {
  switch (tone) {
    case 'warning':
    case 'danger':
      return <AlertTriangle size={16} />;
    case 'success':
      return <Check size={16} />;
    default:
      return <Info size={16} />;
  }
}

/**
 * Shared informational / service alert card used for honest estimate notes,
 * location warnings and fare/data notices. Colours come from the tokenised
 * `--stage-alert-*` variables so light and dark themes stay accessible.
 */
export const ServiceAlertCard: React.FC<ServiceAlertCardProps> = ({
  tone = 'info',
  title,
  children,
  icon,
  action,
  className = '',
}) => (
  <div
    className={`stage-service-alert stage-service-alert--${tone} ${className}`.trim()}
    role="note"
  >
    <span className="stage-service-alert__icon" aria-hidden="true">
      {icon ?? defaultIcon(tone)}
    </span>
    <div className="stage-service-alert__body">
      {title ? <strong className="stage-service-alert__title">{title}</strong> : null}
      {children ? (
        <div className="stage-service-alert__text">{children}</div>
      ) : null}
    </div>
    {action ? <div className="stage-service-alert__action">{action}</div> : null}
  </div>
);
