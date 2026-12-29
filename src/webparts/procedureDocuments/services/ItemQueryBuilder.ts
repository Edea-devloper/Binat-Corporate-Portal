import { ILibraryField } from '../models/ILibraryField';

/** The $select and $expand parts of a list item query. */
export interface IItemQueryParts {
  selectFields: string[];
  expandFields: string[];
}

/** Columns every document query needs, regardless of what the editor configured. */
const ALWAYS_SELECTED_FIELDS: string[] = [
  'ID', 'Title', 'FileLeafRef', 'FileRef', 'UniqueId', 'File_x0020_Type', 'Modified', 'FSObjType', 'OData__UIVersionString'
];

/** Navigation property holding the labels of every managed-metadata term on an item. */
export const TAXONOMY_CATCH_ALL_FIELD = 'TaxCatchAll';

/**
 * REST exposes internal names that start with "_" with an "OData_" prefix
 * (e.g. _UIVersionString becomes OData__UIVersionString).
 */
export function toODataPropertyName(fieldInternalName: string): string {
  return fieldInternalName.charAt(0) === '_' ? `OData_${fieldInternalName}` : fieldInternalName;
}

/** Adds a value to the list only when it is not already present. */
function addUnique(targetList: string[], value: string): void {
  if (targetList.indexOf(value) === -1) targetList.push(value);
}

/** Adds the select/expand entries that a single field requires. */
function appendFieldQueryParts(libraryField: ILibraryField, queryParts: IItemQueryParts): void {
  const propertyName = toODataPropertyName(libraryField.internalName);

  switch (libraryField.kind) {
    case 'person':
    case 'multiPerson':
      addUnique(queryParts.selectFields, `${propertyName}/Title`);
      addUnique(queryParts.selectFields, `${propertyName}/EMail`);
      addUnique(queryParts.expandFields, propertyName);
      break;
    case 'lookup':
    case 'multiLookup':
      addUnique(queryParts.selectFields, `${propertyName}/${libraryField.lookupFieldName || 'Title'}`);
      addUnique(queryParts.expandFields, propertyName);
      break;
    case 'taxonomy':
    case 'multiTaxonomy':
      addUnique(queryParts.selectFields, propertyName);
      addUnique(queryParts.selectFields, `${TAXONOMY_CATCH_ALL_FIELD}/ID`);
      addUnique(queryParts.selectFields, `${TAXONOMY_CATCH_ALL_FIELD}/Term`);
      addUnique(queryParts.expandFields, TAXONOMY_CATCH_ALL_FIELD);
      break;
    default:
      addUnique(queryParts.selectFields, propertyName);
  }
}

/** Builds a minimal $select/$expand for the fields the web part instance actually uses. */
export function buildItemQueryParts(requiredFields: ILibraryField[]): IItemQueryParts {
  const queryParts: IItemQueryParts = { selectFields: ALWAYS_SELECTED_FIELDS.slice(), expandFields: [] };
  requiredFields.forEach(libraryField => appendFieldQueryParts(libraryField, queryParts));
  return queryParts;
}
