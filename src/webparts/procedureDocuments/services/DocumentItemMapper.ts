import { ILibraryField } from '../models/ILibraryField';
import { IFieldDisplayValue, IProcedureDocument } from '../models/IProcedureDocument';
import { FILE_NAME_FIELD_INTERNAL_NAME } from '../constants/defaultSettings';
import {
  formatFieldValue,
  RawListItem,
  readMultiValueArray,
  readRawFieldValue,
  stripHtmlMarkup,
  TaxonomyLabelsByWssId
} from './FieldValueFormatter';
import { TAXONOMY_CATCH_ALL_FIELD } from './ItemQueryBuilder';

/** Which library columns provide the document title and description. */
export interface IDocumentMappingOptions {
  requiredFields: ILibraryField[];
  titleFieldInternalName: string;
  descriptionFieldInternalName: string;
}

/** SharePoint marks folders with FSObjType = 1; only files are shown. */
export function isFileItem(rawItem: RawListItem): boolean {
  return Number(rawItem.FSObjType) !== 1;
}

/** Builds a WssId → term label map from the item's TaxCatchAll collection. */
function buildTaxonomyLabelMap(rawItem: RawListItem): TaxonomyLabelsByWssId {
  const taxonomyLabels: TaxonomyLabelsByWssId = {};
  readMultiValueArray(rawItem[TAXONOMY_CATCH_ALL_FIELD]).forEach(catchAllEntry => {
    const termEntry = catchAllEntry as { ID?: number; Term?: string };
    if (termEntry.ID !== undefined && termEntry.Term) taxonomyLabels[String(termEntry.ID)] = termEntry.Term;
  });
  return taxonomyLabels;
}

/** Returns the file name without its extension, used when the title column is empty. */
function removeFileExtension(fileName: string): string {
  const extensionStart = fileName.lastIndexOf('.');
  return extensionStart > 0 ? fileName.substring(0, extensionStart) : fileName;
}

/** Extracts the lower-case file extension from the file name. */
function readFileExtension(rawItem: RawListItem, fileName: string): string {
  const extensionFromColumn = String(rawItem.File_x0020_Type || '');
  if (extensionFromColumn) return extensionFromColumn.toLowerCase();
  const extensionStart = fileName.lastIndexOf('.');
  return extensionStart > 0 ? fileName.substring(extensionStart + 1).toLowerCase() : '';
}

/** Reads the text of a configured column as plain text (empty when not configured). */
function readConfiguredText(fieldValues: Record<string, IFieldDisplayValue>, rawItem: RawListItem, fieldInternalName: string): string {
  if (!fieldInternalName) return '';
  const formattedValue = fieldValues[fieldInternalName];
  if (formattedValue) return formattedValue.displayTexts.join(', ');
  const rawValue = readRawFieldValue(rawItem, fieldInternalName);
  return rawValue ? stripHtmlMarkup(String(rawValue)) : '';
}

/** Converts every required field of the item into display values. */
function formatRequiredFields(rawItem: RawListItem, requiredFields: ILibraryField[]): Record<string, IFieldDisplayValue> {
  const taxonomyLabels = buildTaxonomyLabelMap(rawItem);
  const fieldValues: Record<string, IFieldDisplayValue> = {};
  requiredFields.forEach(libraryField => {
    fieldValues[libraryField.internalName] = formatFieldValue(rawItem, libraryField, taxonomyLabels);
  });
  return fieldValues;
}

/** Joins every displayable text of a document into one lower-case search string. */
function buildSearchableText(title: string, description: string, fileName: string, fieldValues: Record<string, IFieldDisplayValue>): string {
  const fieldTexts = Object.keys(fieldValues).map(fieldName => fieldValues[fieldName].displayTexts.join(' '));
  return [title, description, fileName].concat(fieldTexts).join(' ').toLowerCase();
}

/** Converts a raw document library item into the normalised document model. */
export function mapListItemToProcedureDocument(rawItem: RawListItem, mappingOptions: IDocumentMappingOptions): IProcedureDocument {
  const fileName = String(rawItem[FILE_NAME_FIELD_INTERNAL_NAME] || '');
  const fieldValues = formatRequiredFields(rawItem, mappingOptions.requiredFields);
  const title = readConfiguredText(fieldValues, rawItem, mappingOptions.titleFieldInternalName) || removeFileExtension(fileName);
  const description = readConfiguredText(fieldValues, rawItem, mappingOptions.descriptionFieldInternalName);

  return {
    itemId: Number(rawItem.ID),
    title,
    description,
    fileName,
    fileExtension: readFileExtension(rawItem, fileName),
    serverRelativeUrl: String(rawItem.FileRef || ''),
    fileUniqueId: String(rawItem.UniqueId || ''),
    modifiedIsoDate: String(rawItem.Modified || ''),
    versionLabel: String(rawItem.OData__UIVersionString || ''),
    fieldValues,
    searchableText: buildSearchableText(title, description, fileName, fieldValues)
  };
}
