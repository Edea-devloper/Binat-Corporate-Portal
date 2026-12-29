import * as React from 'react';
import * as ReactDom from 'react-dom';
import { FocusTrapZone } from '@fluentui/react/lib/FocusTrapZone';
import styles from '../ProcedureDocuments.module.scss';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { IProcedureDocument } from '../../models/IProcedureDocument';
import { IResolvedCategoryOption, IResolvedDisplayColumn } from '../../models/ILibraryFilterState';
import { IDocumentDetailsState } from '../hooks/useDocumentDetails';
import { FileTypeIcon } from '../common/FileTypeIcon';
import { DocumentMetadataGrid, DrawerSectionHeading, PermissionNotes, VersionHistoryList } from './DrawerSections';

export interface IDocumentDetailsDrawerProps {
  procedureDocument: IProcedureDocument;
  documentCategory: IResolvedCategoryOption | undefined;
  displayColumns: IResolvedDisplayColumn[];
  categoryOptionsByValue: Record<string, IResolvedCategoryOption>;
  documentDetails: IDocumentDetailsState;
  isRightToLeft: boolean;
  displayLabels: IDisplayLabels;
  onClose: () => void;
  onOpenDocument: (procedureDocument: IProcedureDocument) => void;
  onDownloadDocument: (procedureDocument: IProcedureDocument) => void;
}

/** Drawer header: close button, file icon, title and category badge. */
const DrawerHeader: React.FC<Pick<IDocumentDetailsDrawerProps, 'procedureDocument' | 'documentCategory' | 'displayLabels' | 'onClose'>> = (headerProps) => {
  const { documentCategory, displayLabels } = headerProps;
  return (
    <div className={styles.drawerHeader}>
      <button type="button" className={styles.drawerCloseButton} aria-label={displayLabels.closeLabel} onClick={headerProps.onClose}>
        <i className="fa-solid fa-xmark" aria-hidden="true" />
      </button>
      <div className={styles.drawerFile}>
        <FileTypeIcon fileExtension={headerProps.procedureDocument.fileExtension} sizeClassName={styles.drawerFileIcon} />
        <div>
          <h2 className={styles.drawerTitle}>{headerProps.procedureDocument.title}</h2>
          {documentCategory && (
            <span className={`${styles.categoryBadge} ${styles[`theme_${documentCategory.colorTheme}`]}`}>
              {displayLabels.drawerCategoryPrefix}{documentCategory.label}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

/** Drawer footer: open (primary) and download (secondary) buttons. */
const DrawerFooter: React.FC<Pick<IDocumentDetailsDrawerProps, 'procedureDocument' | 'displayLabels' | 'onOpenDocument' | 'onDownloadDocument'>> = (footerProps) => (
  <div className={styles.drawerFooter}>
    <button type="button" className={styles.drawerPrimaryButton} onClick={() => footerProps.onOpenDocument(footerProps.procedureDocument)}>
      <i className="fa-regular fa-eye" aria-hidden="true" /> {footerProps.displayLabels.openDocumentLabel}
    </button>
    <button type="button" className={styles.drawerSecondaryButton} onClick={() => footerProps.onDownloadDocument(footerProps.procedureDocument)}>
      <i className="fa-solid fa-download" aria-hidden="true" /> {footerProps.displayLabels.downloadLabel}
    </button>
  </div>
);

/**
 * Side drawer with the document's description, metadata, version history and
 * permissions. Rendered on <body> (so SharePoint containers cannot clip it), traps
 * keyboard focus, closes on Escape or overlay click, and restores focus to the row.
 */
export const DocumentDetailsDrawer: React.FC<IDocumentDetailsDrawerProps> = (drawerProps) => {
  const { procedureDocument, documentDetails, displayLabels, onClose } = drawerProps;
  const textDirection = drawerProps.isRightToLeft ? 'rtl' : 'ltr';

  React.useEffect(() => {
    const closeOnEscape = (keyboardEvent: KeyboardEvent): void => { if (keyboardEvent.key === 'Escape') onClose(); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return ReactDom.createPortal(
    <div className={styles.drawerLayer} dir={textDirection}>
      <div className={styles.drawerOverlay} onClick={onClose} aria-hidden="true" />
      <aside className={styles.drawer} dir={textDirection} role="dialog" aria-modal="true" aria-label={displayLabels.drawerAriaLabel}>
        <FocusTrapZone className={styles.drawerFocusZone} isClickableOutsideFocusTrap={true}>
          <DrawerHeader procedureDocument={procedureDocument} documentCategory={drawerProps.documentCategory} displayLabels={displayLabels} onClose={onClose} />
          <div className={styles.drawerBody}>
            {procedureDocument.description && <p className={styles.drawerDescription}>{procedureDocument.description}</p>}
            {drawerProps.displayColumns.length > 0 && <DrawerSectionHeading iconClass="fa-solid fa-tags" headingText={displayLabels.propertiesHeading} />}
            <DocumentMetadataGrid procedureDocument={procedureDocument} displayColumns={drawerProps.displayColumns} categoryOptionsByValue={drawerProps.categoryOptionsByValue} />
            <DrawerSectionHeading iconClass="fa-solid fa-clock-rotate-left" headingText={displayLabels.versionHistoryHeading} />
            <VersionHistoryList versionHistory={documentDetails.versionHistory} isLoading={documentDetails.isLoading} displayLabels={displayLabels} />
            <DrawerSectionHeading iconClass="fa-solid fa-lock" headingText={displayLabels.permissionsHeading} />
            <PermissionNotes permissionSummary={documentDetails.permissionSummary} isLoading={documentDetails.isLoading} displayLabels={displayLabels} />
          </div>
          <DrawerFooter procedureDocument={procedureDocument} displayLabels={displayLabels} onOpenDocument={drawerProps.onOpenDocument} onDownloadDocument={drawerProps.onDownloadDocument} />
        </FocusTrapZone>
      </aside>
    </div>,
    document.body
  );
};
