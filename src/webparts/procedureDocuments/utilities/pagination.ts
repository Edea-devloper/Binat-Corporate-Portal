/** Marker for a collapsed range of page numbers ("…"). */
export const PAGE_GAP_MARKER = 'gap';

export type PageButtonEntry = number | typeof PAGE_GAP_MARKER;

/** Total number of pages for a list (always at least one). */
export function calculatePageCount(totalItemCount: number, pageSize: number): number {
  return Math.max(1, Math.ceil(totalItemCount / Math.max(1, pageSize)));
}

/** Keeps the requested page inside the valid range. */
export function clampPageNumber(requestedPageNumber: number, pageCount: number): number {
  return Math.min(Math.max(1, requestedPageNumber), pageCount);
}

/** Returns the items that belong to the given 1-based page. */
export function getPageItems<T>(allItems: T[], pageNumber: number, pageSize: number): T[] {
  const firstItemIndex = (pageNumber - 1) * pageSize;
  return allItems.slice(firstItemIndex, firstItemIndex + pageSize);
}

/**
 * Builds the page buttons to display. Small page counts list every page (as in the
 * mockup); large ones show the first, last and neighbouring pages with gaps between.
 */
export function buildVisiblePageButtons(currentPageNumber: number, pageCount: number, maximumButtonCount: number = 7): PageButtonEntry[] {
  if (pageCount <= maximumButtonCount) {
    return Array.from({ length: pageCount }, (_unused, pageIndex) => pageIndex + 1);
  }

  const neighbourCount = Math.max(1, Math.floor((maximumButtonCount - 4) / 2));
  const rangeStart = Math.max(2, currentPageNumber - neighbourCount);
  const rangeEnd = Math.min(pageCount - 1, currentPageNumber + neighbourCount);

  const pageButtons: PageButtonEntry[] = [1];
  if (rangeStart > 2) pageButtons.push(PAGE_GAP_MARKER);
  for (let pageNumber = rangeStart; pageNumber <= rangeEnd; pageNumber++) pageButtons.push(pageNumber);
  if (rangeEnd < pageCount - 1) pageButtons.push(PAGE_GAP_MARKER);
  pageButtons.push(pageCount);
  return pageButtons;
}
