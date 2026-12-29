import * as React from 'react';
import { Dropdown, IDropdownOption, IDropdownStyles } from '@fluentui/react/lib/Dropdown';
import { FONT_AWESOME_ICON_CATALOG, findIconCatalogEntry } from './fontAwesomeIconCatalog';

export interface IIconPickerDropdownProps {
  /** Currently stored Font Awesome classes, e.g. "fa-solid fa-building". */
  selectedIconClass: string | undefined;
  onIconChange: (selectedIconClass: string) => void;
  label?: string;
  placeholder?: string;
  /** Adds a first option that clears the value (the consumer then uses its default icon). */
  emptyOptionText?: string;
  /** Icon previewed on the "default" option, so editors see what an empty value looks like. */
  emptyOptionIconClass?: string;
  /** Prefix shown for a stored value that is not in the catalog (kept so nothing is lost). */
  customIconPrefix?: string;
  disabled?: boolean;
}

/** Option data carrying the classes to preview. */
interface IIconOptionData {
  iconClass: string;
}

const PREVIEW_ICON_STYLE: React.CSSProperties = { width: 22, fontSize: 15, textAlign: 'center', color: '#e2231a', flexShrink: 0 };
const OPTION_ROW_STYLE: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 };
const OPTION_TEXT_STYLE: React.CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
const DROPDOWN_STYLES: Partial<IDropdownStyles> = { root: { minWidth: 190 }, dropdownItemsWrapper: { maxHeight: 320, overflowY: 'auto' } };

/** Builds the option list: optional "default" entry, a preserved custom value, then the catalog. */
function buildIconOptions(selectedIconClass: string | undefined, emptyOptionText?: string, emptyOptionIconClass: string = '', customIconPrefix: string = 'Custom'): IDropdownOption[] {
  const iconOptions: IDropdownOption[] = [];
  if (emptyOptionText) iconOptions.push({ key: '', text: emptyOptionText, data: { iconClass: emptyOptionIconClass } as IIconOptionData });

  const trimmedSelectedClass = (selectedIconClass || '').trim();
  if (trimmedSelectedClass && !findIconCatalogEntry(trimmedSelectedClass)) {
    iconOptions.push({ key: trimmedSelectedClass, text: `${customIconPrefix}: ${trimmedSelectedClass}`, data: { iconClass: trimmedSelectedClass } as IIconOptionData });
  }

  return iconOptions.concat(FONT_AWESOME_ICON_CATALOG.map(catalogEntry => ({
    key: catalogEntry.iconClass,
    text: catalogEntry.iconName,
    data: { iconClass: catalogEntry.iconClass } as IIconOptionData
  })));
}

/** Renders the icon preview followed by the icon name (used for the list and the closed box). */
function renderIconOption(iconOption: IDropdownOption | undefined): JSX.Element {
  if (!iconOption) return <></>;
  const optionIconClass = (iconOption.data as IIconOptionData | undefined)?.iconClass;
  return (
    <div style={OPTION_ROW_STYLE}>
      <span style={PREVIEW_ICON_STYLE} aria-hidden="true">{optionIconClass && <i className={optionIconClass} />}</span>
      <span style={OPTION_TEXT_STYLE}>{iconOption.text}</span>
    </div>
  );
}

/**
 * Dropdown that lets editors pick a Font Awesome icon by sight: every option and the
 * selected value show the icon preview next to its name. Stores the icon classes.
 */
export const IconPickerDropdown: React.FC<IIconPickerDropdownProps> = (pickerProps) => {
  const { selectedIconClass, emptyOptionText, emptyOptionIconClass, customIconPrefix, onIconChange } = pickerProps;
  const iconOptions = React.useMemo(
    () => buildIconOptions(selectedIconClass, emptyOptionText, emptyOptionIconClass, customIconPrefix),
    [selectedIconClass, emptyOptionText, emptyOptionIconClass, customIconPrefix]
  );

  return (
    <Dropdown
      label={pickerProps.label}
      placeholder={pickerProps.placeholder}
      disabled={pickerProps.disabled}
      options={iconOptions}
      selectedKey={(selectedIconClass || '').trim()}
      styles={DROPDOWN_STYLES}
      onRenderOption={option => renderIconOption(option)}
      onRenderTitle={selectedOptions => renderIconOption(selectedOptions?.[0])}
      onChange={(_changeEvent, selectedOption) => { if (selectedOption) onIconChange(String(selectedOption.key)); }}
    />
  );
};
