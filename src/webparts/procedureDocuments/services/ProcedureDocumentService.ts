import { WebPartContext } from '@microsoft/sp-webpart-base';
import '@pnp/sp/webs';
import '@pnp/sp/lists';
import '@pnp/sp/items';
import { readCacheThenRefresh } from '../../../utilities/cache/cache-core';
import { getSharePointListSentinel } from '../../../utilities/cache/cache-sharepoint';
import { createSharePointClient, normalizeListId } from '../../../utilities/sharepoint/sharePointClient';
import { ILibraryField } from '../models/ILibraryField';
import { IProcedureDocument } from '../models/IProcedureDocument';
import { loadLibraryFields } from './LibraryFieldService';
import { buildItemQueryParts } from './ItemQueryBuilder';
import { isFileItem, mapListItemToProcedureDocument } from './DocumentItemMapper';
import { RawListItem } from './FieldValueFormatter';

/** Everything the UI needs from the configured library. */
export interface IProcedureLibraryData {
  /** Library fields referenced by this instance's configuration. */
  fields: ILibraryField[];
  documents: IProcedureDocument[];
}

/** Describes which library and which columns one web part instance needs. */
export interface IProcedureLibraryRequest {
  context: WebPartContext;
  libraryId: string;
  requiredFieldNames: string[];
  titleFieldInternalName: string;
  descriptionFieldInternalName: string;
  /** 0 disables local caching and always reads live data. */
  cacheDurationMinutes: number;
}

/** Bump when the cached document shape changes so old caches are ignored. */
const DOCUMENT_CACHE_VERSION = 2; // v2: documents carry fileUniqueId for downloads
const ITEMS_PER_REQUEST = 2000;

/** Small, stable string hash (djb2) used to keep cache keys short. */
function hashText(text: string): string {
  let hashValue = 5381;
  for (let characterIndex = 0; characterIndex < text.length; characterIndex++) {
    hashValue = ((hashValue << 5) + hashValue + text.charCodeAt(characterIndex)) | 0;
  }
  return (hashValue >>> 0).toString(36);
}

/**
 * Cache key that is unique per library, per configuration and per user. Including
 * the user guarantees cached results never leak documents between accounts.
 */
function buildCacheResourceId(request: IProcedureLibraryRequest): string {
  const userLoginName = request.context.pageContext.user.loginName || 'anonymous';
  const configurationSignature = [
    request.requiredFieldNames.slice().sort().join(','),
    request.titleFieldInternalName,
    request.descriptionFieldInternalName
  ].join('|');
  return `procedure-documents:${normalizeListId(request.libraryId)}:${hashText(userLoginName)}:${hashText(configurationSignature)}`;
}

/** Reads every item of the library page by page; SharePoint security-trims the results. */
async function fetchAllLibraryItems(request: IProcedureLibraryRequest, requiredFields: ILibraryField[]): Promise<RawListItem[]> {
  const queryParts = buildItemQueryParts(requiredFields);
  let itemsQuery = createSharePointClient(request.context).web.lists
    .getById(normalizeListId(request.libraryId))
    .items
    .select(...queryParts.selectFields)
    .top(ITEMS_PER_REQUEST);
  if (queryParts.expandFields.length > 0) itemsQuery = itemsQuery.expand(...queryParts.expandFields);

  const allItems: RawListItem[] = [];
  for await (const itemsPage of itemsQuery) {
    allItems.push(...(itemsPage as RawListItem[]));
  }
  return allItems;
}

/** Loads field metadata and documents straight from SharePoint (no cache). */
async function fetchProcedureLibraryData(request: IProcedureLibraryRequest): Promise<IProcedureLibraryData> {
  const libraryFields = await loadLibraryFields(request.context, request.libraryId);
  const requiredFields = libraryFields.filter(libraryField => request.requiredFieldNames.indexOf(libraryField.internalName) !== -1);
  const rawItems = await fetchAllLibraryItems(request, requiredFields);

  const documents = rawItems
    .filter(isFileItem)
    .map(rawItem => mapListItemToProcedureDocument(rawItem, {
      requiredFields,
      titleFieldInternalName: request.titleFieldInternalName,
      descriptionFieldInternalName: request.descriptionFieldInternalName
    }));

  return { fields: requiredFields, documents };
}

/**
 * Change indicator for the cache: the library's last-modified stamp (catches
 * added/edited/deleted documents) combined with a time bucket, which forces a
 * full refresh at least once per cache period so permission and schema changes
 * — which do not touch the library stamp — are picked up too.
 */
function createLibraryChangeSentinel(request: IProcedureLibraryRequest): () => Promise<string | undefined> {
  return async () => {
    const librarySentinel = await getSharePointListSentinel(request.context, normalizeListId(request.libraryId));
    const timeBucket = Math.floor(Date.now() / (request.cacheDurationMinutes * 60 * 1000));
    return librarySentinel ? `${librarySentinel}|${timeBucket}` : undefined;
  };
}

/**
 * Loads the library data with the portal's cache-then-refresh strategy: cached
 * documents render instantly and onFreshData fires when SharePoint has newer data.
 */
export async function loadProcedureLibraryData(
  request: IProcedureLibraryRequest,
  onFreshData: (freshData: IProcedureLibraryData) => void
): Promise<IProcedureLibraryData> {
  if (request.cacheDurationMinutes <= 0) return fetchProcedureLibraryData(request);

  const cacheResult = await readCacheThenRefresh<IProcedureLibraryData>(
    request.context,
    buildCacheResourceId(request),
    () => fetchProcedureLibraryData(request),
    createLibraryChangeSentinel(request),
    delta => { if (delta.nextEnv?.value) onFreshData(delta.nextEnv.value); },
    { ttlMinutes: request.cacheDurationMinutes, version: DOCUMENT_CACHE_VERSION }
  );

  // The shared cache swallows fetch errors; re-run without cache so the caller sees the real error.
  return cacheResult.env?.value ?? fetchProcedureLibraryData(request);
}

/** Collects the distinct values of one column across the library (used to seed category tiles). */
export async function loadDistinctFieldValues(context: WebPartContext, libraryId: string, fieldInternalName: string): Promise<string[]> {
  const libraryData = await fetchProcedureLibraryData({
    context,
    libraryId,
    requiredFieldNames: [fieldInternalName],
    titleFieldInternalName: '',
    descriptionFieldInternalName: '',
    cacheDurationMinutes: 0
  });

  const distinctValues: string[] = [];
  libraryData.documents.forEach(procedureDocument => {
    (procedureDocument.fieldValues[fieldInternalName]?.displayTexts || []).forEach(valueText => {
      if (distinctValues.indexOf(valueText) === -1) distinctValues.push(valueText);
    });
  });
  return distinctValues.sort((firstValue, secondValue) => firstValue.localeCompare(secondValue));
}
