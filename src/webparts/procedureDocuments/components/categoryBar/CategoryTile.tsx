import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { CategoryColorTheme } from '../../models/IProcedureDocumentsSettings';

export interface ICategoryTileProps {
  categoryValue: string;
  label: string;
  description: string;
  iconClass: string;
  colorTheme: CategoryColorTheme;
  documentCount: number;
  isActive: boolean;
  onSelect: (categoryValue: string) => void;
  onKeyboardNavigate: (keyboardEvent: React.KeyboardEvent<HTMLButtonElement>) => void;
}

/**
 * One category filter button: name, short description and a document count badge.
 * Tiles are generated from whatever column is configured, so they carry no fixed
 * icon — the colour theme tints the accent edge and the count badge instead.
 */
export const CategoryTile: React.FC<ICategoryTileProps> = (tileProps) => {
  const themeClassName = styles[`theme_${tileProps.colorTheme}`];
  const tileClassName = `${styles.categoryTile} ${styles[`tileAccent_${tileProps.colorTheme}`]} ${tileProps.isActive ? styles.categoryTileActive : ''}`;
  return (
    <button
      type="button"
      className={tileClassName}
      aria-pressed={tileProps.isActive}
      onClick={() => tileProps.onSelect(tileProps.categoryValue)}
      onKeyDown={tileProps.onKeyboardNavigate}
      data-category-tile="true"
    >
      <span className={`${styles.categoryTileIcon} ${themeClassName}`} aria-hidden="true">
        <i className={tileProps.iconClass} />
      </span>
      <span className={styles.categoryTileText}>
        <span className={styles.categoryTileName} title={tileProps.label}>{tileProps.label}</span>
        {tileProps.description && <span className={styles.categoryTileDescription} title={tileProps.description}>{tileProps.description}</span>}
      </span>
      <span className={`${styles.categoryTileCount} ${themeClassName}`}>{tileProps.documentCount}</span>
    </button>
  );
};
