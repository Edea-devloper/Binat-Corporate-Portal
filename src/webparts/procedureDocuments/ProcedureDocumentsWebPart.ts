import * as React from 'react';
import * as ReactDom from 'react-dom';
import { DisplayMode, Version } from '@microsoft/sp-core-library';
import { type IPropertyPaneConfiguration } from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { SPComponentLoader } from '@microsoft/sp-loader';

import ProcedureDocuments from './components/ProcedureDocuments';
import { IProcedureDocumentsProps } from './components/IProcedureDocumentsProps';
import { ASSISTANT_FONT_STYLESHEET_URL, FONT_AWESOME_STYLESHEET_URL } from './constants/defaultSettings';
import { ILibraryField } from './models/ILibraryField';
import { ICategoryFilterSetting, IProcedureDocumentsWebPartProps } from './models/IProcedureDocumentsSettings';
import { loadLibraryFields } from './services/LibraryFieldService';
import { loadDistinctFieldValues } from './services/ProcedureDocumentService';
import { buildPropertyPaneConfiguration } from './propertyPane/propertyPaneBuilder';
import { resolveDisplayLabels, resolveWebPartSettings } from './utilities/settingsResolver';

/** Single-field properties that must reference a column of the selected library. */
const FIELD_REFERENCE_PROPERTIES: Array<keyof IProcedureDocumentsWebPartProps> = [
  'titleFieldInternalName', 'descriptionFieldInternalName', 'categoryFieldInternalName', 'audienceFieldInternalName'
];

/**
 * Policies & Procedures library web part. Every instance keeps its own library,
 * columns, categories, filters and labels, so it can be placed on any page
 * (any number of times) and configured entirely from the property pane.
 */
export default class ProcedureDocumentsWebPart extends BaseClientSideWebPart<IProcedureDocumentsWebPartProps> {
  /** Columns of the selected library, loaded for the property pane pickers. */
  private libraryFields: ILibraryField[] = [];
  private isLoadingLibraryFields: boolean = false;
  /** Library whose fields are currently held in libraryFields. */
  private loadedFieldsLibraryId: string = '';

  /** Loads the portal fonts and icon set used by the mockup design. */
  protected async onInit(): Promise<void> {
    SPComponentLoader.loadCss(FONT_AWESOME_STYLESHEET_URL);
    SPComponentLoader.loadCss(ASSISTANT_FONT_STYLESHEET_URL);
    await super.onInit();
  }

  /** Renders the React tree with the resolved settings of this instance. */
  public render(): void {
    const componentElement: React.ReactElement<IProcedureDocumentsProps> = React.createElement(ProcedureDocuments, {
      context: this.context,
      instanceId: this.context.instanceId,
      settings: resolveWebPartSettings(this.properties),
      displayLabels: resolveDisplayLabels(this.properties),
      isPageInEditMode: this.displayMode === DisplayMode.Edit,
      onConfigureWebPart: () => this.context.propertyPane.open()
    });
    ReactDom.render(componentElement, this.domElement);
  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  /** Loads the library columns as soon as the editor opens the property pane. */
  protected onPropertyPaneConfigurationStart(): void {
    this.loadLibraryFieldsForPropertyPane().catch(error => console.error('[ProcedureDocuments] Field load failed:', error));
  }

  /** Reacts to changes that affect other settings (library switch, category column switch). */
  protected onPropertyPaneFieldChanged(propertyPath: string, oldValue: unknown, newValue: unknown): void {
    super.onPropertyPaneFieldChanged(propertyPath, oldValue, newValue);

    if (propertyPath === 'libraryId' && oldValue !== newValue) {
      this.libraryFields = [];
      this.loadLibraryFieldsForPropertyPane().catch(error => console.error('[ProcedureDocuments] Field load failed:', error));
    }

    // Category values belong to the previous column, so start over with automatic tiles.
    if (propertyPath === 'categoryFieldInternalName' && oldValue && oldValue !== newValue) {
      this.properties.categoryFilters = [];
      this.context.propertyPane.refresh();
    }
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return buildPropertyPaneConfiguration({
      properties: this.properties,
      context: this.context,
      libraryFields: this.libraryFields,
      isLoadingLibraryFields: this.isLoadingLibraryFields,
      onPropertyChange: this.onPropertyPaneFieldChanged.bind(this),
      onImportCategoryValues: () => { this.importCategoryValuesFromLibrary().catch(error => console.error('[ProcedureDocuments] Category import failed:', error)); }
    });
  }

  /** Fetches the selected library's columns, then removes settings that reference missing columns. */
  private async loadLibraryFieldsForPropertyPane(): Promise<void> {
    const selectedLibraryId = this.properties.libraryId;
    if (!selectedLibraryId || (selectedLibraryId === this.loadedFieldsLibraryId && this.libraryFields.length > 0)) return;

    this.isLoadingLibraryFields = true;
    this.context.propertyPane.refresh();
    try {
      this.libraryFields = await loadLibraryFields(this.context, selectedLibraryId);
      this.loadedFieldsLibraryId = selectedLibraryId;
      this.removeSettingsReferencingMissingFields();
    } finally {
      this.isLoadingLibraryFields = false;
      this.context.propertyPane.refresh();
      this.render();
    }
  }

  /** Clears column references that do not exist in the (newly) selected library. */
  private removeSettingsReferencingMissingFields(): void {
    const existingFieldNames = this.libraryFields.map(libraryField => libraryField.internalName);
    const fieldExists = (fieldInternalName: string | undefined): boolean => !fieldInternalName || existingFieldNames.indexOf(fieldInternalName) !== -1;

    FIELD_REFERENCE_PROPERTIES.forEach(propertyName => {
      if (!fieldExists(this.properties[propertyName] as string)) (this.properties as unknown as Record<string, unknown>)[propertyName] = '';
    });
    this.properties.displayColumns = (this.properties.displayColumns || []).filter(displayColumn => fieldExists(displayColumn.fieldInternalName));
    this.properties.sidebarFilters = (this.properties.sidebarFilters || []).filter(sidebarFilter => fieldExists(sidebarFilter.fieldInternalName));
    if (!this.properties.categoryFieldInternalName) this.properties.categoryFilters = [];
  }

  /**
   * Seeds the category tiles with the values of the category column (choice values
   * in their defined order, otherwise the distinct values found in the documents).
   * Existing tiles are kept; only missing values are appended.
   */
  private async importCategoryValuesFromLibrary(): Promise<void> {
    const categoryFieldName = this.properties.categoryFieldInternalName;
    if (!categoryFieldName || !this.properties.libraryId) return;

    const categoryField = this.libraryFields.filter(libraryField => libraryField.internalName === categoryFieldName)[0];
    const categoryValues = categoryField?.choices?.length
      ? categoryField.choices
      : await loadDistinctFieldValues(this.context, this.properties.libraryId, categoryFieldName);

    const existingCategories = this.properties.categoryFilters || [];
    const existingValues = existingCategories.map(categoryFilter => categoryFilter.value);
    const addedCategories: ICategoryFilterSetting[] = categoryValues
      .filter(categoryValue => existingValues.indexOf(categoryValue) === -1)
      .map((categoryValue, valueIndex) => ({ uniqueId: `${Date.now()}-${valueIndex}`, sortIdx: existingCategories.length + valueIndex + 1, value: categoryValue, label: categoryValue }));

    this.properties.categoryFilters = existingCategories.concat(addedCategories);
    this.context.propertyPane.refresh();
    this.render();
  }
}
