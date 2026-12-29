import { IDisplayLabels } from './IDisplayLabels';

/** Colour palettes available for category tiles and badges (see the SCSS theme map). */
export type CategoryColorTheme = 'brand' | 'neutral' | 'green' | 'amber' | 'rose' | 'blue' | 'purple' | 'teal';

/** How a sidebar filter presents its values. */
export type SidebarFilterControlType = 'checkboxList' | 'dropdown';

/** Ordering options offered in the results toolbar. */
export type DocumentSortOption = 'modifiedDescending' | 'titleAscending' | 'categoryAscending';

/** Text direction of the web part UI. */
export type TextDirectionSetting = 'rtl' | 'ltr';

/**
 * Items edited through PropertyFieldCollectionData carry these bookkeeping
 * properties; sortIdx reflects the order chosen by the editor.
 */
export interface ICollectionDataItem {
  uniqueId?: string;
  sortIdx?: number;
}

/** One category tile, as configured by the page editor. */
export interface ICategoryFilterSetting extends ICollectionDataItem {
  /** The metadata value stored in the library (must match exactly). */
  value: string;
  /** Text shown on the tile; falls back to the value. */
  label?: string;
  description?: string;
  /** Font Awesome classes shown in the category tile, e.g. "fa-solid fa-shield-halved". */
  iconClass?: string;
  colorTheme?: CategoryColorTheme;
}

/** One table column, as configured by the page editor. */
export interface IDisplayColumnSetting extends ICollectionDataItem {
  fieldInternalName: string;
  /** Header text; falls back to the library column's display name. */
  label?: string;
  /** Hide the column when the web part is narrow (like the mockup's owner column). */
  hideOnSmallScreens?: boolean;
}

/** One sidebar filter group, as configured by the page editor. */
export interface ISidebarFilterSetting extends ICollectionDataItem {
  fieldInternalName: string;
  label?: string;
  controlType?: SidebarFilterControlType;
  /** Text of the "all values" option in dropdown filters, e.g. "כל התפקידים". */
  allValuesLabel?: string;
}

/**
 * Properties persisted per web part instance. Every label of IDisplayLabels can
 * also be stored here (flat) to override the default text.
 */
export interface IProcedureDocumentsWebPartProps extends Partial<IDisplayLabels> {
  // Title bar
  showTitleBar: boolean;
  title: string;
  subtitle: string;
  titleIconClass: string;
  textDirection: TextDirectionSetting;

  // Data source
  libraryId: string;
  titleFieldInternalName: string;
  descriptionFieldInternalName: string;
  cacheDurationMinutes: number;

  // Category tiles
  showCategoryBar: boolean;
  categoryFieldInternalName: string;
  showAllCategoriesTile: boolean;
  categoryFilters: ICategoryFilterSetting[];

  // Table
  displayColumns: IDisplayColumnSetting[];
  pageSize: number;
  defaultSortOption: DocumentSortOption;
  newBadgeDays: number;

  // Sidebar filters
  showFilterPanel: boolean;
  sidebarFilters: ISidebarFilterSetting[];
  showModifiedDateFilter: boolean;
  audienceFieldInternalName: string;
  /** Comma separated audience values that apply to every employee, e.g. "כלל העובדים". */
  universalAudienceValues: string;

  // Drawer
  maxVersionHistoryEntries: number;
}

/** Fully resolved, defaulted settings handed to the React component tree. */
export interface IProcedureDocumentsSettings {
  showTitleBar: boolean;
  title: string;
  subtitle: string;
  titleIconClass: string;
  isRightToLeft: boolean;
  libraryId: string;
  titleFieldInternalName: string;
  descriptionFieldInternalName: string;
  cacheDurationMinutes: number;
  showCategoryBar: boolean;
  categoryFieldInternalName: string;
  showAllCategoriesTile: boolean;
  categoryFilters: ICategoryFilterSetting[];
  displayColumns: IDisplayColumnSetting[];
  pageSize: number;
  defaultSortOption: DocumentSortOption;
  newBadgeDays: number;
  showFilterPanel: boolean;
  sidebarFilters: ISidebarFilterSetting[];
  showModifiedDateFilter: boolean;
  audienceFieldInternalName: string;
  universalAudienceValues: string[];
  maxVersionHistoryEntries: number;
}
