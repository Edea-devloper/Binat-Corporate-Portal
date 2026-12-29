/**
 * Normalised category of a SharePoint field. Drives how the field is queried
 * (select/expand), how its raw value is converted to text and how it is rendered.
 */
export type LibraryFieldKind =
  | 'text'
  | 'note'
  | 'choice'
  | 'multiChoice'
  | 'number'
  | 'dateTime'
  | 'boolean'
  | 'person'
  | 'multiPerson'
  | 'lookup'
  | 'multiLookup'
  | 'taxonomy'
  | 'multiTaxonomy'
  | 'url'
  | 'file';

/** A document library column that the web part can display or filter by. */
export interface ILibraryField {
  /** SharePoint internal name, e.g. "Department" or "_UIVersionString". */
  internalName: string;
  /** Display name as configured in the library (already localised by SharePoint). */
  title: string;
  /** Raw SharePoint type name, e.g. "Choice", "UserMulti". */
  typeAsString: string;
  kind: LibraryFieldKind;
  /** For lookup fields: the column on the target list that holds the display value. */
  lookupFieldName?: string;
  /** For choice fields: the configured choice values in their defined order. */
  choices?: string[];
}

/** Field kinds whose values are arrays and should render as tag lists. */
export const MULTI_VALUE_FIELD_KINDS: LibraryFieldKind[] = ['multiChoice', 'multiPerson', 'multiLookup', 'multiTaxonomy'];

/** Field kinds that represent people and render with an initials avatar. */
export const PERSON_FIELD_KINDS: LibraryFieldKind[] = ['person', 'multiPerson'];
