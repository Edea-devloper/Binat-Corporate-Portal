import * as React from 'react';
import { WebPartContext } from '@microsoft/sp-webpart-base';
import { IDocumentPermissionSummary, IDocumentVersionEntry, IProcedureDocument } from '../../models/IProcedureDocument';
import { loadDocumentPermissionSummary, loadDocumentVersionHistory } from '../../services/DocumentDetailsService';

/** Lazily loaded details of the document shown in the drawer. */
export interface IDocumentDetailsState {
  isLoading: boolean;
  versionHistory: IDocumentVersionEntry[];
  permissionSummary?: IDocumentPermissionSummary;
}

const INITIAL_DETAILS_STATE: IDocumentDetailsState = { isLoading: false, versionHistory: [] };

/**
 * Loads the version history and permission summary when a document is opened in
 * the drawer. Each part fails independently so one missing right does not hide the other.
 */
export function useDocumentDetails(
  context: WebPartContext,
  libraryId: string,
  selectedDocument: IProcedureDocument | undefined,
  maxVersionHistoryEntries: number
): IDocumentDetailsState {
  const [detailsState, setDetailsState] = React.useState<IDocumentDetailsState>(INITIAL_DETAILS_STATE);
  const selectedItemId = selectedDocument?.itemId;

  React.useEffect(() => {
    if (selectedItemId === undefined) {
      setDetailsState(INITIAL_DETAILS_STATE);
      return undefined;
    }

    let isCurrentDocument = true;
    setDetailsState({ isLoading: true, versionHistory: [] });

    Promise.all([
      loadDocumentVersionHistory(context, libraryId, selectedItemId, maxVersionHistoryEntries).catch(() => [] as IDocumentVersionEntry[]),
      loadDocumentPermissionSummary(context, libraryId, selectedItemId).catch(() => undefined)
    ]).then(([versionHistory, permissionSummary]) => {
      if (isCurrentDocument) setDetailsState({ isLoading: false, versionHistory, permissionSummary });
    }).catch(() => undefined);

    return () => { isCurrentDocument = false; };
  }, [context, libraryId, selectedItemId, maxVersionHistoryEntries]);

  return detailsState;
}
