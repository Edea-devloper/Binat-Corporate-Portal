import * as React from 'react';
import * as ReactDom from 'react-dom';
import { IPropertyPaneCustomFieldProps, IPropertyPaneField, PropertyPaneFieldType } from '@microsoft/sp-property-pane';
import { IconPickerDropdown } from './IconPickerDropdown';

/** Options of the icon picker property pane field. */
export interface IPropertyPaneIconPickerOptions {
  /** Unique key of the field within the property pane. */
  key: string;
  label: string;
  /** The value currently stored in the web part property. */
  selectedIconClass: string | undefined;
  placeholder?: string;
  /** When set, a first option clears the value so the web part uses its default icon. */
  emptyOptionText?: string;
  disabled?: boolean;
}

/** Callback the property pane passes to custom fields to store a new value and re-render the web part. */
type PropertyPaneChangeCallback = (targetProperty?: string, newValue?: unknown) => void;

/**
 * Property pane field that shows a dropdown of Font Awesome icons with a live preview
 * of each icon next to its name. The chosen classes are saved to `targetProperty`.
 */
export function PropertyPaneIconPicker(targetProperty: string, pickerOptions: IPropertyPaneIconPickerOptions): IPropertyPaneField<IPropertyPaneCustomFieldProps> {
  let currentIconClass = pickerOptions.selectedIconClass;

  /** Renders (or re-renders) the dropdown into the element the property pane provides. */
  const renderPicker = (hostElement: HTMLElement, changeCallback?: PropertyPaneChangeCallback): void => {
    ReactDom.render(React.createElement(IconPickerDropdown, {
      label: pickerOptions.label,
      placeholder: pickerOptions.placeholder,
      emptyOptionText: pickerOptions.emptyOptionText,
      disabled: pickerOptions.disabled,
      selectedIconClass: currentIconClass,
      onIconChange: (selectedIconClass: string) => {
        currentIconClass = selectedIconClass;
        changeCallback?.(targetProperty, selectedIconClass);
        renderPicker(hostElement, changeCallback);
      }
    }), hostElement);
  };

  return {
    type: PropertyPaneFieldType.Custom,
    targetProperty,
    properties: {
      key: pickerOptions.key,
      onRender: (hostElement: HTMLElement, _renderContext?: unknown, changeCallback?: PropertyPaneChangeCallback) => renderPicker(hostElement, changeCallback),
      onDispose: (hostElement: HTMLElement) => { ReactDom.unmountComponentAtNode(hostElement); }
    }
  };
}
