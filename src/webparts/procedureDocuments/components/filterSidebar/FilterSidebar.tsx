import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { ILibraryFilterState, IResolvedSidebarFilter } from '../../models/ILibraryFilterState';
import { getSelectedValuesForField, ILibraryFilterActions } from '../hooks/useLibraryFilterState';
import { FieldFilterGroup, ModifiedDateFilterGroup, MyAudienceToggle } from './FilterGroups';

export interface IFilterSidebarProps {
  instanceId: string;
  sidebarFilters: IResolvedSidebarFilter[];
  /** Category column; a sidebar group for it shares the tile selection. */
  categoryFieldInternalName: string;
  filterState: ILibraryFilterState;
  filterActions: ILibraryFilterActions;
  showMyAudienceToggle: boolean;
  showModifiedDateFilter: boolean;
  displayLabels: IDisplayLabels;
}

/** Left-hand (inline-start) filter panel: audience toggle, configured filters and date range. */
export const FilterSidebar: React.FC<IFilterSidebarProps> = (sidebarProps) => {
  const { filterState, filterActions, displayLabels } = sidebarProps;
  return (
    <aside className={styles.filterSidebar} aria-label={displayLabels.filterPanelTitle}>
      <div className={styles.filterSidebarHeader}>
        <h3 className={styles.filterSidebarTitle}><i className="fa-solid fa-sliders" aria-hidden="true" /> {displayLabels.filterPanelTitle}</h3>
        <button type="button" className={styles.clearFiltersButton} onClick={filterActions.clearAllFilters}>{displayLabels.clearFiltersLabel}</button>
      </div>

      {sidebarProps.showMyAudienceToggle && (
        <MyAudienceToggle isChecked={filterState.showOnlyMyAudience} displayLabels={displayLabels} onChange={filterActions.setShowOnlyMyAudience} />
      )}

      {sidebarProps.sidebarFilters.map(sidebarFilter => (
        <FieldFilterGroup
          key={sidebarFilter.fieldInternalName}
          instanceId={sidebarProps.instanceId}
          sidebarFilter={sidebarFilter}
          selectedValues={getSelectedValuesForField(filterState, sidebarFilter.fieldInternalName, sidebarProps.categoryFieldInternalName)}
          onToggleValue={filterActions.toggleFieldValue}
          onReplaceValues={filterActions.setFieldValues}
        />
      ))}

      {sidebarProps.showModifiedDateFilter && (
        <ModifiedDateFilterGroup
          instanceId={sidebarProps.instanceId}
          modifiedWithinDays={filterState.modifiedWithinDays}
          displayLabels={displayLabels}
          onChange={filterActions.setModifiedWithinDays}
        />
      )}
    </aside>
  );
};
