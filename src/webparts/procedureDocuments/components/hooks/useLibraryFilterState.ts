import * as React from 'react';
import { DocumentSortOption } from '../../models/IProcedureDocumentsSettings';
import { ILibraryFilterState } from '../../models/ILibraryFilterState';

/** Every change a visitor can make to the filters, search, sort or page. */
type FilterAction =
  | { type: 'selectCategory'; categoryValue: string }
  | { type: 'toggleCategory'; categoryValue: string }
  | { type: 'toggleFieldValue'; fieldInternalName: string; value: string }
  | { type: 'setFieldValues'; fieldInternalName: string; values: string[] }
  | { type: 'setModifiedWithinDays'; days: number }
  | { type: 'setShowOnlyMyAudience'; isEnabled: boolean }
  | { type: 'setSearchText'; searchText: string }
  | { type: 'setSortOption'; sortOption: DocumentSortOption }
  | { type: 'goToPage'; pageNumber: number }
  | { type: 'clearAllFilters' };

/** Imperative helpers exposed to the components. */
export interface ILibraryFilterActions {
  selectCategory: (categoryValue: string) => void;
  toggleFieldValue: (fieldInternalName: string, value: string) => void;
  setFieldValues: (fieldInternalName: string, values: string[]) => void;
  setModifiedWithinDays: (days: number) => void;
  setShowOnlyMyAudience: (isEnabled: boolean) => void;
  setSearchText: (searchText: string) => void;
  setSortOption: (sortOption: DocumentSortOption) => void;
  goToPage: (pageNumber: number) => void;
  clearAllFilters: () => void;
}

/** Initial state: nothing filtered, first page, the instance's default sort. */
function createInitialFilterState(defaultSortOption: DocumentSortOption): ILibraryFilterState {
  return {
    selectedCategoryValue: '',
    selectedValuesByField: {},
    modifiedWithinDays: 0,
    showOnlyMyAudience: false,
    searchText: '',
    sortOption: defaultSortOption,
    currentPageNumber: 1
  };
}

/** Adds the value when missing, removes it when present. */
function toggleValueInList(values: string[], value: string): string[] {
  return values.indexOf(value) === -1 ? values.concat(value) : values.filter(existingValue => existingValue !== value);
}

/** Pure reducer; every filter change returns to the first page. */
function filterStateReducer(currentState: ILibraryFilterState, filterAction: FilterAction): ILibraryFilterState {
  const firstPageState = { ...currentState, currentPageNumber: 1 };
  switch (filterAction.type) {
    case 'selectCategory':
      return { ...firstPageState, selectedCategoryValue: filterAction.categoryValue };
    case 'toggleCategory': {
      const isAlreadySelected = currentState.selectedCategoryValue === filterAction.categoryValue;
      return { ...firstPageState, selectedCategoryValue: isAlreadySelected ? '' : filterAction.categoryValue };
    }
    case 'toggleFieldValue': {
      const currentValues = currentState.selectedValuesByField[filterAction.fieldInternalName] || [];
      const selectedValuesByField = { ...currentState.selectedValuesByField, [filterAction.fieldInternalName]: toggleValueInList(currentValues, filterAction.value) };
      return { ...firstPageState, selectedValuesByField };
    }
    case 'setFieldValues':
      return { ...firstPageState, selectedValuesByField: { ...currentState.selectedValuesByField, [filterAction.fieldInternalName]: filterAction.values } };
    case 'setModifiedWithinDays':
      return { ...firstPageState, modifiedWithinDays: filterAction.days };
    case 'setShowOnlyMyAudience':
      return { ...firstPageState, showOnlyMyAudience: filterAction.isEnabled };
    case 'setSearchText':
      return { ...firstPageState, searchText: filterAction.searchText };
    case 'setSortOption':
      return { ...currentState, sortOption: filterAction.sortOption };
    case 'goToPage':
      return { ...currentState, currentPageNumber: filterAction.pageNumber };
    case 'clearAllFilters':
      return createInitialFilterState(currentState.sortOption);
    default:
      return currentState;
  }
}

/**
 * Selected values of a sidebar filter. The category column has a single shared
 * selection (the tile), so a sidebar group for that column reflects the tile.
 */
export function getSelectedValuesForField(filterState: ILibraryFilterState, fieldInternalName: string, categoryFieldInternalName: string): string[] {
  if (categoryFieldInternalName && fieldInternalName === categoryFieldInternalName) {
    return filterState.selectedCategoryValue ? [filterState.selectedCategoryValue] : [];
  }
  return filterState.selectedValuesByField[fieldInternalName] || [];
}

/**
 * Holds the visitor's filter state for one web part instance. When the category
 * column is also configured as a sidebar filter, both controls drive the same
 * single selection, so tiles, checkboxes and active chips never disagree.
 */
export function useLibraryFilterState(defaultSortOption: DocumentSortOption, categoryFieldInternalName: string): [ILibraryFilterState, ILibraryFilterActions] {
  const [filterState, dispatchFilterAction] = React.useReducer(filterStateReducer, defaultSortOption, createInitialFilterState);

  // Follow the editor when the default sort is changed in the property pane.
  React.useEffect(() => {
    dispatchFilterAction({ type: 'setSortOption', sortOption: defaultSortOption });
  }, [defaultSortOption]);

  const filterActions = React.useMemo<ILibraryFilterActions>(() => {
    const isCategoryField = (fieldInternalName: string): boolean => !!categoryFieldInternalName && fieldInternalName === categoryFieldInternalName;
    return {
      selectCategory: categoryValue => dispatchFilterAction({ type: 'selectCategory', categoryValue }),
      toggleFieldValue: (fieldInternalName, value) => dispatchFilterAction(isCategoryField(fieldInternalName)
        ? { type: 'toggleCategory', categoryValue: value }
        : { type: 'toggleFieldValue', fieldInternalName, value }),
      setFieldValues: (fieldInternalName, values) => dispatchFilterAction(isCategoryField(fieldInternalName)
        ? { type: 'selectCategory', categoryValue: values[0] || '' }
        : { type: 'setFieldValues', fieldInternalName, values }),
      setModifiedWithinDays: days => dispatchFilterAction({ type: 'setModifiedWithinDays', days }),
      setShowOnlyMyAudience: isEnabled => dispatchFilterAction({ type: 'setShowOnlyMyAudience', isEnabled }),
      setSearchText: searchText => dispatchFilterAction({ type: 'setSearchText', searchText }),
      setSortOption: sortOption => dispatchFilterAction({ type: 'setSortOption', sortOption }),
      goToPage: pageNumber => dispatchFilterAction({ type: 'goToPage', pageNumber }),
      clearAllFilters: () => dispatchFilterAction({ type: 'clearAllFilters' })
    };
  }, [categoryFieldInternalName]);

  return [filterState, filterActions];
}
