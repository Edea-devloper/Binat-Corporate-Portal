import * as React from 'react';

/** Scroll availability and actions for a horizontally scrolling strip. */
export interface IHorizontalScrollControls {
  canScrollTowardStart: boolean;
  canScrollTowardEnd: boolean;
  scrollTowardStart: () => void;
  scrollTowardEnd: () => void;
}

/** Pixels of tolerance so sub-pixel rounding does not keep an arrow visible. */
const SCROLL_EDGE_TOLERANCE = 2;
/** Fraction of the visible width moved per arrow click. */
const SCROLL_STEP_RATIO = 0.8;

/**
 * Measures how far the element is scrolled from its inline start. In RTL, modern
 * browsers report scrollLeft as 0 at the start and negative values toward the end,
 * so the absolute value is the distance travelled in both directions.
 */
function measureScrollPosition(scrollElement: HTMLElement): { scrolledFromStart: number; remainingToEnd: number } {
  const scrolledFromStart = Math.abs(scrollElement.scrollLeft);
  const remainingToEnd = scrollElement.scrollWidth - scrollElement.clientWidth - scrolledFromStart;
  return { scrolledFromStart, remainingToEnd };
}

/**
 * Tracks whether a horizontally overflowing element can scroll in either direction
 * and offers smooth, direction-aware scrolling for the navigation arrow buttons.
 * Re-measures on scroll, on resize and whenever `contentSignature` changes.
 */
export function useHorizontalScrollControls(
  scrollElementRef: React.RefObject<HTMLElement>,
  isRightToLeft: boolean,
  contentSignature: string
): IHorizontalScrollControls {
  const [canScrollTowardStart, setCanScrollTowardStart] = React.useState(false);
  const [canScrollTowardEnd, setCanScrollTowardEnd] = React.useState(false);

  const updateScrollAvailability = React.useCallback(() => {
    const scrollElement = scrollElementRef.current;
    if (!scrollElement) return;
    const { scrolledFromStart, remainingToEnd } = measureScrollPosition(scrollElement);
    setCanScrollTowardStart(scrolledFromStart > SCROLL_EDGE_TOLERANCE);
    setCanScrollTowardEnd(remainingToEnd > SCROLL_EDGE_TOLERANCE);
  }, [scrollElementRef]);

  React.useEffect(() => {
    const scrollElement = scrollElementRef.current;
    if (!scrollElement) return undefined;
    updateScrollAvailability();
    scrollElement.addEventListener('scroll', updateScrollAvailability, { passive: true });
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScrollAvailability) : undefined;
    resizeObserver?.observe(scrollElement);
    window.addEventListener('resize', updateScrollAvailability);
    return () => {
      scrollElement.removeEventListener('scroll', updateScrollAvailability);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateScrollAvailability);
    };
  }, [scrollElementRef, updateScrollAvailability, contentSignature]);

  /** Scrolls by one step; positive steps move toward the inline end. */
  const scrollByStep = React.useCallback((stepDirection: 1 | -1) => {
    const scrollElement = scrollElementRef.current;
    if (!scrollElement) return;
    const physicalDirection = isRightToLeft ? -stepDirection : stepDirection;
    scrollElement.scrollBy({ left: physicalDirection * scrollElement.clientWidth * SCROLL_STEP_RATIO, behavior: 'smooth' });
  }, [scrollElementRef, isRightToLeft]);

  return {
    canScrollTowardStart,
    canScrollTowardEnd,
    scrollTowardStart: () => scrollByStep(-1),
    scrollTowardEnd: () => scrollByStep(1)
  };
}
