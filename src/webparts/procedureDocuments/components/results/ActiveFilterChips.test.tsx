// CSS modules are not compiled to JS for Jest; class names resolve to their own keys.
jest.mock('../ProcedureDocuments.module.scss', () => ({
  __esModule: true,
  default: new Proxy({}, { get: (_target, className) => String(className) })
}), { virtual: true });

import * as React from 'react';
import * as ReactDom from 'react-dom';
import { act } from 'react-dom/test-utils';
import { DEFAULT_DISPLAY_LABELS } from '../../constants/defaultDisplayLabels';
import { IResolvedCategoryOption, IResolvedSidebarFilter } from '../../models/ILibraryFilterState';
import { useLibraryFilterState } from '../hooks/useLibraryFilterState';
import { CategoryFilterBar } from '../categoryBar/CategoryFilterBar';
import { FilterSidebar } from '../filterSidebar/FilterSidebar';
import { ActiveFilterChips } from './ActiveFilterChips';

const CATEGORY_FIELD = 'ProcedureType';
const CATEGORY_CHIP_PREFIX = `${DEFAULT_DISPLAY_LABELS.sortByCategoryLabel}: `;

const CATEGORY_OPTIONS: IResolvedCategoryOption[] = [
  { value: 'Company', label: 'חברה', description: '', colorTheme: 'neutral' },
  { value: 'Employee', label: 'עובד', description: '', colorTheme: 'green' },
  { value: 'ISO', label: 'ISO', description: '', colorTheme: 'amber' }
];

const DEPARTMENT_FILTER: IResolvedSidebarFilter = {
  fieldInternalName: 'Department',
  label: 'מחלקה',
  controlType: 'checkboxList',
  allValuesLabel: 'הכל',
  valueOptions: [{ value: 'IT', documentCount: 3 }, { value: 'HR', documentCount: 2 }]
};

/** A sidebar group on the same column as the tiles (the overlapping configuration). */
const CATEGORY_SIDEBAR_FILTER: IResolvedSidebarFilter = {
  fieldInternalName: CATEGORY_FIELD,
  label: 'סוג',
  controlType: 'checkboxList',
  allValuesLabel: 'הכל',
  valueOptions: [{ value: 'Company', documentCount: 4 }, { value: 'Employee', documentCount: 5 }]
};

const SIDEBAR_FILTERS: IResolvedSidebarFilter[] = [CATEGORY_SIDEBAR_FILTER, DEPARTMENT_FILTER];

/** Wires the real filter-state hook to the tiles, sidebar and chips, as the web part does. */
const FilterHarness: React.FC = () => {
  const [filterState, filterActions] = useLibraryFilterState('modifiedDescending', CATEGORY_FIELD);
  return (
    <div>
      <CategoryFilterBar
        categoryOptions={CATEGORY_OPTIONS}
        documentCountByCategory={{}}
        totalDocumentCount={0}
        selectedCategoryValue={filterState.selectedCategoryValue}
        showAllCategoriesTile={true}
        isRightToLeft={true}
        displayLabels={DEFAULT_DISPLAY_LABELS}
        onSelectCategory={filterActions.selectCategory}
      />
      <div data-testid="sidebar">
        <FilterSidebar
          instanceId="test"
          sidebarFilters={SIDEBAR_FILTERS}
          categoryFieldInternalName={CATEGORY_FIELD}
          filterState={filterState}
          filterActions={filterActions}
          showMyAudienceToggle={false}
          showModifiedDateFilter={false}
          displayLabels={DEFAULT_DISPLAY_LABELS}
        />
      </div>
      <div data-testid="chips">
        <ActiveFilterChips
          filterState={filterState}
          filterActions={filterActions}
          categoryOptions={CATEGORY_OPTIONS}
          sidebarFilters={SIDEBAR_FILTERS}
          categoryFieldInternalName={CATEGORY_FIELD}
          displayLabels={DEFAULT_DISPLAY_LABELS}
        />
      </div>
    </div>
  );
};

describe('ActiveFilterChips', () => {
  let hostElement: HTMLDivElement;

  beforeEach(() => {
    hostElement = document.createElement('div');
    document.body.appendChild(hostElement);
    act(() => { ReactDom.render(<FilterHarness />, hostElement); });
  });

  afterEach(() => {
    ReactDom.unmountComponentAtNode(hostElement);
    hostElement.remove();
  });

  /** Clicks the category tile whose name matches the given label. */
  const clickTile = (tileLabel: string): void => {
    const tileButtons = Array.from(hostElement.querySelectorAll<HTMLButtonElement>('[data-category-tile]'));
    const tileButton = tileButtons.filter(button => button.textContent?.indexOf(tileLabel) !== -1)[0];
    act(() => { tileButton.click(); });
  };

  /** Finds the sidebar checkbox whose label contains the given value. */
  const findSidebarCheckbox = (valueText: string): HTMLInputElement => {
    const optionLabels = Array.from(hostElement.querySelectorAll('[data-testid="sidebar"] label'));
    const optionLabel = optionLabels.filter(label => label.textContent?.indexOf(valueText) !== -1)[0];
    return optionLabel.querySelector('input') as HTMLInputElement;
  };

  const clickSidebarCheckbox = (valueText: string): void => {
    const sidebarCheckbox = findSidebarCheckbox(valueText);
    act(() => { sidebarCheckbox.click(); });
  };

  const chipTexts = (): string[] =>
    Array.from(hostElement.querySelectorAll('[data-testid="chips"] span.activeChip')).map(chip => (chip.textContent || '').trim());

  const activeTileText = (): string =>
    hostElement.querySelector('[data-category-tile][aria-pressed="true"]')?.textContent || '';

  it('replaces the category chip when another tile is selected', () => {
    clickTile('חברה');
    expect(chipTexts()).toEqual([`${CATEGORY_CHIP_PREFIX}חברה`]);
    clickTile('עובד');
    expect(chipTexts()).toEqual([`${CATEGORY_CHIP_PREFIX}עובד`]);
    clickTile(DEFAULT_DISPLAY_LABELS.allCategoriesLabel);
    expect(chipTexts()).toEqual([]);
  });

  it('combines category and sidebar chips and keeps them in sync', () => {
    clickTile('ISO');
    clickSidebarCheckbox('IT');
    clickSidebarCheckbox('HR');
    expect(chipTexts()).toEqual([`${CATEGORY_CHIP_PREFIX}ISO`, 'IT', 'HR']);
    clickTile('חברה');
    clickSidebarCheckbox('IT');
    expect(chipTexts()).toEqual([`${CATEGORY_CHIP_PREFIX}חברה`, 'HR']);
  });

  it('removes the filter when a chip is dismissed', () => {
    clickTile('עובד');
    clickSidebarCheckbox('IT');
    const removeButtons = hostElement.querySelectorAll<HTMLButtonElement>('[data-testid="chips"] button');
    act(() => { removeButtons[0].click(); });
    expect(chipTexts()).toEqual(['IT']);
    expect(activeTileText()).toContain(DEFAULT_DISPLAY_LABELS.allCategoriesLabel);
  });

  it('shares one selection between the tiles and a sidebar group on the category column', () => {
    clickSidebarCheckbox('Company');
    expect(chipTexts()).toEqual([`${CATEGORY_CHIP_PREFIX}חברה`]);
    expect(activeTileText()).toContain('חברה');

    clickTile('עובד');
    expect(chipTexts()).toEqual([`${CATEGORY_CHIP_PREFIX}עובד`]);
    expect(findSidebarCheckbox('Company').checked).toBe(false);
    expect(findSidebarCheckbox('Employee').checked).toBe(true);

    clickSidebarCheckbox('Employee');
    expect(chipTexts()).toEqual([]);
    expect(activeTileText()).toContain(DEFAULT_DISPLAY_LABELS.allCategoriesLabel);
  });
});
