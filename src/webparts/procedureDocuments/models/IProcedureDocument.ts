/** A field value converted into display-ready text plus a key for sorting. */
export interface IFieldDisplayValue {
  /** One entry per value; multi-value fields (tags, people) hold several. */
  displayTexts: string[];
  /** Value used for ordering (numbers and ISO dates sort naturally). */
  sortKey: string | number;
  /** For URL fields: the target address of the hyperlink. */
  linkUrl?: string;
}

/** A single document from the configured library, normalised for the UI. */
export interface IProcedureDocument {
  itemId: number;
  title: string;
  description: string;
  fileName: string;
  /** Lower-case extension without the dot, e.g. "pdf" or "docx". */
  fileExtension: string;
  serverRelativeUrl: string;
  /** The file's UniqueId GUID; used for reliable downloads via download.aspx. */
  fileUniqueId: string;
  /** ISO 8601 date of the last modification. */
  modifiedIsoDate: string;
  /** SharePoint version label, e.g. "3.2". */
  versionLabel: string;
  /** Display values keyed by field internal name. */
  fieldValues: Record<string, IFieldDisplayValue>;
  /** Lower-cased concatenation of all text used by free-text search. */
  searchableText: string;
}

/** One entry in the document details drawer's version history. */
export interface IDocumentVersionEntry {
  versionLabel: string;
  createdIsoDate: string;
  authorName: string;
  checkInComment: string;
  isCurrentVersion: boolean;
}

/** What the current user may do with a document and how it is shared. */
export interface IDocumentPermissionSummary {
  hasUniquePermissions: boolean;
  currentUserCanEdit: boolean;
}
