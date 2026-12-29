import { spfi, SPFI, SPFx } from '@pnp/sp';
import { WebPartContext } from '@microsoft/sp-webpart-base';

/**
 * Creates a PnPjs client bound to the given SPFx context.
 * Each call returns a client scoped to that context's web, so several web part
 * instances on the same page never share request state.
 */
export function createSharePointClient(context: WebPartContext): SPFI {
  return spfi().using(SPFx(context));
}

/** Removes the curly braces SharePoint sometimes wraps around list GUIDs. */
export function normalizeListId(listId: string): string {
  return (listId || '').replace(/[{}]/g, '').trim();
}
