import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { DocumentSortOption } from '../../models/IProcedureDocumentsSettings';

export interface IResultsToolbarProps {
  instanceId: string;
  searchText: string;
  resultCount: number;
  sortOption: DocumentSortOption;
  isCategorySortAvailable: boolean;
  displayLabels: IDisplayLabels;
  onSearchTextChange: (searchText: string) => void;
  onSortOptionChange: (sortOption: DocumentSortOption) => void;
}

/** Search box, result count and sort dropdown above the documents table. */
export const ResultsToolbar: React.FC<IResultsToolbarProps> = (toolbarProps) => {
  const { displayLabels } = toolbarProps;
  const sortSelectId = `procedure-sort-${toolbarProps.instanceId}`;

  return (
    <div className={styles.resultsToolbar}>
      <div className={styles.searchField}>
        <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
        <input
          type="search"
          value={toolbarProps.searchText}
          placeholder={displayLabels.searchPlaceholder}
          aria-label={displayLabels.searchPlaceholder}
          onChange={changeEvent => toolbarProps.onSearchTextChange(changeEvent.target.value)}
        />
        {toolbarProps.searchText && (
          <button type="button" className={styles.clearSearchButton} aria-label={displayLabels.removeFilterLabel} onClick={() => toolbarProps.onSearchTextChange('')}>
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className={styles.resultsCount} aria-live="polite"><b>{toolbarProps.resultCount}</b> {displayLabels.resultsCountSuffix}</div>
      <div className={styles.toolbarSpacer} />
      <div className={styles.sortControl}>
        <label htmlFor={sortSelectId}>{displayLabels.sortLabel}</label>
        <select
          id={sortSelectId}
          className={styles.portalSelect}
          value={toolbarProps.sortOption}
          onChange={changeEvent => toolbarProps.onSortOptionChange(changeEvent.target.value as DocumentSortOption)}
        >
          <option value="modifiedDescending">{displayLabels.sortByModifiedLabel}</option>
          <option value="titleAscending">{displayLabels.sortByTitleLabel}</option>
          {toolbarProps.isCategorySortAvailable && <option value="categoryAscending">{displayLabels.sortByCategoryLabel}</option>}
        </select>
      </div>
    </div>
  );
};
