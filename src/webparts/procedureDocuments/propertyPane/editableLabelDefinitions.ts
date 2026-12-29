import { DisplayLabelKey } from '../models/IDisplayLabels';

/** A group of related display labels shown together in the property pane. */
export interface IEditableLabelGroup {
  groupName: string;
  labelKeys: DisplayLabelKey[];
}

/**
 * The labels editors can override, grouped by the area of the UI they belong to.
 * Field captions in the pane are the default (Hebrew) texts themselves, so editors
 * immediately recognise which text they are changing.
 */
export const EDITABLE_LABEL_GROUPS: IEditableLabelGroup[] = [
  {
    groupName: 'Category bar labels',
    labelKeys: ['allCategoriesLabel', 'allCategoriesDescription', 'categoryBarAriaLabel']
  },
  {
    groupName: 'Filter panel labels',
    labelKeys: [
      'filterPanelTitle', 'clearFiltersLabel', 'myAudienceFilterLabel', 'myAudienceFilterDescription',
      'modifiedDateFilterLabel', 'allDatesOptionLabel', 'last30DaysOptionLabel', 'last90DaysOptionLabel',
      'lastYearOptionLabel', 'allValuesOptionLabel'
    ]
  },
  {
    groupName: 'Results labels',
    labelKeys: [
      'searchPlaceholder', 'resultsCountSuffix', 'sortLabel', 'sortByModifiedLabel', 'sortByTitleLabel',
      'sortByCategoryLabel', 'nameColumnLabel', 'newBadgeLabel', 'emptyStateTitle', 'emptyStateDescription',
      'pageInfoTemplate'
    ]
  },
  {
    groupName: 'Document details labels',
    labelKeys: [
      'openDocumentLabel', 'downloadLabel', 'downloadStartedMessage', 'drawerCategoryPrefix', 'propertiesHeading',
      'versionHistoryHeading', 'permissionsHeading', 'currentVersionBadge', 'uniquePermissionsMessage',
      'inheritedPermissionsMessage', 'canEditMessage', 'viewOnlyMessage'
    ]
  },
  {
    groupName: 'Status messages',
    labelKeys: ['loadingLabel', 'loadErrorMessage', 'notConfiguredTitle', 'notConfiguredDescription']
  }
];
