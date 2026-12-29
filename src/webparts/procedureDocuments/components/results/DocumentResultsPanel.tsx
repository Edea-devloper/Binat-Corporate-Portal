import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { IProcedureDocument } from '../../models/IProcedureDocument';
import {
  ILibraryFilterState,
  IResolvedCategoryOption,
  IResolvedDisplayColumn,
  IResolvedSidebarFilter
} from '../../models/ILibraryFilterState';
import { calculatePageCount, clampPageNumber, getPageItems } from '../../utilities/pagination';
import { ILibraryFilterActions } from '../hooks/useLibraryFilterState';
import { ActiveFilterChips } from './ActiveFilterChips';
import { DocumentTableRow } from './DocumentTableRow';
import { PaginationBar } from './PaginationBar';
import { ResultsToolbar } from './ResultsToolbar';

export interface IDocumentResultsPanelProps {
  instanceId: string;
  visibleDocuments: IProcedureDocument[];
  displayColumns: IResolvedDisplayColumn[];
  categoryOptions: IResolvedCategoryOption[];
  categoryOptionsByValue: Record<string, IResolvedCategoryOption>;
  sidebarFilters: IResolvedSidebarFilter[];
  categoryFieldInternalName: string;
  filterState: ILibraryFilterState;
  filterActions: ILibraryFilterActions;
  selectedDocumentId: number | undefined;
  pageSize: number;
  newBadgeDays: number;
  isCategorySortAvailable: boolean;
  isRightToLeft: boolean;
  displayLabels: IDisplayLabels;
  onOpenDetails: (procedureDocument: IProcedureDocument, rowElement: HTMLTableRowElement) => void;
  onOpenDocument: (procedureDocument: IProcedureDocument) => void;
  onDownloadDocument: (procedureDocument: IProcedureDocument) => void;
}

/** Table header: fixed name column, configured columns and an empty actions column. */
const DocumentsTableHeader: React.FC<{ displayColumns: IResolvedDisplayColumn[]; nameColumnLabel: string }> = ({ displayColumns, nameColumnLabel }) => (
  <thead>
    <tr>
      <th scope="col">{nameColumnLabel}</th>
      {displayColumns.map(displayColumn => (
        <th key={displayColumn.fieldInternalName} scope="col" className={displayColumn.hideOnSmallScreens ? styles.hideOnSmallScreens : ''}>
          {displayColumn.headerLabel}
        </th>
      ))}
      <th scope="col" />
    </tr>
  </thead>
);

/** "No documents found" message shown when the filters exclude everything. */
const EmptyResultsMessage: React.FC<{ displayLabels: IDisplayLabels }> = ({ displayLabels }) => (
  <div className={styles.emptyState} role="status">
    <i className="fa-regular fa-folder-open" aria-hidden="true" />
    <b>{displayLabels.emptyStateTitle}</b>
    {displayLabels.emptyStateDescription}
  </div>
);

/** Right-hand (inline-end) card: toolbar, active chips, documents table and pagination. */
export const DocumentResultsPanel: React.FC<IDocumentResultsPanelProps> = (panelProps) => {
  const { visibleDocuments, filterState, filterActions, displayLabels, pageSize } = panelProps;
  const pageCount = calculatePageCount(visibleDocuments.length, pageSize);
  const currentPageNumber = clampPageNumber(filterState.currentPageNumber, pageCount);
  const pageDocuments = getPageItems(visibleDocuments, currentPageNumber, pageSize);
  const firstItemNumber = (currentPageNumber - 1) * pageSize + 1;

  return (
    <section className={styles.resultsCard}>
      <ResultsToolbar
        instanceId={panelProps.instanceId}
        searchText={filterState.searchText}
        resultCount={visibleDocuments.length}
        sortOption={filterState.sortOption}
        isCategorySortAvailable={panelProps.isCategorySortAvailable}
        displayLabels={displayLabels}
        onSearchTextChange={filterActions.setSearchText}
        onSortOptionChange={filterActions.setSortOption}
      />
      <ActiveFilterChips
        filterState={filterState}
        filterActions={filterActions}
        categoryOptions={panelProps.categoryOptions}
        sidebarFilters={panelProps.sidebarFilters}
        categoryFieldInternalName={panelProps.categoryFieldInternalName}
        displayLabels={displayLabels}
      />
      {pageDocuments.length > 0 ? (
        <div className={styles.tableScroller}>
          <table className={styles.documentsTable}>
            <DocumentsTableHeader displayColumns={panelProps.displayColumns} nameColumnLabel={displayLabels.nameColumnLabel} />
            <tbody>
              {pageDocuments.map(procedureDocument => (
                <DocumentTableRow
                  key={procedureDocument.itemId}
                  procedureDocument={procedureDocument}
                  displayColumns={panelProps.displayColumns}
                  categoryOptionsByValue={panelProps.categoryOptionsByValue}
                  isSelected={procedureDocument.itemId === panelProps.selectedDocumentId}
                  newBadgeDays={panelProps.newBadgeDays}
                  displayLabels={displayLabels}
                  onOpenDetails={panelProps.onOpenDetails}
                  onOpenDocument={panelProps.onOpenDocument}
                  onDownloadDocument={panelProps.onDownloadDocument}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyResultsMessage displayLabels={displayLabels} />}
      <PaginationBar
        currentPageNumber={currentPageNumber}
        pageCount={pageCount}
        firstItemNumber={firstItemNumber}
        lastItemNumber={firstItemNumber + pageDocuments.length - 1}
        totalItemCount={visibleDocuments.length}
        isRightToLeft={panelProps.isRightToLeft}
        displayLabels={displayLabels}
        onPageChange={filterActions.goToPage}
      />
    </section>
  );
};
