import { ILibraryField } from '../models/ILibraryField';
import { IFieldDisplayValue } from '../models/IProcedureDocument';
import { formatDateAsDayMonthYear } from '../utilities/dateUtilities';
import { toODataPropertyName } from './ItemQueryBuilder';

/** Raw list item as returned by the REST API (shape depends on the selected fields). */
export type RawListItem = Record<string, unknown>;

/** Managed-metadata labels of one item, keyed by their WssId. */
export type TaxonomyLabelsByWssId = Record<string, string>;

const EMPTY_DISPLAY_VALUE: IFieldDisplayValue = { displayTexts: [], sortKey: '' };

/** Multi-value REST payloads are a plain array (minimal metadata) or wrapped in "results" (verbose). */
export function readMultiValueArray(rawValue: unknown): unknown[] {
  if (Array.isArray(rawValue)) return rawValue;
  const wrappedResults = (rawValue as { results?: unknown[] } | undefined)?.results;
  return Array.isArray(wrappedResults) ? wrappedResults : [];
}

/** Wraps single values in an array so single and multi-value fields share one code path. */
function normalizeToValueList(rawValue: unknown): unknown[] {
  if (rawValue === null || rawValue === undefined) return [];
  const isMultiValuePayload = Array.isArray(rawValue) || Array.isArray((rawValue as { results?: unknown }).results);
  return isMultiValuePayload ? readMultiValueArray(rawValue) : [rawValue];
}

/** Reads a field value from a raw item, handling the "OData_" prefix of internal names. */
export function readRawFieldValue(rawItem: RawListItem, fieldInternalName: string): unknown {
  const directValue = rawItem[fieldInternalName];
  return directValue !== undefined ? directValue : rawItem[toODataPropertyName(fieldInternalName)];
}

/** Removes HTML markup from rich-text (Note) fields and collapses whitespace. */
export function stripHtmlMarkup(htmlText: string): string {
  return htmlText.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Builds a display value from a list of texts, sorted by the first entry. */
function createTextDisplayValue(displayTexts: string[]): IFieldDisplayValue {
  const nonEmptyTexts = displayTexts.filter(text => !!text);
  return { displayTexts: nonEmptyTexts, sortKey: (nonEmptyTexts[0] || '').toLowerCase() };
}

/** Converts a plain text, number, choice or file name value. */
function formatScalarValue(rawValue: unknown): IFieldDisplayValue {
  if (rawValue === null || rawValue === undefined || rawValue === '') return EMPTY_DISPLAY_VALUE;
  return createTextDisplayValue([stripHtmlMarkup(String(rawValue))]);
}

/** Converts a numeric value while keeping a numeric sort key. */
function formatNumberValue(rawValue: unknown): IFieldDisplayValue {
  if (rawValue === null || rawValue === undefined || rawValue === '') return EMPTY_DISPLAY_VALUE;
  const numericValue = Number(rawValue);
  return { displayTexts: [numericValue.toLocaleString()], sortKey: numericValue };
}

/** Converts an ISO date-time value to "dd.MM.yyyy" while sorting by the ISO string. */
function formatDateTimeValue(rawValue: unknown): IFieldDisplayValue {
  if (!rawValue) return EMPTY_DISPLAY_VALUE;
  const isoDate = String(rawValue);
  return { displayTexts: [formatDateAsDayMonthYear(isoDate)], sortKey: isoDate };
}

/** Converts a Yes/No value using the browser language for the words. */
function formatBooleanValue(rawValue: unknown, yesText: string, noText: string): IFieldDisplayValue {
  if (rawValue === null || rawValue === undefined) return EMPTY_DISPLAY_VALUE;
  return createTextDisplayValue([rawValue === true || rawValue === 'true' || rawValue === 1 ? yesText : noText]);
}

/** Converts single or multi person values (expanded with Title). */
function formatPersonValue(rawValue: unknown): IFieldDisplayValue {
  const people = normalizeToValueList(rawValue);
  return createTextDisplayValue(people.map(person => String((person as { Title?: string } | null)?.Title || '')));
}

/** Converts single or multi lookup values (expanded with the target display column). */
function formatLookupValue(rawValue: unknown, lookupFieldName: string): IFieldDisplayValue {
  const lookups = normalizeToValueList(rawValue);
  return createTextDisplayValue(lookups.map(lookup => String((lookup as Record<string, unknown> | null)?.[lookupFieldName] ?? '')));
}

/** Converts choice and multi-choice values. */
function formatChoiceValue(rawValue: unknown): IFieldDisplayValue {
  if (rawValue === null || rawValue === undefined || rawValue === '') return EMPTY_DISPLAY_VALUE;
  return createTextDisplayValue(normalizeToValueList(rawValue).map(choice => String(choice)));
}

/** Converts managed-metadata values; labels come from TaxCatchAll because REST returns WssIds. */
function formatTaxonomyValue(rawValue: unknown, taxonomyLabels: TaxonomyLabelsByWssId): IFieldDisplayValue {
  const terms = normalizeToValueList(rawValue);
  return createTextDisplayValue(terms.map(term => {
    const termValue = term as { WssId?: number; Label?: string } | null;
    if (!termValue) return '';
    return taxonomyLabels[String(termValue.WssId)] || termValue.Label || '';
  }));
}

/** Converts a hyperlink value, showing its description when one is set. */
function formatUrlValue(rawValue: unknown): IFieldDisplayValue {
  const hyperlink = rawValue as { Url?: string; Description?: string } | null;
  if (!hyperlink?.Url) return EMPTY_DISPLAY_VALUE;
  return { ...createTextDisplayValue([hyperlink.Description || hyperlink.Url]), linkUrl: hyperlink.Url };
}

/** Converts any supported raw REST value into display text according to the field kind. */
export function formatFieldValue(rawItem: RawListItem, libraryField: ILibraryField, taxonomyLabels: TaxonomyLabelsByWssId): IFieldDisplayValue {
  const rawValue = readRawFieldValue(rawItem, libraryField.internalName);

  switch (libraryField.kind) {
    case 'number': return formatNumberValue(rawValue);
    case 'dateTime': return formatDateTimeValue(rawValue);
    case 'boolean': return formatBooleanValue(rawValue, '✓', '✗');
    case 'person':
    case 'multiPerson': return formatPersonValue(rawValue);
    case 'lookup':
    case 'multiLookup': return formatLookupValue(rawValue, libraryField.lookupFieldName || 'Title');
    case 'choice':
    case 'multiChoice': return formatChoiceValue(rawValue);
    case 'taxonomy':
    case 'multiTaxonomy': return formatTaxonomyValue(rawValue, taxonomyLabels);
    case 'url': return formatUrlValue(rawValue);
    default: return formatScalarValue(rawValue);
  }
}
