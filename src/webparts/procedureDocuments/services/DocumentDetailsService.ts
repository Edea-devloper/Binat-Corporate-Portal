import { WebPartContext } from '@microsoft/sp-webpart-base';
import '@pnp/sp/webs';
import '@pnp/sp/lists';
import '@pnp/sp/items';
import '@pnp/sp/files';
import '@pnp/sp/files/item';
import '@pnp/sp/security';
import { IItem } from '@pnp/sp/items';
import { PermissionKind } from '@pnp/sp/security';
import { createSharePointClient, normalizeListId } from '../../../utilities/sharepoint/sharePointClient';
import { IDocumentPermissionSummary, IDocumentVersionEntry } from '../models/IProcedureDocument';

/** Shape of a historical file version returned by File/Versions. */
interface IFileVersionResponse {
  VersionLabel: string;
  Created: string;
  CheckInComment?: string;
  CreatedBy?: { Title?: string };
}

/** Shape of the current file returned by the item's File endpoint. */
interface ICurrentFileResponse {
  UIVersionLabel: string;
  TimeLastModified: string;
  CheckInComment?: string;
  ModifiedBy?: { Title?: string };
}

/** Returns the PnPjs item reference of a document in the configured library. */
function getDocumentItem(context: WebPartContext, libraryId: string, itemId: number): IItem {
  return createSharePointClient(context).web.lists.getById(normalizeListId(libraryId)).items.getById(itemId);
}

/** Loads the current version of the file as a history entry. */
async function loadCurrentVersionEntry(documentItem: IItem): Promise<IDocumentVersionEntry> {
  const currentFile: ICurrentFileResponse = await documentItem.file
    .select('UIVersionLabel', 'TimeLastModified', 'CheckInComment', 'ModifiedBy/Title')
    .expand('ModifiedBy')();

  return {
    versionLabel: currentFile.UIVersionLabel,
    createdIsoDate: currentFile.TimeLastModified,
    authorName: currentFile.ModifiedBy?.Title || '',
    checkInComment: currentFile.CheckInComment || '',
    isCurrentVersion: true
  };
}

/** Loads the previous (historical) versions of the file, newest first. */
async function loadPreviousVersionEntries(documentItem: IItem): Promise<IDocumentVersionEntry[]> {
  const fileVersions: IFileVersionResponse[] = await documentItem.file.versions
    .select('VersionLabel', 'Created', 'CheckInComment', 'CreatedBy/Title')
    .expand('CreatedBy')();

  return fileVersions
    .map(fileVersion => ({
      versionLabel: fileVersion.VersionLabel,
      createdIsoDate: fileVersion.Created,
      authorName: fileVersion.CreatedBy?.Title || '',
      checkInComment: fileVersion.CheckInComment || '',
      isCurrentVersion: false
    }))
    .sort((firstVersion, secondVersion) => secondVersion.createdIsoDate.localeCompare(firstVersion.createdIsoDate));
}

/**
 * Loads the version history of a document (current version first), limited to
 * the configured number of entries. Requires the user's "View Versions" right;
 * when it is missing only the current version is returned.
 */
export async function loadDocumentVersionHistory(
  context: WebPartContext,
  libraryId: string,
  itemId: number,
  maximumEntries: number
): Promise<IDocumentVersionEntry[]> {
  const documentItem = getDocumentItem(context, libraryId, itemId);
  const currentVersionEntry = await loadCurrentVersionEntry(documentItem);
  const previousVersionEntries = await loadPreviousVersionEntries(documentItem).catch(() => [] as IDocumentVersionEntry[]);
  return [currentVersionEntry].concat(previousVersionEntries).slice(0, Math.max(1, maximumEntries));
}

/** Determines whether the document has its own permissions and whether the user may edit it. */
export async function loadDocumentPermissionSummary(
  context: WebPartContext,
  libraryId: string,
  itemId: number
): Promise<IDocumentPermissionSummary> {
  const documentItem = getDocumentItem(context, libraryId, itemId);
  const [uniquePermissionResponse, currentUserCanEdit] = await Promise.all([
    documentItem.select('HasUniqueRoleAssignments')<{ HasUniqueRoleAssignments: boolean }>(),
    documentItem.currentUserHasPermissions(PermissionKind.EditListItems)
  ]);
  return { hasUniquePermissions: !!uniquePermissionResponse.HasUniqueRoleAssignments, currentUserCanEdit };
}
