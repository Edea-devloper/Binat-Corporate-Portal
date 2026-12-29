import * as React from 'react';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { ILibraryField } from '../../models/ILibraryField';
import { IProcedureDocument } from '../../models/IProcedureDocument';
import { IProcedureDocumentsSettings } from '../../models/IProcedureDocumentsSettings';
import {
  IAudienceMatchContext,
  ILibraryFilterState,
  IResolvedCategoryOption,
  IResolvedDisplayColumn,
  IResolvedSidebarFilter
} from '../../models/ILibraryFilterState';
import { countDocumentsByFieldValue, filterProcedureDocuments, sortProcedureDocuments } from '../../utilities/documentFiltering';
import { resolveCategoryOptions, resolveDisplayColumns, resolveSidebarFilters } from '../../utilities/viewModelResolver';

/** Everything the UI renders, derived from settings, library data and filter state. */
export interface IProcedureLibraryViewModel {
  displayColumns: IResolvedDisplayColumn[];
  categoryOptions: IResolvedCategoryOption[];
  categoryOptionsByValue: Record<string, IResolvedCategoryOption>;
  /** Per-tile counts under every active filter except the category selection itself. */
  documentCountByCategory: Record<string, number>;
  /** Count for the "all" tile under the same filters (category selection ignored). */
  documentCountAcrossCategories: number;
  sidebarFilters: IResolvedSidebarFilter[];
  visibleDocuments: IProcedureDocument[];
}

/** Category tile counts that react to the sidebar filters, search and audience toggle. */
interface ICategoryTileCounts {
  documentCountByCategory: Record<string, number>;
  documentCountAcrossCategories: number;
}

/**
 * Faceted counts for the category tiles: documents are filtered by every active
 * filter except the selected category, so each tile shows how many results the
 * visitor would get by choosing it (selecting one tile does not zero the others).
 */
function calculateCategoryTileCounts(
  documents: IProcedureDocument[],
  filterState: ILibraryFilterState,
  categoryFieldName: string,
  audienceContext: IAudienceMatchContext
): ICategoryTileCounts {
  const filterStateWithoutCategory: ILibraryFilterState = { ...filterState, selectedCategoryValue: '' };
  const documentsMatchingOtherFilters = filterProcedureDocuments(documents, filterStateWithoutCategory, categoryFieldName, audienceContext);
  return {
    documentCountByCategory: categoryFieldName ? countDocumentsByFieldValue(documentsMatchingOtherFilters, categoryFieldName) : {},
    documentCountAcrossCategories: documentsMatchingOtherFilters.length
  };
}

/** Indexes category options by their metadata value for quick badge lookups. */
function indexCategoryOptionsByValue(categoryOptions: IResolvedCategoryOption[]): Record<string, IResolvedCategoryOption> {
  const categoryOptionsByValue: Record<string, IResolvedCategoryOption> = {};
  categoryOptions.forEach(categoryOption => { categoryOptionsByValue[categoryOption.value] = categoryOption; });
  return categoryOptionsByValue;
}

/**
 * Derives columns, category tiles, sidebar filters and the filtered/sorted document
 * list. Configuration-only parts are memoised separately from the filter-dependent list.
 */
export function useProcedureLibraryViewModel(
  settings: IProcedureDocumentsSettings,
  libraryFields: ILibraryField[],
  documents: IProcedureDocument[],
  filterState: ILibraryFilterState,
  audienceContext: IAudienceMatchContext,
  displayLabels: IDisplayLabels
): IProcedureLibraryViewModel {
  const configurationView = React.useMemo(() => {
    const categoryOptions = resolveCategoryOptions(settings, libraryFields, documents);
    return {
      displayColumns: resolveDisplayColumns(settings, libraryFields),
      categoryOptions,
      categoryOptionsByValue: indexCategoryOptionsByValue(categoryOptions),
      sidebarFilters: resolveSidebarFilters(settings, libraryFields, documents, displayLabels)
    };
  }, [settings, libraryFields, documents, displayLabels]);

  const categoryFieldName = configurationView.categoryOptions.length > 0 ? settings.categoryFieldInternalName : '';

  const categoryTileCounts = React.useMemo(
    () => calculateCategoryTileCounts(documents, filterState, categoryFieldName, audienceContext),
    [documents, filterState, categoryFieldName, audienceContext]
  );

  const visibleDocuments = React.useMemo(() => {
    const filteredDocuments = filterProcedureDocuments(documents, filterState, categoryFieldName, audienceContext);
    const categoryOrder = configurationView.categoryOptions.map(categoryOption => categoryOption.value);
    return sortProcedureDocuments(filteredDocuments, filterState.sortOption, categoryFieldName, categoryOrder);
  }, [documents, filterState, audienceContext, configurationView, categoryFieldName]);

  return { ...configurationView, ...categoryTileCounts, visibleDocuments };
}
