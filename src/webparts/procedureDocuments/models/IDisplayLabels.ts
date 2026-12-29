/**
 * Every user-facing text rendered by the web part. All of these can be overridden
 * per instance from the property pane; unset values fall back to the Hebrew defaults
 * in constants/defaultDisplayLabels.ts.
 */
export interface IDisplayLabels {
  // Category bar
  allCategoriesLabel: string;
  allCategoriesDescription: string;
  categoryBarAriaLabel: string;
  scrollCategoriesBackwardLabel: string;
  scrollCategoriesForwardLabel: string;

  // Filter sidebar
  filterPanelTitle: string;
  clearFiltersLabel: string;
  myAudienceFilterLabel: string;
  myAudienceFilterDescription: string;
  modifiedDateFilterLabel: string;
  allDatesOptionLabel: string;
  last30DaysOptionLabel: string;
  last90DaysOptionLabel: string;
  lastYearOptionLabel: string;
  allValuesOptionLabel: string;

  // Results toolbar and table
  searchPlaceholder: string;
  resultsCountSuffix: string;
  sortLabel: string;
  sortByModifiedLabel: string;
  sortByTitleLabel: string;
  sortByCategoryLabel: string;
  nameColumnLabel: string;
  newBadgeLabel: string;
  emptyStateTitle: string;
  emptyStateDescription: string;
  /** Supports the {start}, {end} and {total} placeholders. */
  pageInfoTemplate: string;
  paginationAriaLabel: string;
  previousPageLabel: string;
  nextPageLabel: string;
  removeFilterLabel: string;

  // Document actions and drawer
  openDocumentLabel: string;
  downloadLabel: string;
  downloadStartedMessage: string;
  drawerAriaLabel: string;
  closeLabel: string;
  drawerCategoryPrefix: string;
  propertiesHeading: string;
  versionHistoryHeading: string;
  permissionsHeading: string;
  currentVersionBadge: string;
  noVersionHistoryMessage: string;
  uniquePermissionsMessage: string;
  inheritedPermissionsMessage: string;
  canEditMessage: string;
  viewOnlyMessage: string;

  // Status messages
  loadingLabel: string;
  loadErrorMessage: string;
  notConfiguredTitle: string;
  notConfiguredDescription: string;
  configureButtonLabel: string;
}

export type DisplayLabelKey = keyof IDisplayLabels;
