'use client';

import React from 'react';
import styles from './PageHeader.module.css';

export interface PageHeaderProps {
  /** Uppercase overline, e.g. "HMI DESIGN / ICON LIBRARY" */
  overline?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Action buttons on the right */
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ overline, title, subtitle, actions, className = '' }) => (
  <div className={`${styles.pageHeader} ${className}`.trim()}>
    {overline && <span className={styles.overline}>{overline}</span>}
    <div className={styles.mainRow}>
      <h1 className={styles.pageTitle}>{title}</h1>
      {actions && <div className={styles.actionsGroup}>{actions}</div>}
    </div>
    {subtitle && <p className={styles.pageSubtitle}>{subtitle}</p>}
  </div>
);

export default PageHeader;
