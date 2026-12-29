import {
  DEFAULT_CATEGORY_ICON_CLASS,
  AUTOMATIC_CATEGORY_THEMES,
  FALLBACK_DISPLAY_COLUMN_FIELDS,
  VERSION_FIELD_INTERNAL_NAME
} from '../constants/defaultSettings';
import { IDisplayLabels } from '../models/IDisplayLabels';
import { ILibraryField } from '../models/ILibraryField';
import { IProcedureDocument } from '../models/IProcedureDocument';
import { IDisplayColumnSetting, IProcedureDocumentsSettings } from '../models/IProcedureDocumentsSettings';
import { IResolvedCategoryOption, IResolvedDisplayColumn, IResolvedSidebarFilter } from '../models/ILibraryFilterState';
import { collectFilterValueOptions } from './documentFiltering';

/** Field names of the table columns: the editor's choice, or the mockup defaults. */
export function getDisplayColumnFieldNames(settings: IProcedureDocumentsSettings): string[] {
  if (settings.displayColumns.length > 0) return settings.displayColumns.map(displayColumn => displayColumn.fieldInternalName);
  return settings.categoryFieldInternalName
    ? [settings.categoryFieldInternalName].concat(FALLBACK_DISPLAY_COLUMN_FIELDS)
    : FALLBACK_DISPLAY_COLUMN_FIELDS.slice();
}

/**
 * A table-column item named "SubTitle" is displayed beneath the file name,
 * matching the procedure-library design, rather than as a separate table cell.
 * The field name check supports existing property-pane configurations where the
 * editor did not provide a custom label.
 */
function isSubtitleColumn(displayColumn: IDisplayColumnSetting): boolean {
  const normalizedLabel = (displayColumn.label || '').trim().toLowerCase();
  return normalizedLabel === 'subtitle' || displayColumn.fieldInternalName.trim().toLowerCase() === 'subtitle';
}

/** Returns the explicitly configured description field, or the SubTitle table field. */
export function getDescriptionFieldInternalName(settings: IProcedureDocumentsSettings): string {
  if (settings.descriptionFieldInternalName) return settings.descriptionFieldInternalName;
  const subtitleColumn = settings.displayColumns.filter(isSubtitleColumn)[0];
  return subtitleColumn?.fieldInternalName || '';
}

/** Finds a library field by internal name. */
function findLibraryField(libraryFields: ILibraryField[], fieldInternalName: string): ILibraryField | undefined {
  return libraryFields.filter(libraryField => libraryField.internalName === fieldInternalName)[0];
}

/**
 * Combines the configured columns with the library metadata. Columns whose field
 * no longer exists in the library (deleted or library switched) are skipped.
 */
export function resolveDisplayColumns(settings: IProcedureDocumentsSettings, libraryFields: ILibraryField[]): IResolvedDisplayColumn[] {
  const resolvedColumns: IResolvedDisplayColumn[] = [];
  getDisplayColumnFieldNames(settings).forEach(fieldInternalName => {
    const columnSetting = settings.displayColumns.filter(displayColumn => displayColumn.fieldInternalName === fieldInternalName)[0];
    if (columnSetting && isSubtitleColumn(columnSetting)) return;
    const libraryField = findLibraryField(libraryFields, fieldInternalName);
    if (!libraryField) return;
    resolvedColumns.push({
      fieldInternalName,
      headerLabel: columnSetting?.label || libraryField.title,
      fieldKind: libraryField.kind,
      isCategoryColumn: fieldInternalName === settings.categoryFieldInternalName,
      isVersionColumn: fieldInternalName === VERSION_FIELD_INTERNAL_NAME,
      hideOnSmallScreens: !!columnSetting?.hideOnSmallScreens
    });
  });
  return resolvedColumns;
}

/** Builds tiles from the editor's category configuration. */
function resolveConfiguredCategories(settings: IProcedureDocumentsSettings): IResolvedCategoryOption[] {
  return settings.categoryFilters.map((categoryFilter, categoryIndex) => ({
    value: categoryFilter.value,
    label: categoryFilter.label || categoryFilter.value,
    description: categoryFilter.description || '',
    iconClass: categoryFilter.iconClass || DEFAULT_CATEGORY_ICON_CLASS,
    colorTheme: categoryFilter.colorTheme || AUTOMATIC_CATEGORY_THEMES[categoryIndex % AUTOMATIC_CATEGORY_THEMES.length]
  }));
}

/** Builds tiles automatically from the distinct values found in the category column. */
function resolveAutomaticCategories(documents: IProcedureDocument[], libraryField: ILibraryField): IResolvedCategoryOption[] {
  return collectFilterValueOptions(documents, libraryField.internalName, libraryField.choices).map((valueOption, categoryIndex) => ({
    value: valueOption.value,
    label: valueOption.value,
    description: '',
    iconClass: DEFAULT_CATEGORY_ICON_CLASS,
    colorTheme: AUTOMATIC_CATEGORY_THEMES[categoryIndex % AUTOMATIC_CATEGORY_THEMES.length]
  }));
}

/**
 * Category tiles: the editor's configured values in their order, or — when none are
 * configured — one tile per distinct value of the category column. No fixed limit.
 */
export function resolveCategoryOptions(
  settings: IProcedureDocumentsSettings,
  libraryFields: ILibraryField[],
  documents: IProcedureDocument[]
): IResolvedCategoryOption[] {
  const categoryField = findLibraryField(libraryFields, settings.categoryFieldInternalName);
  if (!categoryField) return [];
  return settings.categoryFilters.length > 0 ? resolveConfiguredCategories(settings) : resolveAutomaticCategories(documents, categoryField);
}

/** Combines the configured sidebar filters with library metadata and the values found in the documents. */
export function resolveSidebarFilters(
  settings: IProcedureDocumentsSettings,
  libraryFields: ILibraryField[],
  documents: IProcedureDocument[],
  displayLabels: IDisplayLabels
): IResolvedSidebarFilter[] {
  const resolvedFilters: IResolvedSidebarFilter[] = [];
  settings.sidebarFilters.forEach(sidebarFilter => {
    const libraryField = findLibraryField(libraryFields, sidebarFilter.fieldInternalName);
    if (!libraryField) return;
    resolvedFilters.push({
      fieldInternalName: libraryField.internalName,
      label: sidebarFilter.label || libraryField.title,
      controlType: sidebarFilter.controlType || 'checkboxList',
      allValuesLabel: sidebarFilter.allValuesLabel || displayLabels.allValuesOptionLabel,
      valueOptions: collectFilterValueOptions(documents, libraryField.internalName, libraryField.choices)
    });
  });
  return resolvedFilters;
}
