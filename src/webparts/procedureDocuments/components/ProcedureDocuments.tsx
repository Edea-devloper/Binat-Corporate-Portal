import * as React from 'react';
import styles from './ProcedureDocuments.module.scss';
import type { IProcedureDocumentsProps } from './IProcedureDocumentsProps';
import { IProcedureDocument } from '../models/IProcedureDocument';
import { openDocumentInNewTab, startDocumentDownload } from '../utilities/documentLinks';
import { useProcedureLibraryData, LibraryLoadStatus } from './hooks/useProcedureLibraryData';
import { useLibraryFilterState } from './hooks/useLibraryFilterState';
import { useCurrentUserAudience } from './hooks/useCurrentUserAudience';
import { useProcedureLibraryViewModel } from './hooks/useProcedureLibraryViewModel';
import { useDocumentDetails } from './hooks/useDocumentDetails';
import { useToastMessage } from './hooks/useToastMessage';
import { getDisplayColumnFieldNames } from '../utilities/viewModelResolver';
import { LibraryTitleBar } from './common/LibraryTitleBar';
import { StatusPlaceholder } from './common/StatusPlaceholder';
import { ToastNotification } from './common/ToastNotification';
import { CategoryFilterBar } from './categoryBar/CategoryFilterBar';
import { FilterSidebar } from './filterSidebar/FilterSidebar';
import { DocumentResultsPanel } from './results/DocumentResultsPanel';
import { DocumentDetailsDrawer } from './detailsDrawer/DocumentDetailsDrawer';

/** Placeholder for the non-ready states; returns undefined once the data is ready. */
function renderStatusPlaceholder(loadStatus: LibraryLoadStatus, componentProps: IProcedureDocumentsProps): JSX.Element | undefined {
  const { displayLabels } = componentProps;
  if (loadStatus === 'notConfigured') {
    return (
      <StatusPlaceholder
        iconClass="fa-solid fa-gear"
        title={displayLabels.notConfiguredTitle}
        description={displayLabels.notConfiguredDescription}
        actionLabel={componentProps.isPageInEditMode ? displayLabels.configureButtonLabel : undefined}
        onAction={componentProps.onConfigureWebPart}
      />
    );
  }
  if (loadStatus === 'loading') return <StatusPlaceholder iconClass="fa-solid fa-spinner" isIconSpinning description={displayLabels.loadingLabel} />;
  if (loadStatus === 'error') return <StatusPlaceholder iconClass="fa-solid fa-triangle-exclamation" description={displayLabels.loadErrorMessage} />;
  return undefined;
}

/**
 * Policies & Procedures library: title bar, scrollable category tiles, filter sidebar,
 * searchable/sortable documents table and a details drawer — all driven by the
 * instance's property pane configuration and the selected SharePoint library.
 */
const ProcedureDocuments: React.FC<IProcedureDocumentsProps> = (componentProps) => {
  const { context, settings, displayLabels } = componentProps;
  const libraryData = useProcedureLibraryData(context, settings, getDisplayColumnFieldNames(settings));
  const [filterState, filterActions] = useLibraryFilterState(settings.defaultSortOption, settings.categoryFieldInternalName);
  const audienceContext = useCurrentUserAudience(context, settings.audienceFieldInternalName, settings.universalAudienceValues);
  const viewModel = useProcedureLibraryViewModel(settings, libraryData.libraryFields, libraryData.documents, filterState, audienceContext, displayLabels);
  const [selectedDocument, setSelectedDocument] = React.useState<IProcedureDocument | undefined>(undefined);
  const documentDetails = useDocumentDetails(context, settings.libraryId, selectedDocument, settings.maxVersionHistoryEntries);
  const toast = useToastMessage();

  const closeDrawer = React.useCallback(() => setSelectedDocument(undefined), []);
  const downloadDocument = (procedureDocument: IProcedureDocument): void => {
    startDocumentDownload(procedureDocument, context.pageContext.web.absoluteUrl);
    toast.showToastMessage(displayLabels.downloadStartedMessage);
  };

  const statusPlaceholder = renderStatusPlaceholder(libraryData.loadStatus, componentProps);
  const hasCategoryBar = settings.showCategoryBar && viewModel.categoryOptions.length > 0;
  const hasSidebar = settings.showFilterPanel;
  const selectedCategoryValue = selectedDocument && settings.categoryFieldInternalName
    ? selectedDocument.fieldValues[settings.categoryFieldInternalName]?.displayTexts[0] : undefined;

  return (
    <div className={styles.procedureDocuments} dir={settings.isRightToLeft ? 'rtl' : 'ltr'}>
      {settings.showTitleBar && <LibraryTitleBar title={settings.title} subtitle={settings.subtitle} iconClass={settings.titleIconClass} />}
      {statusPlaceholder || (
        <>
          {hasCategoryBar && (
            <CategoryFilterBar
              categoryOptions={viewModel.categoryOptions}
              documentCountByCategory={viewModel.documentCountByCategory}
              totalDocumentCount={viewModel.documentCountAcrossCategories}
              selectedCategoryValue={filterState.selectedCategoryValue}
              showAllCategoriesTile={settings.showAllCategoriesTile}
              isRightToLeft={settings.isRightToLeft}
              displayLabels={displayLabels}
              onSelectCategory={filterActions.selectCategory}
            />
          )}
          <div className={`${styles.libraryLayout} ${hasSidebar ? '' : styles.libraryLayoutWithoutSidebar}`}>
            {hasSidebar && (
              <FilterSidebar
                instanceId={componentProps.instanceId}
                sidebarFilters={viewModel.sidebarFilters}
                categoryFieldInternalName={settings.categoryFieldInternalName}
                filterState={filterState}
                filterActions={filterActions}
                showMyAudienceToggle={!!settings.audienceFieldInternalName}
                showModifiedDateFilter={settings.showModifiedDateFilter}
                displayLabels={displayLabels}
              />
            )}
            <DocumentResultsPanel
              instanceId={componentProps.instanceId}
              visibleDocuments={viewModel.visibleDocuments}
              displayColumns={viewModel.displayColumns}
              categoryOptions={viewModel.categoryOptions}
              categoryOptionsByValue={viewModel.categoryOptionsByValue}
              sidebarFilters={viewModel.sidebarFilters}
              categoryFieldInternalName={settings.categoryFieldInternalName}
              filterState={filterState}
              filterActions={filterActions}
              selectedDocumentId={selectedDocument?.itemId}
              pageSize={settings.pageSize}
              newBadgeDays={settings.newBadgeDays}
              isCategorySortAvailable={viewModel.categoryOptions.length > 0}
              isRightToLeft={settings.isRightToLeft}
              displayLabels={displayLabels}
              onOpenDetails={procedureDocument => setSelectedDocument(procedureDocument)}
              onOpenDocument={openDocumentInNewTab}
              onDownloadDocument={downloadDocument}
            />
          </div>
        </>
      )}
      {selectedDocument && (
        <DocumentDetailsDrawer
          procedureDocument={selectedDocument}
          documentCategory={selectedCategoryValue ? viewModel.categoryOptionsByValue[selectedCategoryValue] : undefined}
          displayColumns={viewModel.displayColumns}
          categoryOptionsByValue={viewModel.categoryOptionsByValue}
          documentDetails={documentDetails}
          isRightToLeft={settings.isRightToLeft}
          displayLabels={displayLabels}
          onClose={closeDrawer}
          onOpenDocument={openDocumentInNewTab}
          onDownloadDocument={downloadDocument}
        />
      )}
      <ToastNotification message={toast.toastMessage} isVisible={toast.isToastVisible} isRightToLeft={settings.isRightToLeft} />
    </div>
  );
};

export default ProcedureDocuments;
