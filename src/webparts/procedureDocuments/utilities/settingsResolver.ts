import { DEFAULT_DISPLAY_LABELS } from '../constants/defaultDisplayLabels';
import { DEFAULT_WEB_PART_SETTINGS } from '../constants/defaultSettings';
import { DisplayLabelKey, IDisplayLabels } from '../models/IDisplayLabels';
import {
  ICollectionDataItem,
  IProcedureDocumentsSettings,
  IProcedureDocumentsWebPartProps
} from '../models/IProcedureDocumentsSettings';

/** Returns the collection items in the order the editor arranged them in the property pane. */
export function orderBySortIndex<T extends ICollectionDataItem>(collectionItems: T[] | undefined): T[] {
  return (collectionItems || [])
    .map((collectionItem, originalIndex) => ({ collectionItem, originalIndex }))
    .sort((first, second) =>
      (first.collectionItem.sortIdx ?? first.originalIndex) - (second.collectionItem.sortIdx ?? second.originalIndex))
    .map(entry => entry.collectionItem);
}

/** Returns the value when it is a non-empty string, otherwise the fallback. */
function textOrDefault(value: string | undefined, fallbackValue: string): string {
  return value !== undefined && value !== null && String(value).trim() !== '' ? value : fallbackValue;
}

/** Returns the value when it is a finite number, otherwise the fallback. */
function numberOrDefault(value: number | undefined, fallbackValue: number): number {
  return typeof value === 'number' && isFinite(value) ? value : fallbackValue;
}

/** Splits a comma separated text into trimmed, non-empty entries. */
function splitCommaSeparatedValues(commaSeparatedText: string): string[] {
  return commaSeparatedText.split(',').map(value => value.trim()).filter(Boolean);
}

/** Merges the instance's label overrides over the Hebrew defaults. */
export function resolveDisplayLabels(webPartProperties: IProcedureDocumentsWebPartProps): IDisplayLabels {
  const resolvedLabels: IDisplayLabels = { ...DEFAULT_DISPLAY_LABELS };
  (Object.keys(DEFAULT_DISPLAY_LABELS) as DisplayLabelKey[]).forEach(labelKey => {
    resolvedLabels[labelKey] = textOrDefault(webPartProperties[labelKey], DEFAULT_DISPLAY_LABELS[labelKey]);
  });
  return resolvedLabels;
}

/** Converts the persisted web part properties into fully defaulted settings for the UI. */
export function resolveWebPartSettings(webPartProperties: IProcedureDocumentsWebPartProps): IProcedureDocumentsSettings {
  return {
    showTitleBar: webPartProperties.showTitleBar !== false,
    title: textOrDefault(webPartProperties.title, DEFAULT_WEB_PART_SETTINGS.title),
    subtitle: webPartProperties.subtitle ?? DEFAULT_WEB_PART_SETTINGS.subtitle,
    titleIconClass: textOrDefault(webPartProperties.titleIconClass, DEFAULT_WEB_PART_SETTINGS.titleIconClass),
    isRightToLeft: webPartProperties.textDirection !== 'ltr',
    libraryId: webPartProperties.libraryId || '',
    titleFieldInternalName: textOrDefault(webPartProperties.titleFieldInternalName, DEFAULT_WEB_PART_SETTINGS.titleFieldInternalName),
    descriptionFieldInternalName: webPartProperties.descriptionFieldInternalName || '',
    cacheDurationMinutes: Math.max(0, numberOrDefault(webPartProperties.cacheDurationMinutes, DEFAULT_WEB_PART_SETTINGS.cacheDurationMinutes)),
    showCategoryBar: webPartProperties.showCategoryBar !== false,
    categoryFieldInternalName: webPartProperties.categoryFieldInternalName || '',
    showAllCategoriesTile: webPartProperties.showAllCategoriesTile !== false,
    categoryFilters: orderBySortIndex(webPartProperties.categoryFilters).filter(categoryFilter => !!categoryFilter.value),
    displayColumns: orderBySortIndex(webPartProperties.displayColumns).filter(displayColumn => !!displayColumn.fieldInternalName),
    pageSize: Math.max(1, numberOrDefault(webPartProperties.pageSize, DEFAULT_WEB_PART_SETTINGS.pageSize)),
    defaultSortOption: webPartProperties.defaultSortOption || DEFAULT_WEB_PART_SETTINGS.defaultSortOption,
    newBadgeDays: Math.max(0, numberOrDefault(webPartProperties.newBadgeDays, DEFAULT_WEB_PART_SETTINGS.newBadgeDays)),
    showFilterPanel: webPartProperties.showFilterPanel !== false,
    sidebarFilters: orderBySortIndex(webPartProperties.sidebarFilters).filter(sidebarFilter => !!sidebarFilter.fieldInternalName),
    showModifiedDateFilter: webPartProperties.showModifiedDateFilter !== false,
    audienceFieldInternalName: webPartProperties.audienceFieldInternalName || '',
    universalAudienceValues: splitCommaSeparatedValues(webPartProperties.universalAudienceValues ?? DEFAULT_WEB_PART_SETTINGS.universalAudienceValues),
    maxVersionHistoryEntries: Math.max(1, numberOrDefault(webPartProperties.maxVersionHistoryEntries, DEFAULT_WEB_PART_SETTINGS.maxVersionHistoryEntries))
  };
}

/**
 * Lists every library column this instance reads, so the data service can build
 * a minimal query and the cache key changes whenever the configuration changes.
 */
export function collectRequiredFieldNames(settings: IProcedureDocumentsSettings, displayColumnFieldNames: string[]): string[] {
  const requiredFieldNames = displayColumnFieldNames.concat(
    settings.sidebarFilters.map(sidebarFilter => sidebarFilter.fieldInternalName),
    [settings.titleFieldInternalName, settings.descriptionFieldInternalName, settings.categoryFieldInternalName, settings.audienceFieldInternalName]
  );
  return requiredFieldNames.filter((fieldName, fieldIndex) => !!fieldName && requiredFieldNames.indexOf(fieldName) === fieldIndex);
}
