/* eslint-disable */
import "@pnp/sp";
import "@pnp/sp/webs";
import "@pnp/sp/lists";
import "@pnp/sp/items";
import { CacheDelta, CacheOptions, CacheEnv } from "../../../utilities/cache/cache-core";
import { readSPListCacheThenRefresh } from "../../../utilities/cache/cache-sharepoint";
import { WebPartContext } from "@microsoft/sp-webpart-base";

export async function readQuickLinksCacheThenRefresh(
  context: WebPartContext,
  listId: string,
  onDelta?: (delta: CacheDelta<any[]>) => void,
  cacheOptions?: CacheOptions
): Promise<{ env: CacheEnv<any[]> | null; cacheKey: string }> {

  return readSPListCacheThenRefresh<any>(
    context,
    listId,
    onDelta,
    {
      select: [
        "ID",
        "SystemLabel",
        "SystemSubject",
        "SystemLogo",
        "Link",
        "Attachments",
        "AttachmentFiles",
        "Order0",
        "Order",
        "IsActive"
      ],
      expand: [
        "AttachmentFiles"
      ],
      top: 5000,
      fetchAll: true
    },
    cacheOptions
  );
}
