import * as React from 'react';
import {
  IPropertyPaneConfiguration,
  IPropertyPaneDropdownOption,
  IPropertyPaneField,
  IPropertyPaneGroup,
  IPropertyPanePage,
  PropertyPaneButton,
  PropertyPaneButtonType,
  PropertyPaneDropdown,
  PropertyPaneLabel,
  PropertyPaneSlider,
  PropertyPaneTextField,
  PropertyPaneToggle
} from '@microsoft/sp-property-pane';
import { WebPartContext } from '@microsoft/sp-webpart-base';
import { PropertyFieldListPicker, PropertyFieldListPickerOrderBy } from '@pnp/spfx-property-controls/lib/PropertyFieldListPicker';
import { CustomCollectionFieldType, PropertyFieldCollectionData } from '@pnp/spfx-property-controls/lib/PropertyFieldCollectionData';
import * as strings from 'ProcedureDocumentsWebPartStrings';
import { DEFAULT_DISPLAY_LABELS } from '../constants/defaultDisplayLabels';
import { DEFAULT_CATEGORY_ICON_CLASS, DEFAULT_WEB_PART_SETTINGS } from '../constants/defaultSettings';
import { ILibraryField, LibraryFieldKind } from '../models/ILibraryField';
import { IProcedureDocumentsWebPartProps } from '../models/IProcedureDocumentsSettings';
import { EDITABLE_LABEL_GROUPS } from './editableLabelDefinitions';
import { IconPickerDropdown } from '../../../utilities/iconPicker/IconPickerDropdown';
import { PropertyPaneIconPicker } from '../../../utilities/iconPicker/PropertyPaneIconPicker';

/** SharePoint base template id of document libraries. */
const DOCUMENT_LIBRARY_BASE_TEMPLATE = 101;

/** Field kinds that make sense as category tiles or sidebar filters. */
const FILTERABLE_FIELD_KINDS: LibraryFieldKind[] = [
  'text', 'choice', 'multiChoice', 'person', 'multiPerson', 'lookup', 'multiLookup', 'taxonomy', 'multiTaxonomy', 'boolean'
];

/** Inputs the builder needs from the web part instance. */
export interface IPropertyPaneBuildContext {
  properties: IProcedureDocumentsWebPartProps;
  context: WebPartContext;
  libraryFields: ILibraryField[];
  isLoadingLibraryFields: boolean;
  onPropertyChange: (propertyPath: string, oldValue: unknown, newValue: unknown) => void;
  onImportCategoryValues: () => void;
}

/** Dropdown options for library fields, optionally limited to some field kinds, with a "none" entry. */
function buildFieldOptions(libraryFields: ILibraryField[], allowedKinds?: LibraryFieldKind[], includeNoneOption: boolean = true): IPropertyPaneDropdownOption[] {
  const fieldOptions = libraryFields
    .filter(libraryField => !allowedKinds || allowedKinds.indexOf(libraryField.kind) !== -1)
    .map(libraryField => ({ key: libraryField.internalName, text: `${libraryField.title} (${libraryField.internalName})` }));
  return includeNoneOption ? [{ key: '', text: strings.NoneOptionText }].concat(fieldOptions) : fieldOptions;
}

/** Page 1: data source library and the columns used for title, description and audience. */
function buildDataSourcePage(buildContext: IPropertyPaneBuildContext): IPropertyPanePage {
  const { properties, libraryFields } = buildContext;
  const dataSourceFields: IPropertyPaneField<unknown>[] = [
    PropertyFieldListPicker('libraryId', {
      label: strings.LibraryFieldLabel,
      selectedList: properties.libraryId,
      baseTemplate: DOCUMENT_LIBRARY_BASE_TEMPLATE,
      includeHidden: false,
      orderBy: PropertyFieldListPickerOrderBy.Title,
      disabled: false,
      onPropertyChange: buildContext.onPropertyChange,
      properties,
      context: buildContext.context as never,
      key: 'procedureDocumentsLibraryPicker'
    })
  ];

  if (buildContext.isLoadingLibraryFields) dataSourceFields.push(PropertyPaneLabel('loadingFields', { text: strings.LoadingFieldsText }));
  if (properties.libraryId && libraryFields.length > 0) {
    dataSourceFields.push(
      PropertyPaneDropdown('titleFieldInternalName', { label: strings.TitleFieldLabel, options: buildFieldOptions(libraryFields, ['text', 'file'], false), selectedKey: properties.titleFieldInternalName || DEFAULT_WEB_PART_SETTINGS.titleFieldInternalName }),
      PropertyPaneDropdown('descriptionFieldInternalName', { label: strings.DescriptionFieldLabel, options: buildFieldOptions(libraryFields, ['text', 'note']) }),
      PropertyPaneSlider('cacheDurationMinutes', { label: strings.CacheDurationLabel, min: 0, max: 60, step: 1, value: properties.cacheDurationMinutes ?? DEFAULT_WEB_PART_SETTINGS.cacheDurationMinutes })
    );
  }

  return {
    header: { description: strings.DataSourcePageDescription },
    groups: [{ groupName: strings.DataSourceGroupName, groupFields: dataSourceFields }]
  };
}

/** Page 2: title bar, layout and paging settings. */
function buildPresentationPage(buildContext: IPropertyPaneBuildContext): IPropertyPanePage {
  const { properties } = buildContext;
  return {
    header: { description: strings.PresentationPageDescription },
    groups: [
      {
        groupName: strings.TitleBarGroupName,
        groupFields: [
          PropertyPaneToggle('showTitleBar', { label: strings.ShowTitleBarLabel, checked: properties.showTitleBar !== false }),
          PropertyPaneTextField('title', { label: strings.TitleLabel, placeholder: DEFAULT_WEB_PART_SETTINGS.title }),
          PropertyPaneTextField('subtitle', { label: strings.SubtitleLabel, multiline: true, rows: 2 }),
          PropertyPaneIconPicker('titleIconClass', {
            key: 'titleIconPicker',
            label: strings.TitleIconLabel,
            placeholder: strings.IconPickerPlaceholder,
            selectedIconClass: properties.titleIconClass || DEFAULT_WEB_PART_SETTINGS.titleIconClass
          }),
          PropertyPaneDropdown('textDirection', { label: strings.TextDirectionLabel, selectedKey: properties.textDirection || 'rtl', options: [{ key: 'rtl', text: strings.RightToLeftText }, { key: 'ltr', text: strings.LeftToRightText }] })
        ]
      },
      {
        groupName: strings.TableGroupName,
        groupFields: [
          PropertyPaneSlider('pageSize', { label: strings.PageSizeLabel, min: 5, max: 100, step: 5, value: properties.pageSize || DEFAULT_WEB_PART_SETTINGS.pageSize }),
          PropertyPaneDropdown('defaultSortOption', {
            label: strings.DefaultSortLabel,
            selectedKey: properties.defaultSortOption || DEFAULT_WEB_PART_SETTINGS.defaultSortOption,
            options: [
              { key: 'modifiedDescending', text: DEFAULT_DISPLAY_LABELS.sortByModifiedLabel },
              { key: 'titleAscending', text: DEFAULT_DISPLAY_LABELS.sortByTitleLabel },
              { key: 'categoryAscending', text: DEFAULT_DISPLAY_LABELS.sortByCategoryLabel }
            ]
          }),
          PropertyPaneSlider('newBadgeDays', { label: strings.NewBadgeDaysLabel, min: 0, max: 90, step: 1, value: properties.newBadgeDays ?? DEFAULT_WEB_PART_SETTINGS.newBadgeDays }),
          PropertyPaneSlider('maxVersionHistoryEntries', { label: strings.MaxVersionHistoryLabel, min: 1, max: 20, step: 1, value: properties.maxVersionHistoryEntries || DEFAULT_WEB_PART_SETTINGS.maxVersionHistoryEntries })
        ]
      }
    ]
  };
}

/** Collection editor for the table columns. A "SubTitle" item renders beneath the file name. */
function buildDisplayColumnsField(buildContext: IPropertyPaneBuildContext): IPropertyPaneField<unknown> {
  return PropertyFieldCollectionData('displayColumns', {
    key: 'displayColumnsCollection',
    label: strings.DisplayColumnsLabel,
    panelHeader: strings.DisplayColumnsPanelHeader,
    panelDescription: strings.DisplayColumnsPanelDescription,
    manageBtnLabel: strings.ManageColumnsButtonLabel,
    value: buildContext.properties.displayColumns,
    enableSorting: true,
    disabled: buildContext.libraryFields.length === 0,
    fields: [
      { id: 'fieldInternalName', title: strings.ColumnFieldTitle, type: CustomCollectionFieldType.dropdown, required: true, options: buildFieldOptions(buildContext.libraryFields, undefined, false).map(option => ({ key: String(option.key), text: option.text })) },
      { id: 'label', title: strings.ColumnLabelTitle, type: CustomCollectionFieldType.string, placeholder: strings.ColumnLabelPlaceholder },
      { id: 'hideOnSmallScreens', title: strings.HideOnSmallScreensTitle, type: CustomCollectionFieldType.boolean }
    ]
  });
}

/** Page 3: table columns. */
function buildColumnsPage(buildContext: IPropertyPaneBuildContext): IPropertyPanePage {
  return {
    header: { description: strings.ColumnsPageDescription },
    groups: [{
      groupName: strings.ColumnsGroupName,
      groupFields: [
        buildDisplayColumnsField(buildContext),
        PropertyPaneLabel('displayColumnsHint', { text: strings.DisplayColumnsHint })
      ]
    }]
  };
}

/** Collection editor for the category tiles (value, label, description, icon, colour). */
function buildCategoryFiltersField(buildContext: IPropertyPaneBuildContext): IPropertyPaneField<unknown> {
  const colorThemeOptions = ['brand', 'neutral', 'green', 'amber', 'rose', 'blue', 'purple', 'teal'].map(themeName => ({ key: themeName, text: themeName }));
  return PropertyFieldCollectionData('categoryFilters', {
    key: 'categoryFiltersCollection',
    label: strings.CategoryFiltersLabel,
    panelHeader: strings.CategoryFiltersPanelHeader,
    panelDescription: strings.CategoryFiltersPanelDescription,
    manageBtnLabel: strings.ManageCategoriesButtonLabel,
    value: buildContext.properties.categoryFilters,
    enableSorting: true,
    disabled: !buildContext.properties.categoryFieldInternalName,
    fields: [
      { id: 'value', title: strings.CategoryValueTitle, type: CustomCollectionFieldType.string, required: true },
      { id: 'label', title: strings.CategoryLabelTitle, type: CustomCollectionFieldType.string },
      { id: 'description', title: strings.CategoryDescriptionTitle, type: CustomCollectionFieldType.string },
      {
        id: 'iconClass',
        title: strings.CategoryIconTitle,
        type: CustomCollectionFieldType.custom,
        // Same icon picker as the title icon, rendered inside each collection row.
        onCustomRender: (iconField, iconValue, onUpdate, _rowItem, rowUniqueId) => React.createElement(IconPickerDropdown, {
          key: rowUniqueId,
          selectedIconClass: iconValue,
          placeholder: strings.IconPickerPlaceholder,
          emptyOptionText: strings.DefaultIconOptionText,
          emptyOptionIconClass: DEFAULT_CATEGORY_ICON_CLASS,
          onIconChange: (selectedIconClass: string) => onUpdate(iconField.id, selectedIconClass)
        })
      },
      { id: 'colorTheme', title: strings.CategoryColorTitle, type: CustomCollectionFieldType.dropdown, options: colorThemeOptions }
    ]
  });
}

/** Group: category column, tiles and the "all" tile. */
function buildCategoryGroup(buildContext: IPropertyPaneBuildContext): IPropertyPaneGroup {
  const { properties, libraryFields } = buildContext;
  return {
    groupName: strings.CategoryGroupName,
    groupFields: [
      PropertyPaneToggle('showCategoryBar', { label: strings.ShowCategoryBarLabel, checked: properties.showCategoryBar !== false }),
      PropertyPaneDropdown('categoryFieldInternalName', { label: strings.CategoryFieldLabel, options: buildFieldOptions(libraryFields, FILTERABLE_FIELD_KINDS) }),
      PropertyPaneToggle('showAllCategoriesTile', { label: strings.ShowAllCategoriesTileLabel, checked: properties.showAllCategoriesTile !== false }),
      buildCategoryFiltersField(buildContext),
      PropertyPaneButton('importCategoryValues', {
        text: strings.ImportCategoryValuesButtonText,
        buttonType: PropertyPaneButtonType.Normal,
        icon: 'Download',
        disabled: !properties.categoryFieldInternalName,
        onClick: () => { buildContext.onImportCategoryValues(); return undefined; }
      }),
      PropertyPaneLabel('categoryFiltersHint', { text: strings.CategoryFiltersHint })
    ]
  };
}

/** Collection editor for the sidebar filters (field, label, control type, "all" text). */
function buildSidebarFiltersField(buildContext: IPropertyPaneBuildContext): IPropertyPaneField<unknown> {
  return PropertyFieldCollectionData('sidebarFilters', {
    key: 'sidebarFiltersCollection',
    label: strings.SidebarFiltersLabel,
    panelHeader: strings.SidebarFiltersPanelHeader,
    manageBtnLabel: strings.ManageSidebarFiltersButtonLabel,
    value: buildContext.properties.sidebarFilters,
    enableSorting: true,
    disabled: buildContext.libraryFields.length === 0,
    fields: [
      { id: 'fieldInternalName', title: strings.ColumnFieldTitle, type: CustomCollectionFieldType.dropdown, required: true, options: buildFieldOptions(buildContext.libraryFields, FILTERABLE_FIELD_KINDS, false).map(option => ({ key: String(option.key), text: option.text })) },
      { id: 'label', title: strings.ColumnLabelTitle, type: CustomCollectionFieldType.string },
      { id: 'controlType', title: strings.FilterControlTypeTitle, type: CustomCollectionFieldType.dropdown, defaultValue: 'checkboxList', options: [{ key: 'checkboxList', text: strings.CheckboxListText }, { key: 'dropdown', text: strings.DropdownText }] },
      { id: 'allValuesLabel', title: strings.AllValuesLabelTitle, type: CustomCollectionFieldType.string, placeholder: DEFAULT_DISPLAY_LABELS.allValuesOptionLabel }
    ]
  });
}

/** Group: sidebar filter panel, audience ("relevant to me") and date filters. */
function buildSidebarGroup(buildContext: IPropertyPaneBuildContext): IPropertyPaneGroup {
  const { properties, libraryFields } = buildContext;
  return {
    groupName: strings.SidebarGroupName,
    groupFields: [
      PropertyPaneToggle('showFilterPanel', { label: strings.ShowFilterPanelLabel, checked: properties.showFilterPanel !== false }),
      buildSidebarFiltersField(buildContext),
      PropertyPaneToggle('showModifiedDateFilter', { label: strings.ShowModifiedDateFilterLabel, checked: properties.showModifiedDateFilter !== false }),
      PropertyPaneDropdown('audienceFieldInternalName', { label: strings.AudienceFieldLabel, options: buildFieldOptions(libraryFields, FILTERABLE_FIELD_KINDS) }),
      PropertyPaneTextField('universalAudienceValues', { label: strings.UniversalAudienceValuesLabel, description: strings.UniversalAudienceValuesDescription, placeholder: DEFAULT_WEB_PART_SETTINGS.universalAudienceValues })
    ]
  };
}

/** Page 4: category tiles and sidebar filters. */
function buildFiltersPage(buildContext: IPropertyPaneBuildContext): IPropertyPanePage {
  return {
    header: { description: strings.FiltersPageDescription },
    groups: [buildCategoryGroup(buildContext), buildSidebarGroup(buildContext)]
  };
}

/** Page 5: every user-facing text, generated from the editable label definitions. */
function buildLabelsPage(): IPropertyPanePage {
  return {
    header: { description: strings.LabelsPageDescription },
    groups: EDITABLE_LABEL_GROUPS.map(labelGroup => ({
      groupName: labelGroup.groupName,
      isCollapsed: true,
      groupFields: labelGroup.labelKeys.map(labelKey =>
        PropertyPaneTextField(labelKey, { label: DEFAULT_DISPLAY_LABELS[labelKey], placeholder: DEFAULT_DISPLAY_LABELS[labelKey] }))
    }))
  };
}

/** Builds the complete, per-instance property pane configuration. */
export function buildPropertyPaneConfiguration(buildContext: IPropertyPaneBuildContext): IPropertyPaneConfiguration {
  return {
    pages: [
      buildDataSourcePage(buildContext),
      buildPresentationPage(buildContext),
      buildColumnsPage(buildContext),
      buildFiltersPage(buildContext),
      buildLabelsPage()
    ]
  };
}
