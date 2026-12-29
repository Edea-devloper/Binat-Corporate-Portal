import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';

export interface IStatusPlaceholderProps {
  iconClass: string;
  title?: string;
  description: string;
  isIconSpinning?: boolean;
  /** When supplied, a button that triggers this action is shown (e.g. open the property pane). */
  actionLabel?: string;
  onAction?: () => void;
}

/** Card used for the loading, error and "not configured" states. */
export const StatusPlaceholder: React.FC<IStatusPlaceholderProps> = ({ iconClass, title, description, isIconSpinning, actionLabel, onAction }) => (
  <div className={styles.statusCard} role="status" aria-live="polite">
    <i className={`${iconClass} ${isIconSpinning ? styles.statusSpinner : ''}`} aria-hidden="true" />
    {title && <b>{title}</b>}
    <span>{description}</span>
    {actionLabel && onAction && (
      <div><button type="button" className={styles.primaryButton} onClick={onAction}>{actionLabel}</button></div>
    )}
  </div>
);
