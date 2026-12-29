import * as React from 'react';
import styles from '../ProcedureDocuments.module.scss';
import { DEFAULT_CATEGORY_ICON_CLASS } from '../../constants/defaultSettings';
import { IDisplayLabels } from '../../models/IDisplayLabels';
import { IResolvedCategoryOption } from '../../models/ILibraryFilterState';
import { useHorizontalScrollControls } from '../hooks/useHorizontalScrollControls';
import { CategoryTile } from './CategoryTile';

export interface ICategoryFilterBarProps {
  categoryOptions: IResolvedCategoryOption[];
  documentCountByCategory: Record<string, number>;
  totalDocumentCount: number;
  selectedCategoryValue: string;
  showAllCategoriesTile: boolean;
  isRightToLeft: boolean;
  displayLabels: IDisplayLabels;
  onSelectCategory: (categoryValue: string) => void;
}

/** Keyboard keys that move focus between tiles, resolved for the text direction. */
function getFocusStepForKey(pressedKey: string, isRightToLeft: boolean): number {
  if (pressedKey === 'ArrowRight') return isRightToLeft ? -1 : 1;
  if (pressedKey === 'ArrowLeft') return isRightToLeft ? 1 : -1;
  return 0;
}

/**
 * Moves focus between tiles with the arrow, Home and End keys and scrolls the
 * focused tile into view, so keyboard users can reach tiles hidden by overflow.
 */
function moveFocusBetweenTiles(keyboardEvent: React.KeyboardEvent<HTMLButtonElement>, isRightToLeft: boolean): void {
  const tileButtons = Array.from(keyboardEvent.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[data-category-tile]') || []);
  const currentTileIndex = tileButtons.indexOf(keyboardEvent.currentTarget);
  let targetTileIndex = currentTileIndex + getFocusStepForKey(keyboardEvent.key, isRightToLeft);
  if (keyboardEvent.key === 'Home') targetTileIndex = 0;
  if (keyboardEvent.key === 'End') targetTileIndex = tileButtons.length - 1;
  if (targetTileIndex === currentTileIndex || targetTileIndex < 0 || targetTileIndex >= tileButtons.length) return;

  keyboardEvent.preventDefault();
  tileButtons[targetTileIndex].focus();
  tileButtons[targetTileIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
}

/** Round arrow button shown at either edge while more tiles are available in that direction. */
const ScrollArrowButton: React.FC<{ isStartEdge: boolean; isRightToLeft: boolean; ariaLabel: string; onClick: () => void }> = ({ isStartEdge, isRightToLeft, ariaLabel, onClick }) => {
  const pointsRight = isStartEdge === isRightToLeft;
  return (
    <button
      type="button"
      className={`${styles.categoryScrollButton} ${isStartEdge ? styles.categoryScrollButtonStart : styles.categoryScrollButtonEnd}`}
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={onClick}
    >
      <i className={`fa-solid ${pointsRight ? 'fa-chevron-right' : 'fa-chevron-left'}`} aria-hidden="true" />
    </button>
  );
};

/**
 * Horizontal strip of category tiles generated from configuration. Any number of
 * tiles is supported: when they overflow, the strip scrolls smoothly (RTL aware)
 * and arrow buttons appear at the edges that have hidden tiles.
 */
export const CategoryFilterBar: React.FC<ICategoryFilterBarProps> = (barProps) => {
  const { categoryOptions, displayLabels, isRightToLeft } = barProps;
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const contentSignature = `${categoryOptions.length}|${barProps.showAllCategoriesTile}`;
  const scrollControls = useHorizontalScrollControls(scrollerRef, isRightToLeft, contentSignature);
  const handleTileKeyDown = (keyboardEvent: React.KeyboardEvent<HTMLButtonElement>): void => moveFocusBetweenTiles(keyboardEvent, isRightToLeft);

  return (
    <section className={styles.categoryBar} aria-label={displayLabels.categoryBarAriaLabel}>
      {scrollControls.canScrollTowardStart && (
        <ScrollArrowButton isStartEdge isRightToLeft={isRightToLeft} ariaLabel={displayLabels.scrollCategoriesBackwardLabel} onClick={scrollControls.scrollTowardStart} />
      )}
      <div className={styles.categoryScroller} ref={scrollerRef}>
        {barProps.showAllCategoriesTile && (
          <CategoryTile
            categoryValue=""
            label={displayLabels.allCategoriesLabel}
            description={displayLabels.allCategoriesDescription}
            iconClass="fa-solid fa-layer-group"
            colorTheme="brand"
            documentCount={barProps.totalDocumentCount}
            isActive={barProps.selectedCategoryValue === ''}
            onSelect={barProps.onSelectCategory}
            onKeyboardNavigate={handleTileKeyDown}
          />
        )}
        {categoryOptions.map(categoryOption => (
          <CategoryTile
            key={categoryOption.value}
            categoryValue={categoryOption.value}
            label={categoryOption.label}
            description={categoryOption.description}
            iconClass={categoryOption.iconClass || DEFAULT_CATEGORY_ICON_CLASS}
            colorTheme={categoryOption.colorTheme}
            documentCount={barProps.documentCountByCategory[categoryOption.value] || 0}
            isActive={barProps.selectedCategoryValue === categoryOption.value}
            onSelect={barProps.onSelectCategory}
            onKeyboardNavigate={handleTileKeyDown}
          />
        ))}
      </div>
      {scrollControls.canScrollTowardEnd && (
        <ScrollArrowButton isStartEdge={false} isRightToLeft={isRightToLeft} ariaLabel={displayLabels.scrollCategoriesForwardLabel} onClick={scrollControls.scrollTowardEnd} />
      )}
    </section>
  );
};
