import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { buildVisiblePageButtons, PAGE_GAP_MARKER } from '../../utilities/pagination';

export interface IPaginationBarProps {
  currentPageNumber: number;
  pageCount: number;
  firstItemNumber: number;
  lastItemNumber: number;
  totalItemCount: number;
  isRightToLeft: boolean;
  displayLabels: IDisplayLabels;
  onPageChange: (pageNumber: number) => void;
}

/** Fills the {start}, {end} and {total} placeholders of the page info template. */
function formatPageInfo(pageInfoTemplate: string, firstItemNumber: number, lastItemNumber: number, totalItemCount: number): string {
  return pageInfoTemplate
    .replace('{start}', String(firstItemNumber))
    .replace('{end}', String(lastItemNumber))
    .replace('{total}', String(totalItemCount));
}

/** "Showing x-y of z" text and the page buttons below the table. */
export const PaginationBar: React.FC<IPaginationBarProps> = (paginationProps) => {
  const { currentPageNumber, pageCount, displayLabels, isRightToLeft, onPageChange } = paginationProps;
  const previousIconClass = isRightToLeft ? 'fa-chevron-right' : 'fa-chevron-left';
  const nextIconClass = isRightToLeft ? 'fa-chevron-left' : 'fa-chevron-right';

  return (
    <nav className={styles.pagination} aria-label={displayLabels.paginationAriaLabel}>
      <span>
        {paginationProps.totalItemCount > 0 && formatPageInfo(displayLabels.pageInfoTemplate, paginationProps.firstItemNumber, paginationProps.lastItemNumber, paginationProps.totalItemCount)}
      </span>
      <div className={styles.pageButtons}>
        <button type="button" className={styles.pageButton} disabled={currentPageNumber === 1} aria-label={displayLabels.previousPageLabel} onClick={() => onPageChange(currentPageNumber - 1)}>
          <i className={`fa-solid ${previousIconClass}`} aria-hidden="true" />
        </button>
        {buildVisiblePageButtons(currentPageNumber, pageCount).map((pageEntry, entryIndex) => pageEntry === PAGE_GAP_MARKER
          ? <span key={`gap-${entryIndex}`} className={styles.pageGap} aria-hidden="true">…</span>
          : (
            <button
              key={pageEntry}
              type="button"
              className={`${styles.pageButton} ${pageEntry === currentPageNumber ? styles.pageButtonActive : ''}`}
              aria-current={pageEntry === currentPageNumber ? 'page' : undefined}
              onClick={() => onPageChange(pageEntry)}
            >
              {pageEntry}
            </button>
          ))}
        <button type="button" className={styles.pageButton} disabled={currentPageNumber === pageCount} aria-label={displayLabels.nextPageLabel} onClick={() => onPageChange(currentPageNumber + 1)}>
          <i className={`fa-solid ${nextIconClass}`} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
};
