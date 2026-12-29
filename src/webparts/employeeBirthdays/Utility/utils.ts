/* eslint-disable */
import "@pnp/sp";
import "@pnp/sp/webs";
import "@pnp/sp/lists";
import "@pnp/sp/items";
import "@pnp/sp/site-users/web";
import { CacheDelta, CacheOptions, CacheEnv } from "../../../utilities/cache/cache-core";
import { readSPListCacheThenRefresh } from "../../../utilities/cache/cache-sharepoint";
import { WebPartContext } from "@microsoft/sp-webpart-base";

export const getShowPictureValue = (value: unknown): boolean | undefined => {
  const normalized = typeof value === 'object' && value !== null
    ? (value as { Value?: unknown; Label?: unknown }).Value ?? (value as { Label?: unknown }).Label
    : value;
  if (normalized === true || normalized === 1 || normalized === '1' || normalized === 'true' || normalized === 'Yes' || normalized === 'yes' || normalized === '×›×Ÿ') return true;
  if (normalized === false || normalized === 0 || normalized === '0' || normalized === 'false' || normalized === 'No' || normalized === 'no' || normalized === '×œ×') return false;
  return undefined;
};

/** Resolves the URL from the modern SharePoint Image column response. */
export const getEmployeeImageUrl = (image: unknown): string | undefined => {
  if (!image) return undefined;
  if (typeof image === 'string') {
    const value = image.trim();
    if (!value) return undefined;
    try { return getEmployeeImageUrl(JSON.parse(value)); } catch { return value; }
  }
  if (typeof image !== 'object') return undefined;
  const value = image as Record<string, unknown>;
  const url = value.serverRelativeUrl || value.ServerRelativeUrl || value.absoluteUrl || value.AbsoluteUrl ||
    value.imageUrl || value.ImageUrl || value.thumbnailUrl || value.ThumbnailUrl || value.Url || value.url;
  if (typeof url === 'string' && url) {
    const serverUrl = value.serverUrl || value.ServerUrl;
    return typeof serverUrl === 'string' && url.startsWith('/') ? `${serverUrl.replace(/\/$/, '')}${url}` : url;
  }
  for (const key of ['serverRelativePath', 'ServerRelativePath', 'decodedUrl', 'DecodedUrl', 'Url', 'url', 'Value', 'value', 'Image', 'image', 'data']) {
    const resolved = getEmployeeImageUrl(value[key]);
    if (resolved) return resolved;
  }
  return undefined;
};

interface IAttachmentFile {
  FileName?: string;
  ServerRelativeUrl?: string;
}

const getImageFileNames = (image: unknown): string[] => {
  if (!image) return [];
  if (typeof image === 'string') {
    try { return getImageFileNames(JSON.parse(image)); } catch { return []; }
  }
  if (typeof image !== 'object') return [];
  const value = image as Record<string, unknown>;
  const names = [value.fileName, value.FileName, value.originalImageName, value.OriginalImageName]
    .filter((name): name is string => typeof name === 'string' && !!name.trim());
  return names.length ? names : getImageFileNames(value.Value || value.value);
};

/** Some SharePoint Image columns store the actual image as a list attachment. */
export const getEmployeeImageAttachmentUrl = (image: unknown, attachments?: IAttachmentFile[]): string | undefined => {
  if (!attachments?.length) return undefined;
  const normalize = (name: string): string => {
    try { return decodeURIComponent(name).trim().toLowerCase(); } catch { return name.trim().toLowerCase(); }
  };
  const imageFileNames = getImageFileNames(image).map(normalize);
  return attachments.find(file => file.FileName && imageFileNames.indexOf(normalize(file.FileName)) !== -1)?.ServerRelativeUrl;
};

export async function readContactsCacheThenRefresh(
  context: WebPartContext,
  listId: string,
  onDelta?: (delta: CacheDelta<any[]>) => void,
  cacheOptions?: CacheOptions
): Promise<{ env: CacheEnv<any[]> | null; cacheKey: string }> {

  try {
    return await readSPListCacheThenRefresh<any>(
      context,
      listId,
      onDelta,
      {
        select: [
          "*",
          "AttachmentFiles/FileName",
          "AttachmentFiles/ServerRelativeUrl"
        ],
        expand: ["AttachmentFiles"],
        top: 5000,
        fetchAll: true
      },
      { ...cacheOptions, version: 8, awaitRefresh: true }
    );
  } catch (error) {
    console.error("Unable to load the Employee Directory list:", error);
    throw error;
  }
}
