import { readCacheThenRefresh, CacheDelta, CacheOptions, CacheEnv } from "../../../utilities/cache/cache-core";
import { getSharePointListSentinel } from "../../../utilities/cache/cache-sharepoint";
import { spfi, SPFx } from "@pnp/sp";
import "@pnp/sp/webs";
import "@pnp/sp/lists";
import "@pnp/sp/items";
import { WebPartContext } from "@microsoft/sp-webpart-base";

export async function readPhotoGalleryCacheThenRefresh(
  context: WebPartContext,
  listId: string,
  onDelta?: (delta: CacheDelta<any[]>) => void,
  cacheOptions?: CacheOptions
): Promise<{ env: CacheEnv<any[]> | null; cacheKey: string }> {

  const cleanListId = listId?.replace(/[{}]/g, "");

  const fetcher = async (): Promise<any[]> => {
    try {
      const _sp = spfi().using(SPFx(context));
      const items = await _sp.web.lists.getById(cleanListId).items
        .select(
          "ID",
          "FileLeafRef",
          "FileRef",
          "Label",
          "Link",
          "Order0",
          "IsActive"
        )
        .top(5000)();
      return items;
    } catch (error) {
      console.warn("Failed fetching photo gallery with custom columns, falling back to basic columns:", error);
      try {
        const _sp = spfi().using(SPFx(context));
        const fallbackItems = await _sp.web.lists.getById(cleanListId).items
          .select("ID", "FileLeafRef", "FileRef")
          .top(5000)();
        return fallbackItems;
      } catch (fallbackError) {
        console.error("Failed fetching photo gallery even with basic columns:", fallbackError);
        return [];
      }
    }
  };

  const sentinel = () => getSharePointListSentinel(context, cleanListId);

  return readCacheThenRefresh<any[]>(
    context,
    cleanListId,
    fetcher,
    sentinel,
    onDelta,
    cacheOptions
  );
}
