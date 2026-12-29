import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { MODIFIED_DATE_RANGES_IN_DAYS } from '../../constants/defaultSettings';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { IResolvedSidebarFilter } from '../../models/ILibraryFilterState';

/** Builds a DOM id that is unique per web part instance and filter. */
function buildControlId(instanceId: string, fieldInternalName: string): string {
  return `procedure-filter-${instanceId}-${fieldInternalName}`;
}

export interface IMyAudienceToggleProps {
  isChecked: boolean;
  displayLabels: IDisplayLabels;
  onChange: (isChecked: boolean) => void;
}

/** Highlighted checkbox: "relevant to my role". */
export const MyAudienceToggle: React.FC<IMyAudienceToggleProps> = ({ isChecked, displayLabels, onChange }) => (
  <div className={styles.filterGroup}>
    <label className={styles.myAudienceToggle}>
      <input type="checkbox" checked={isChecked} onChange={changeEvent => onChange(changeEvent.target.checked)} />
      <span>
        <b className={styles.myAudienceToggleLabel}>{displayLabels.myAudienceFilterLabel}</b>
        {displayLabels.myAudienceFilterDescription && <span className={styles.myAudienceToggleDescription}>{displayLabels.myAudienceFilterDescription}</span>}
      </span>
    </label>
  </div>
);

export interface IFieldFilterGroupProps {
  instanceId: string;
  sidebarFilter: IResolvedSidebarFilter;
  selectedValues: string[];
  onToggleValue: (fieldInternalName: string, value: string) => void;
  onReplaceValues: (fieldInternalName: string, values: string[]) => void;
}

/** Checkbox list with per-value document counts (like the mockup's department filter). */
const CheckboxFilterGroup: React.FC<IFieldFilterGroupProps> = ({ sidebarFilter, selectedValues, onToggleValue }) => (
  <fieldset className={styles.filterGroup}>
    <legend className={styles.filterGroupLabel}>{sidebarFilter.label}</legend>
    {sidebarFilter.valueOptions.map(valueOption => (
      <label key={valueOption.value} className={styles.checkboxOption}>
        <input
          type="checkbox"
          checked={selectedValues.indexOf(valueOption.value) !== -1}
          onChange={() => onToggleValue(sidebarFilter.fieldInternalName, valueOption.value)}
        />
        {valueOption.value}
        <span className={styles.checkboxOptionCount}>{valueOption.documentCount}</span>
      </label>
    ))}
  </fieldset>
);

/** Portal-styled single-select menu that avoids browser-native selection highlights. */
const DropdownFilterGroup: React.FC<IFieldFilterGroupProps> = ({ instanceId, sidebarFilter, selectedValues, onReplaceValues }) => {
  const controlId = buildControlId(instanceId, sidebarFilter.fieldInternalName);
  const selectedValue = selectedValues[0] || '';
  const [isOpen, setIsOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const selectValue = (value: string): void => {
    onReplaceValues(sidebarFilter.fieldInternalName, value ? [value] : []);
    setIsOpen(false);
  };
  const selectedLabel = sidebarFilter.valueOptions.filter(valueOption => valueOption.value === selectedValue)[0]?.value || sidebarFilter.allValuesLabel;

  return (
    <div className={styles.filterGroup}>
      <span id={`${controlId}-label`} className={styles.filterGroupLabel}>{sidebarFilter.label}</span>
      <div className={styles.filterDropdown} ref={menuRef}>
        <button
          id={controlId}
          type="button"
          className={styles.filterDropdownTrigger}
          aria-labelledby={`${controlId}-label ${controlId}`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          onKeyDown={keyboardEvent => { if (keyboardEvent.key === 'Escape') setIsOpen(false); }}
        >
          <span>{selectedLabel}</span>
          <i className={`fa-solid fa-chevron-down ${isOpen ? styles.filterDropdownChevronOpen : ''}`} aria-hidden="true" />
        </button>
        {isOpen && (
          <div className={styles.filterDropdownMenu} role="listbox" aria-labelledby={`${controlId}-label`}>
            <button type="button" role="option" aria-selected={!selectedValue} className={!selectedValue ? styles.filterDropdownOptionSelected : ''} onClick={() => selectValue('')}>
              {sidebarFilter.allValuesLabel}
            </button>
            {sidebarFilter.valueOptions.map(valueOption => (
              <button key={valueOption.value} type="button" role="option" aria-selected={selectedValue === valueOption.value} className={selectedValue === valueOption.value ? styles.filterDropdownOptionSelected : ''} onClick={() => selectValue(valueOption.value)}>
                {valueOption.value}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/** Renders a configured sidebar filter with the control type chosen by the editor. */
export const FieldFilterGroup: React.FC<IFieldFilterGroupProps> = (groupProps) => {
  if (groupProps.sidebarFilter.valueOptions.length === 0) return null;
  return groupProps.sidebarFilter.controlType === 'dropdown'
    ? <DropdownFilterGroup {...groupProps} />
    : <CheckboxFilterGroup {...groupProps} />;
};

export interface IModifiedDateFilterGroupProps {
  instanceId: string;
  modifiedWithinDays: number;
  displayLabels: IDisplayLabels;
  onChange: (days: number) => void;
}

/** Returns the date-range options and their labels. */
export function getModifiedDateRangeOptions(displayLabels: IDisplayLabels): Array<{ days: number; label: string }> {
  return [
    { days: MODIFIED_DATE_RANGES_IN_DAYS.last30Days, label: displayLabels.last30DaysOptionLabel },
    { days: MODIFIED_DATE_RANGES_IN_DAYS.last90Days, label: displayLabels.last90DaysOptionLabel },
    { days: MODIFIED_DATE_RANGES_IN_DAYS.lastYear, label: displayLabels.lastYearOptionLabel }
  ];
}

/** Portal-styled "Last updated" menu (30 days, 3 months, a year). */
export const ModifiedDateFilterGroup: React.FC<IModifiedDateFilterGroupProps> = ({ instanceId, modifiedWithinDays, displayLabels, onChange }) => {
  const controlId = buildControlId(instanceId, 'modified-date');
  const [isOpen, setIsOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const dateOptions = [{ days: 0, label: displayLabels.allDatesOptionLabel }].concat(getModifiedDateRangeOptions(displayLabels));

  React.useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const selectedLabel = dateOptions.filter(dateOption => dateOption.days === modifiedWithinDays)[0]?.label || displayLabels.allDatesOptionLabel;
  const selectDays = (days: number): void => {
    onChange(days);
    setIsOpen(false);
  };

  return (
    <div className={styles.filterGroup}>
      <span id={`${controlId}-label`} className={styles.filterGroupLabel}>{displayLabels.modifiedDateFilterLabel}</span>
      <div className={styles.filterDropdown} ref={menuRef}>
        <button
          id={controlId}
          type="button"
          className={styles.filterDropdownTrigger}
          aria-labelledby={`${controlId}-label ${controlId}`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          onKeyDown={keyboardEvent => { if (keyboardEvent.key === 'Escape') setIsOpen(false); }}
        >
          <span>{selectedLabel}</span>
          <i className={`fa-solid fa-chevron-down ${isOpen ? styles.filterDropdownChevronOpen : ''}`} aria-hidden="true" />
        </button>
        {isOpen && (
          <div className={styles.filterDropdownMenu} role="listbox" aria-labelledby={`${controlId}-label`}>
            {dateOptions.map(dateOption => (
              <button key={dateOption.days} type="button" role="option" aria-selected={modifiedWithinDays === dateOption.days} className={modifiedWithinDays === dateOption.days ? styles.filterDropdownOptionSelected : ''} onClick={() => selectDays(dateOption.days)}>
                {dateOption.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
