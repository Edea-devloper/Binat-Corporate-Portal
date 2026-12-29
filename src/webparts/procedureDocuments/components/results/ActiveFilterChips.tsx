import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { ILibraryFilterState, IResolvedCategoryOption, IResolvedSidebarFilter } from '../../models/ILibraryFilterState';
import { getSelectedValuesForField, ILibraryFilterActions } from '../hooks/useLibraryFilterState';
import { getModifiedDateRangeOptions } from '../filterSidebar/FilterGroups';

/** A removable chip describing one active filter. */
interface IActiveFilterChip {
  chipKey: string;
  chipLabel: string;
  removeFilter: () => void;
}

export interface IActiveFilterChipsProps {
  filterState: ILibraryFilterState;
  filterActions: ILibraryFilterActions;
  categoryOptions: IResolvedCategoryOption[];
  sidebarFilters: IResolvedSidebarFilter[];
  /** Category column; its selection is shown once, as the category chip. */
  categoryFieldInternalName: string;
  displayLabels: IDisplayLabels;
}

/** Chip for the selected category tile, if any. */
function buildCategoryChip(chipProps: IActiveFilterChipsProps): IActiveFilterChip[] {
  const { selectedCategoryValue } = chipProps.filterState;
  if (!selectedCategoryValue) return [];
  const categoryOption = chipProps.categoryOptions.filter(option => option.value === selectedCategoryValue)[0];
  return [{
    chipKey: 'category',
    chipLabel: `${chipProps.displayLabels.sortByCategoryLabel}: ${categoryOption?.label || selectedCategoryValue}`,
    removeFilter: () => chipProps.filterActions.selectCategory('')
  }];
}

/**
 * Chips for every selected sidebar value; dropdown filters are prefixed with their label.
 * A sidebar group on the category column is skipped: the category chip already shows it.
 */
function buildSidebarFilterChips(chipProps: IActiveFilterChipsProps): IActiveFilterChip[] {
  const sidebarChips: IActiveFilterChip[] = [];
  chipProps.sidebarFilters.forEach(sidebarFilter => {
    if (sidebarFilter.fieldInternalName === chipProps.categoryFieldInternalName) return;
    const selectedValues = getSelectedValuesForField(chipProps.filterState, sidebarFilter.fieldInternalName, chipProps.categoryFieldInternalName);
    selectedValues.forEach(selectedValue => sidebarChips.push({
      chipKey: `${sidebarFilter.fieldInternalName}:${selectedValue}`,
      chipLabel: sidebarFilter.controlType === 'dropdown' ? `${sidebarFilter.label}: ${selectedValue}` : selectedValue,
      removeFilter: () => chipProps.filterActions.toggleFieldValue(sidebarFilter.fieldInternalName, selectedValue)
    }));
  });
  return sidebarChips;
}

/** Chips for the date range and the "relevant to me" toggle. */
function buildDateAndAudienceChips(chipProps: IActiveFilterChipsProps): IActiveFilterChip[] {
  const { filterState, filterActions, displayLabels } = chipProps;
  const extraChips: IActiveFilterChip[] = [];
  if (filterState.modifiedWithinDays) {
    const dateRangeOption = getModifiedDateRangeOptions(displayLabels).filter(option => option.days === filterState.modifiedWithinDays)[0];
    extraChips.push({ chipKey: 'modified', chipLabel: dateRangeOption?.label || '', removeFilter: () => filterActions.setModifiedWithinDays(0) });
  }
  if (filterState.showOnlyMyAudience) {
    extraChips.push({ chipKey: 'audience', chipLabel: displayLabels.myAudienceFilterLabel, removeFilter: () => filterActions.setShowOnlyMyAudience(false) });
  }
  return extraChips;
}

/** Row of removable chips summarising the active filters (hidden when nothing is filtered). */
export const ActiveFilterChips: React.FC<IActiveFilterChipsProps> = (chipProps) => {
  const activeChips = buildCategoryChip(chipProps).concat(buildSidebarFilterChips(chipProps), buildDateAndAudienceChips(chipProps));
  if (activeChips.length === 0) return null;

  return (
    <div className={styles.activeChips}>
      {activeChips.map(activeChip => (
        <span key={activeChip.chipKey} className={styles.activeChip}>
          {activeChip.chipLabel}
          <button type="button" aria-label={`${chipProps.displayLabels.removeFilterLabel}: ${activeChip.chipLabel}`} onClick={activeChip.removeFilter}>
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </span>
      ))}
    </div>
  );
};
