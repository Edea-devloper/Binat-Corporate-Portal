import { CategoryColorTheme, DocumentSortOption, SidebarFilterControlType } from './IProcedureDocumentsSettings';
import { LibraryFieldKind } from './ILibraryField';

/** The visitor's current filter, search, sort and paging choices. */
export interface ILibraryFilterState {
  /** Selected category tile value; an empty string means "all". */
  selectedCategoryValue: string;
  /** Selected values of each sidebar filter, keyed by field internal name. */
  selectedValuesByField: Record<string, string[]>;
  /** 0 means "any date". */
  modifiedWithinDays: number;
  showOnlyMyAudience: boolean;
  searchText: string;
  sortOption: DocumentSortOption;
  currentPageNumber: number;
}

/** A category tile after configuration and library data have been combined. */
export interface IResolvedCategoryOption {
  value: string;
  label: string;
  description: string;
  iconClass?: string;
  colorTheme: CategoryColorTheme;
}

/** A table column after configuration and library metadata have been combined. */
export interface IResolvedDisplayColumn {
  fieldInternalName: string;
  headerLabel: string;
  fieldKind: LibraryFieldKind;
  isCategoryColumn: boolean;
  isVersionColumn: boolean;
  hideOnSmallScreens: boolean;
}

/** A selectable value of a sidebar filter with the number of matching documents. */
export interface IFilterValueOption {
  value: string;
  documentCount: number;
}

/** A sidebar filter group after configuration and library data have been combined. */
export interface IResolvedSidebarFilter {
  fieldInternalName: string;
  label: string;
  controlType: SidebarFilterControlType;
  allValuesLabel: string;
  valueOptions: IFilterValueOption[];
}

/** Context needed to decide whether a document targets the current user. */
export interface IAudienceMatchContext {
  audienceFieldInternalName: string;
  /** Lower-cased universal values plus the user's group titles. */
  matchingAudienceValues: string[];
}
