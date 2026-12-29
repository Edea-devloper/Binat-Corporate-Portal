import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { MULTI_VALUE_FIELD_KINDS, PERSON_FIELD_KINDS } from '../../models/ILibraryField';
import { IDocumentPermissionSummary, IDocumentVersionEntry, IProcedureDocument } from '../../models/IProcedureDocument';
import { IResolvedCategoryOption, IResolvedDisplayColumn } from '../../models/ILibraryFilterState';
import { formatDateAsDayMonthYear } from '../../utilities/dateUtilities';
import { FieldValueView } from '../common/FieldValueView';

/** Section heading with an icon, used for each drawer section. */
export const DrawerSectionHeading: React.FC<{ iconClass: string; headingText: string }> = ({ iconClass, headingText }) => (
  <h3 className={styles.drawerSectionHeading}><i className={iconClass} aria-hidden="true" /> {headingText}</h3>
);

/** People and multi-value columns span both grid columns, as in the mockup. */
function isWideMetadataColumn(displayColumn: IResolvedDisplayColumn): boolean {
  return PERSON_FIELD_KINDS.indexOf(displayColumn.fieldKind) !== -1 || MULTI_VALUE_FIELD_KINDS.indexOf(displayColumn.fieldKind) !== -1;
}

export interface IDocumentMetadataGridProps {
  procedureDocument: IProcedureDocument;
  displayColumns: IResolvedDisplayColumn[];
  categoryOptionsByValue: Record<string, IResolvedCategoryOption>;
}

/** Two-column grid with every configured column value of the document. */
export const DocumentMetadataGrid: React.FC<IDocumentMetadataGridProps> = ({ procedureDocument, displayColumns, categoryOptionsByValue }) => (
  <dl className={styles.metadataGrid}>
    {displayColumns.map(displayColumn => (
      <div key={displayColumn.fieldInternalName} className={isWideMetadataColumn(displayColumn) ? styles.metadataWide : ''}>
        <dt>{displayColumn.headerLabel}</dt>
        <dd>
          <FieldValueView column={displayColumn} fieldValue={procedureDocument.fieldValues[displayColumn.fieldInternalName]} categoryOptionsByValue={categoryOptionsByValue} />
          {!(procedureDocument.fieldValues[displayColumn.fieldInternalName]?.displayTexts.length) && '—'}
        </dd>
      </div>
    ))}
  </dl>
);

export interface IVersionHistoryListProps {
  versionHistory: IDocumentVersionEntry[];
  isLoading: boolean;
  displayLabels: IDisplayLabels;
}

/** Real SharePoint version history (current version first). */
export const VersionHistoryList: React.FC<IVersionHistoryListProps> = ({ versionHistory, isLoading, displayLabels }) => {
  if (isLoading) {
    return <div className={styles.drawerLoading}><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> {displayLabels.loadingLabel}</div>;
  }
  if (versionHistory.length === 0) return <div className={styles.drawerLoading}>{displayLabels.noVersionHistoryMessage}</div>;

  return (
    <ul className={styles.versionHistory}>
      {versionHistory.map(versionEntry => (
        <li key={versionEntry.versionLabel} className={styles.versionHistoryEntry}>
          <span className={styles.versionHistoryLabel}>v{versionEntry.versionLabel}</span>
          <span>{formatDateAsDayMonthYear(versionEntry.createdIsoDate)}</span>
          <span>
            {versionEntry.checkInComment || versionEntry.authorName}
            {versionEntry.isCurrentVersion && <span className={styles.currentVersionBadge}>{displayLabels.currentVersionBadge}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
};

export interface IPermissionNotesProps {
  permissionSummary: IDocumentPermissionSummary | undefined;
  isLoading: boolean;
  displayLabels: IDisplayLabels;
}

/** Explains how the document is shared and what the current user may do with it. */
export const PermissionNotes: React.FC<IPermissionNotesProps> = ({ permissionSummary, isLoading, displayLabels }) => {
  if (isLoading || !permissionSummary) {
    return isLoading ? <div className={styles.drawerLoading}><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /></div> : null;
  }
  return (
    <>
      <div className={styles.permissionNote}>
        <i className="fa-solid fa-circle-info" aria-hidden="true" />
        <span>{permissionSummary.hasUniquePermissions ? displayLabels.uniquePermissionsMessage : displayLabels.inheritedPermissionsMessage}</span>
      </div>
      <div className={styles.permissionNote}>
        <i className={permissionSummary.currentUserCanEdit ? 'fa-solid fa-pen' : 'fa-solid fa-eye'} aria-hidden="true" />
        <span>{permissionSummary.currentUserCanEdit ? displayLabels.canEditMessage : displayLabels.viewOnlyMessage}</span>
      </div>
    </>
  );
};
