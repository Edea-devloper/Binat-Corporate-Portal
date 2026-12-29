import { WebPartContext } from '@microsoft/sp-webpart-base';
import '@pnp/sp/webs';
import '@pnp/sp/site-users/web';
import '@pnp/sp/site-groups';
import { createSharePointClient } from '../../../utilities/sharepoint/sharePointClient';

/**
 * Loads the titles of the SharePoint groups the current user belongs to on this site.
 * These are matched against the document "audience" column for the
 * "relevant to my role" filter. Returns an empty list when membership cannot be read.
 */
export async function loadCurrentUserGroupTitles(context: WebPartContext): Promise<string[]> {
  try {
    const userGroups: Array<{ Title: string }> = await createSharePointClient(context).web.currentUser.groups.select('Title')();
    return userGroups.map(userGroup => userGroup.Title);
  } catch (error) {
    console.warn('[ProcedureDocuments] Could not read the current user groups:', error);
    return [];
  }
}
