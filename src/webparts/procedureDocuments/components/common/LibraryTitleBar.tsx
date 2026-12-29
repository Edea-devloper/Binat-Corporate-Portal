import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';

export interface ILibraryTitleBarProps {
  title: string;
  subtitle: string;
  iconClass: string;
}

/**
 * White title card with the brand gradient edge, icon, heading and subtitle.
 * Always laid out right-to-left: the heading and subtitle are Hebrew content.
 */
export const LibraryTitleBar: React.FC<ILibraryTitleBarProps> = ({ title, subtitle, iconClass }) => (
  <section className={styles.titleBar} dir="rtl">
    <div className={styles.titleBarMain}>
      <div className={styles.titleBarIcon} aria-hidden="true"><i className={iconClass} /></div>
      <div className={styles.titleBarText}>
        <h2 className={styles.titleBarHeading}>{title}</h2>
        {subtitle && <p className={styles.titleBarSubtitle}>{subtitle}</p>}
      </div>
    </div>
  </section>
);
