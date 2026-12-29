import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { IProcedureDocument } from '../../models/IProcedureDocument';
import { IResolvedCategoryOption, IResolvedDisplayColumn } from '../../models/ILibraryFilterState';
import { getDaysSinceDate } from '../../utilities/dateUtilities';
import { FieldValueView } from '../common/FieldValueView';
import { FileTypeIcon } from '../common/FileTypeIcon';

/** Maximum description characters shown under the title, as in the mockup. */
const SUBTITLE_MAXIMUM_LENGTH = 52;

export interface IDocumentTableRowProps {
  procedureDocument: IProcedureDocument;
  displayColumns: IResolvedDisplayColumn[];
  categoryOptionsByValue: Record<string, IResolvedCategoryOption>;
  isSelected: boolean;
  newBadgeDays: number;
  displayLabels: IDisplayLabels;
  onOpenDetails: (procedureDocument: IProcedureDocument, rowElement: HTMLTableRowElement) => void;
  onOpenDocument: (procedureDocument: IProcedureDocument) => void;
  onDownloadDocument: (procedureDocument: IProcedureDocument) => void;
}

/** Shortens the description for the one-line subtitle. */
function buildSubtitle(description: string): string {
  return description.length > SUBTITLE_MAXIMUM_LENGTH ? `${description.slice(0, SUBTITLE_MAXIMUM_LENGTH)}...` : description;
}

/** First cell: file icon, title, optional "new" badge and description excerpt. */
const DocumentNameCell: React.FC<{ procedureDocument: IProcedureDocument; isNew: boolean; displayLabels: IDisplayLabels }> = ({ procedureDocument, isNew, displayLabels }) => (
  <td data-column-label={displayLabels.nameColumnLabel}>
    <div className={styles.documentName}>
      <FileTypeIcon fileExtension={procedureDocument.fileExtension} />
      <div className={styles.documentNameText}>
        <div className={styles.documentTitle} title={procedureDocument.title}>
          {procedureDocument.title}
          {isNew && <span className={styles.newBadge}>{displayLabels.newBadgeLabel}</span>}
        </div>
        {procedureDocument.description && (
          <div className={styles.documentSubtitle} title={procedureDocument.description}>
            <span className={styles.documentSubtitleTruncated}>{buildSubtitle(procedureDocument.description)}</span>
            <span className={styles.documentSubtitleFull}>{procedureDocument.description}</span>
          </div>
        )}
      </div>
    </div>
  </td>
);

/** Last cell: open and download buttons (they do not open the details drawer). */
const DocumentActionsCell: React.FC<Pick<IDocumentTableRowProps, 'procedureDocument' | 'displayLabels' | 'onOpenDocument' | 'onDownloadDocument'>> = (cellProps) => {
  const runWithoutRowClick = (clickEvent: React.MouseEvent, documentAction: (procedureDocument: IProcedureDocument) => void): void => {
    clickEvent.stopPropagation();
    documentAction(cellProps.procedureDocument);
  };
  return (
    <td>
      <div className={styles.rowActions}>
        <button type="button" className={styles.iconButton} title={cellProps.displayLabels.openDocumentLabel} aria-label={`${cellProps.displayLabels.openDocumentLabel}: ${cellProps.procedureDocument.title}`} onClick={clickEvent => runWithoutRowClick(clickEvent, cellProps.onOpenDocument)}>
          <i className="fa-regular fa-eye" aria-hidden="true" />
        </button>
        <button type="button" className={styles.iconButton} title={cellProps.displayLabels.downloadLabel} aria-label={`${cellProps.displayLabels.downloadLabel}: ${cellProps.procedureDocument.title}`} onClick={clickEvent => runWithoutRowClick(clickEvent, cellProps.onDownloadDocument)}>
          <i className="fa-solid fa-download" aria-hidden="true" />
        </button>
      </div>
    </td>
  );
};

/** One table row; clicking it or pressing Enter opens the details drawer. */
export const DocumentTableRow: React.FC<IDocumentTableRowProps> = (rowProps) => {
  const { procedureDocument } = rowProps;
  const isNew = rowProps.newBadgeDays > 0 && getDaysSinceDate(procedureDocument.modifiedIsoDate) <= rowProps.newBadgeDays;
  const openDetailsFromEvent = (rowEvent: React.SyntheticEvent<HTMLTableRowElement>): void => rowProps.onOpenDetails(procedureDocument, rowEvent.currentTarget);

  return (
    <tr
      className={`${styles.documentRow} ${rowProps.isSelected ? styles.documentRowSelected : ''}`}
      tabIndex={0}
      onClick={openDetailsFromEvent}
      onKeyDown={keyboardEvent => { if (keyboardEvent.key === 'Enter' && keyboardEvent.target === keyboardEvent.currentTarget) openDetailsFromEvent(keyboardEvent); }}
    >
      <DocumentNameCell procedureDocument={procedureDocument} isNew={isNew} displayLabels={rowProps.displayLabels} />
      {rowProps.displayColumns.map(displayColumn => (
        <td
          key={displayColumn.fieldInternalName}
          data-column-label={displayColumn.headerLabel}
          className={[displayColumn.fieldKind === 'dateTime' ? styles.dateCell : '', displayColumn.hideOnSmallScreens ? styles.hideOnSmallScreens : ''].join(' ')}
        >
          <FieldValueView column={displayColumn} fieldValue={procedureDocument.fieldValues[displayColumn.fieldInternalName]} categoryOptionsByValue={rowProps.categoryOptionsByValue} />
        </td>
      ))}
      <DocumentActionsCell {...rowProps} />
    </tr>
  );
};
