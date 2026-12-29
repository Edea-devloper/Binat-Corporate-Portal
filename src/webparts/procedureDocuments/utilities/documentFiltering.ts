import { IProcedureDocument } from '../models/IProcedureDocument';
import { DocumentSortOption } from '../models/IProcedureDocumentsSettings';
import { IAudienceMatchContext, IFilterValueOption, ILibraryFilterState } from '../models/ILibraryFilterState';
import { getDaysSinceDate } from './dateUtilities';

/** Returns the display values of a field on a document (empty list when absent). */
export function getDocumentFieldTexts(procedureDocument: IProcedureDocument, fieldInternalName: string): string[] {
  return procedureDocument.fieldValues[fieldInternalName]?.displayTexts || [];
}

/** True when the document belongs to the selected category (or no category is selected). */
function matchesCategory(procedureDocument: IProcedureDocument, categoryFieldName: string, selectedCategoryValue: string): boolean {
  if (!selectedCategoryValue || !categoryFieldName) return true;
  return getDocumentFieldTexts(procedureDocument, categoryFieldName).indexOf(selectedCategoryValue) !== -1;
}

/** True when the document matches every sidebar filter (OR within a filter, AND across filters). */
function matchesSidebarFilters(procedureDocument: IProcedureDocument, selectedValuesByField: Record<string, string[]>): boolean {
  return Object.keys(selectedValuesByField).every(fieldInternalName => {
    const selectedValues = selectedValuesByField[fieldInternalName];
    if (!selectedValues || selectedValues.length === 0) return true;
    const documentValues = getDocumentFieldTexts(procedureDocument, fieldInternalName);
    return selectedValues.some(selectedValue => documentValues.indexOf(selectedValue) !== -1);
  });
}

/** True when the document was modified within the selected number of days. */
function matchesModifiedDate(procedureDocument: IProcedureDocument, modifiedWithinDays: number): boolean {
  return !modifiedWithinDays || getDaysSinceDate(procedureDocument.modifiedIsoDate) <= modifiedWithinDays;
}

/** True when one of the document's audience values applies to the current user. */
export function matchesCurrentUserAudience(procedureDocument: IProcedureDocument, audienceContext: IAudienceMatchContext): boolean {
  if (!audienceContext.audienceFieldInternalName) return true;
  return getDocumentFieldTexts(procedureDocument, audienceContext.audienceFieldInternalName)
    .some(audienceValue => audienceContext.matchingAudienceValues.indexOf(audienceValue.toLowerCase()) !== -1);
}

/** True when every word of the search text appears somewhere in the document. */
function matchesSearchText(procedureDocument: IProcedureDocument, searchText: string): boolean {
  const searchWords = searchText.toLowerCase().split(/\s+/).filter(Boolean);
  return searchWords.every(searchWord => procedureDocument.searchableText.indexOf(searchWord) !== -1);
}

/** Applies category, sidebar, date, audience and search filters. */
export function filterProcedureDocuments(
  documents: IProcedureDocument[],
  filterState: ILibraryFilterState,
  categoryFieldName: string,
  audienceContext: IAudienceMatchContext
): IProcedureDocument[] {
  return documents.filter(procedureDocument =>
    matchesCategory(procedureDocument, categoryFieldName, filterState.selectedCategoryValue) &&
    matchesSidebarFilters(procedureDocument, filterState.selectedValuesByField) &&
    matchesModifiedDate(procedureDocument, filterState.modifiedWithinDays) &&
    (!filterState.showOnlyMyAudience || matchesCurrentUserAudience(procedureDocument, audienceContext)) &&
    matchesSearchText(procedureDocument, filterState.searchText)
  );
}

/** Newest first; used directly and as a tie-breaker. */
function compareByModifiedDescending(firstDocument: IProcedureDocument, secondDocument: IProcedureDocument): number {
  return secondDocument.modifiedIsoDate.localeCompare(firstDocument.modifiedIsoDate);
}

/** Returns a new array ordered by the chosen sort option (category label order follows the tiles). */
export function sortProcedureDocuments(
  documents: IProcedureDocument[],
  sortOption: DocumentSortOption,
  categoryFieldName: string,
  categoryOrder: string[]
): IProcedureDocument[] {
  const sortedDocuments = documents.slice();
  const getCategoryRank = (procedureDocument: IProcedureDocument): number => {
    const categoryRank = categoryOrder.indexOf(getDocumentFieldTexts(procedureDocument, categoryFieldName)[0]);
    return categoryRank === -1 ? Number.MAX_SAFE_INTEGER : categoryRank;
  };

  sortedDocuments.sort((firstDocument, secondDocument) => {
    if (sortOption === 'titleAscending') return firstDocument.title.localeCompare(secondDocument.title);
    if (sortOption === 'categoryAscending' && categoryFieldName) {
      return (getCategoryRank(firstDocument) - getCategoryRank(secondDocument)) || compareByModifiedDescending(firstDocument, secondDocument);
    }
    return compareByModifiedDescending(firstDocument, secondDocument);
  });
  return sortedDocuments;
}

/** Counts how many documents carry each value of a field. */
export function countDocumentsByFieldValue(documents: IProcedureDocument[], fieldInternalName: string): Record<string, number> {
  const documentCountByValue: Record<string, number> = {};
  documents.forEach(procedureDocument => {
    getDocumentFieldTexts(procedureDocument, fieldInternalName).forEach(valueText => {
      documentCountByValue[valueText] = (documentCountByValue[valueText] || 0) + 1;
    });
  });
  return documentCountByValue;
}

/** Lists the distinct values of a field with document counts, ordered by preferred order then alphabetically. */
export function collectFilterValueOptions(
  documents: IProcedureDocument[],
  fieldInternalName: string,
  preferredValueOrder: string[] = []
): IFilterValueOption[] {
  const documentCountByValue = countDocumentsByFieldValue(documents, fieldInternalName);
  const getPreferredRank = (valueText: string): number => {
    const preferredRank = preferredValueOrder.indexOf(valueText);
    return preferredRank === -1 ? Number.MAX_SAFE_INTEGER : preferredRank;
  };

  return Object.keys(documentCountByValue)
    .sort((firstValue, secondValue) => (getPreferredRank(firstValue) - getPreferredRank(secondValue)) || firstValue.localeCompare(secondValue))
    .map(valueText => ({ value: valueText, documentCount: documentCountByValue[valueText] }));
}
