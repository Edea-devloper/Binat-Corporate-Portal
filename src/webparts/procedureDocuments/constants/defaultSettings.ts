import { CategoryColorTheme, DocumentSortOption } from '../models/IProcedureDocumentsSettings';

/** Default values applied when a property has never been set for an instance. */
export const DEFAULT_WEB_PART_SETTINGS = {
  title: 'ספריית נהלים',
  subtitle: 'כל נהלי החברה במקום אחד, בגרסה העדכנית. סננו לפי סוג, מחלקה או תפקיד.',
  titleIconClass: 'fa-regular fa-folder-open',
  titleFieldInternalName: 'Title',
  pageSize: 10,
  newBadgeDays: 14,
  cacheDurationMinutes: 5,
  maxVersionHistoryEntries: 5,
  defaultSortOption: 'modifiedDescending' as DocumentSortOption,
  universalAudienceValues: 'כלל העובדים'
};

/** Internal name of the built-in version column of document libraries. */
export const VERSION_FIELD_INTERNAL_NAME = '_UIVersionString';

/** Internal name of the file name column of document libraries. */
export const FILE_NAME_FIELD_INTERNAL_NAME = 'FileLeafRef';

/** Columns shown when the editor has not configured any (mirrors the mockup). */
export const FALLBACK_DISPLAY_COLUMN_FIELDS: string[] = [VERSION_FIELD_INTERNAL_NAME, 'Editor', 'Modified'];

/** Icon of a category tile when the editor has not picked one. */
export const DEFAULT_CATEGORY_ICON_CLASS = 'fa-solid fa-folder';

/** Colour themes cycled through when categories are generated automatically. */
export const AUTOMATIC_CATEGORY_THEMES: CategoryColorTheme[] = ['neutral', 'green', 'amber', 'rose', 'blue', 'purple', 'teal'];

/** Day ranges offered by the "modified date" filter. */
export const MODIFIED_DATE_RANGES_IN_DAYS = { last30Days: 30, last90Days: 90, lastYear: 365 };

/** External style sheets the portal design depends on. */
export const FONT_AWESOME_STYLESHEET_URL = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
export const ASSISTANT_FONT_STYLESHEET_URL = 'https://fonts.googleapis.com/css2?family=Assistant:wght@300;400;500;600;700;800&display=swap';
