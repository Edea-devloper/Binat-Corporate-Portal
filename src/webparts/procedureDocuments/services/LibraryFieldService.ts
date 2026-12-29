import { WebPartContext } from '@microsoft/sp-webpart-base';
import '@pnp/sp/webs';
import '@pnp/sp/lists';
import '@pnp/sp/fields';
import { createSharePointClient, normalizeListId } from '../../../utilities/sharepoint/sharePointClient';
import { ILibraryField, LibraryFieldKind } from '../models/ILibraryField';
import { VERSION_FIELD_INTERNAL_NAME } from '../constants/defaultSettings';

/** Raw field metadata as returned by the SharePoint REST API. */
interface ISharePointFieldMetadata {
  InternalName: string;
  Title: string;
  TypeAsString: string;
  LookupField?: string;
  Choices?: string[] | { results?: string[] };
}

/** Maps SharePoint field types to the kinds the web part knows how to render. */
const FIELD_KIND_BY_SHAREPOINT_TYPE: Record<string, LibraryFieldKind> = {
  Text: 'text',
  Note: 'note',
  Choice: 'choice',
  MultiChoice: 'multiChoice',
  Number: 'number',
  Currency: 'number',
  Integer: 'number',
  Counter: 'number',
  DateTime: 'dateTime',
  Boolean: 'boolean',
  User: 'person',
  UserMulti: 'multiPerson',
  Lookup: 'lookup',
  LookupMulti: 'multiLookup',
  TaxonomyFieldType: 'taxonomy',
  TaxonomyFieldTypeMulti: 'multiTaxonomy',
  URL: 'url',
  File: 'file'
};

/** Visible-but-technical columns that make no sense in an end-user table. */
const EXCLUDED_FIELD_INTERNAL_NAMES: string[] = ['ID', 'ContentTypeId', 'FileRef', 'FileDirRef', 'FSObjType', 'CheckoutUser'];

/** Version column added manually because some libraries mark it as hidden. */
const VERSION_PSEUDO_FIELD: ILibraryField = {
  internalName: VERSION_FIELD_INTERNAL_NAME,
  title: 'Version',
  typeAsString: 'Text',
  kind: 'text'
};

/** Resolves the web part field kind for a SharePoint type, or undefined if unsupported. */
export function resolveFieldKind(typeAsString: string): LibraryFieldKind | undefined {
  return FIELD_KIND_BY_SHAREPOINT_TYPE[typeAsString];
}

/** Choice values arrive as an array (minimal metadata) or wrapped in "results" (verbose). */
function readChoiceValues(choices: ISharePointFieldMetadata['Choices']): string[] | undefined {
  if (!choices) return undefined;
  return Array.isArray(choices) ? choices : choices.results;
}

/** Converts SharePoint field metadata into the web part model (undefined when unsupported). */
function mapFieldMetadata(fieldMetadata: ISharePointFieldMetadata): ILibraryField | undefined {
  const fieldKind = resolveFieldKind(fieldMetadata.TypeAsString);
  if (!fieldKind || EXCLUDED_FIELD_INTERNAL_NAMES.indexOf(fieldMetadata.InternalName) !== -1) return undefined;

  return {
    internalName: fieldMetadata.InternalName,
    title: fieldMetadata.Title,
    typeAsString: fieldMetadata.TypeAsString,
    kind: fieldKind,
    lookupFieldName: fieldMetadata.LookupField || undefined,
    choices: readChoiceValues(fieldMetadata.Choices)
  };
}

/**
 * Loads the visible, displayable columns of a document library, sorted by display name.
 * Used both by the property pane (column pickers) and by the data service.
 */
export async function loadLibraryFields(context: WebPartContext, libraryId: string): Promise<ILibraryField[]> {
  const sharePointClient = createSharePointClient(context);
  const fieldMetadataList: ISharePointFieldMetadata[] = await sharePointClient.web.lists
    .getById(normalizeListId(libraryId))
    .fields
    .filter('Hidden eq false')
    .select('InternalName', 'Title', 'TypeAsString', 'LookupField', 'Choices')();

  const libraryFields = fieldMetadataList
    .map(mapFieldMetadata)
    .filter((libraryField): libraryField is ILibraryField => !!libraryField);

  const hasVersionField = libraryFields.some(libraryField => libraryField.internalName === VERSION_FIELD_INTERNAL_NAME);
  if (!hasVersionField) libraryFields.push(VERSION_PSEUDO_FIELD);

  return libraryFields.sort((firstField, secondField) => firstField.title.localeCompare(secondField.title));
}
