'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const DEFAULT_FALLBACK_ITEM_WIDTH = 120;
const MIN_SINGLE_PILL_BUDGET = 60;

/**
 * Priority+ layout solver for single-row navbar sub-menu pills.
 *
 * Guarantees:
 * 1. Fits as many pills as possible into `containerWidth` (respecting `gap`).
 * 2. When all pills fit, `overflowItems` is empty (no overflow trigger needed).
 * 3. When overflow occurs, reserves `overflowTriggerWidth + gap` for the `•••` button.
 * 4. Active-pill promotion: if `activeKey` would fall into `overflowItems`, promotes
 *    the active pill into the last visible slot (shrinking the leading prefix only as
 *    much as needed to stay strictly within budget) so the active page is always visible.
 */
export function computeVisibleSubMenus({
  items = [],
  itemWidths = {},
  containerWidth = 0,
  overflowTriggerWidth = 68,
  gap = 2,
  activeKey = null,
} = {}) {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      visibleItems: [],
      overflowItems: [],
      promotedActive: false,
      isMeasured: containerWidth > 0,
    };
  }

  // Before ResizeObserver/layout measurement runs (e.g. SSR or initial frame),
  // expose items without falsely hiding them behind overflow.
  if (!containerWidth || containerWidth <= 0) {
    return {
      visibleItems: items,
      overflowItems: [],
      promotedActive: false,
      isMeasured: false,
    };
  }

  const getWidth = (item) => {
    const measured = itemWidths?.[item.key];
    return typeof measured === 'number' && measured > 0 ? measured : DEFAULT_FALLBACK_ITEM_WIDTH;
  };

  // Step 1: Check whether every pill fits without needing an overflow button.
  let totalWidth = 0;
  for (let i = 0; i < items.length; i++) {
    totalWidth += getWidth(items[i]) + (i > 0 ? gap : 0);
  }

  if (totalWidth <= containerWidth) {
    return {
      visibleItems: items,
      overflowItems: [],
      promotedActive: false,
      isMeasured: true,
    };
  }

  // Step 2: Reserve space for the trailing overflow pill (`••• +N`).
  const availableForPills = Math.max(0, containerWidth - overflowTriggerWidth - gap);

  let naturalVisibleCount = 0;
  let usedWidth = 0;
  for (let i = 0; i < items.length; i++) {
    const itemWidth = getWidth(items[i]);
    const nextWidth = usedWidth + (naturalVisibleCount > 0 ? gap : 0) + itemWidth;
    if (nextWidth <= availableForPills) {
      usedWidth = nextWidth;
      naturalVisibleCount += 1;
    } else {
      break;
    }
  }

  const activeIndex = activeKey ? items.findIndex((item) => item.key === activeKey) : -1;

  // Step 3: Active pill is absent or already within the visible prefix.
  if (activeIndex === -1 || activeIndex < naturalVisibleCount) {
    if (naturalVisibleCount === 0 && availableForPills >= MIN_SINGLE_PILL_BUDGET) {
      return {
        visibleItems: [items[0]],
        overflowItems: items.slice(1),
        promotedActive: false,
        isMeasured: true,
      };
    }

    return {
      visibleItems: items.slice(0, naturalVisibleCount),
      overflowItems: items.slice(naturalVisibleCount),
      promotedActive: false,
      isMeasured: true,
    };
  }

  // Step 4: Active pill is in the overflow zone — promote it into the last visible slot
  // while keeping the total width strictly within `availableForPills`.
  const activeItem = items[activeIndex];
  const activeWidth = getWidth(activeItem);

  if (activeWidth > availableForPills && availableForPills < MIN_SINGLE_PILL_BUDGET) {
    return {
      visibleItems: [],
      overflowItems: items,
      promotedActive: false,
      isMeasured: true,
    };
  }

  const prefixBudget = Math.max(0, availableForPills - activeWidth - gap);
  const prefixItems = [];
  let prefixUsed = 0;

  for (let i = 0; i < items.length; i++) {
    if (i === activeIndex) continue;
    const w = getWidth(items[i]);
    const nextUsed = prefixUsed + (prefixItems.length > 0 ? gap : 0) + w;
    if (nextUsed <= prefixBudget) {
      prefixItems.push(items[i]);
      prefixUsed = nextUsed;
    } else {
      break;
    }
  }

  const visibleItems = [...prefixItems, activeItem];
  const visibleKeys = new Set(visibleItems.map((item) => item.key));
  const overflowItems = items.filter((item) => !visibleKeys.has(item.key));

  return {
    visibleItems,
    overflowItems,
    promotedActive: true,
    isMeasured: true,
  };
}

const shallowEqualNumberMap = (a, b) => {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (a[key] !== b[key]) return false;
  }
  return true;
};

/**
 * React hook that measures container and pill widths via ResizeObserver + a hidden
 * measurement strip, returning the Priority+ visible and overflow sub-menu lists.
 */
export function useSubMenuOverflow({
  items = [],
  activeKey = null,
  containerRef,
  measureRef,
  gap = 2,
  railChromeWidth = 10,
  defaultOverflowTriggerWidth = 68,
}) {
  const [containerWidth, setContainerWidth] = useState(0);
  const [itemWidths, setItemWidths] = useState({});
  const [overflowTriggerWidth, setOverflowTriggerWidth] = useState(defaultOverflowTriggerWidth);

  const itemsSignature = useMemo(
    () => items.map((item) => `${item.key}:${item.label}`).join('|'),
    [items]
  );

  const measureAll = useCallback(() => {
    const containerEl = containerRef?.current;
    if (containerEl) {
      const nextContainerWidth = Math.max(
        0,
        Math.floor(containerEl.getBoundingClientRect().width) - railChromeWidth
      );
      setContainerWidth((prev) => (prev === nextContainerWidth ? prev : nextContainerWidth));
    }

    const measureEl = measureRef?.current;
    if (measureEl) {
      const nextWidths = {};
      const nodes = measureEl.querySelectorAll('[data-submenu-key]');
      nodes.forEach((node) => {
        const key = node.getAttribute('data-submenu-key');
        if (key) {
          // +1px ceil margin avoids subpixel rounding clipping
          nextWidths[key] = Math.ceil(node.getBoundingClientRect().width);
        }
      });

      setItemWidths((prev) => (shallowEqualNumberMap(prev, nextWidths) ? prev : nextWidths));

      const overflowMeasureNode = measureEl.querySelector('[data-submenu-overflow-measure]');
      if (overflowMeasureNode) {
        const measuredOverflow = Math.ceil(overflowMeasureNode.getBoundingClientRect().width);
        if (measuredOverflow > 0) {
          setOverflowTriggerWidth((prev) => (prev === measuredOverflow ? prev : measuredOverflow));
        }
      }
    }
  }, [containerRef, measureRef, railChromeWidth]);

  // Measure synchronously on client mount and whenever items change
  useIsomorphicLayoutEffect(() => {
    measureAll();
  }, [measureAll, itemsSignature]);

  // Observe container resize (window resize, sidebar default <-> condensed toggle)
  useEffect(() => {
    const containerEl = containerRef?.current;
    if (!containerEl) return undefined;

    let rafId = null;
    const scheduleMeasure = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        measureAll();
      });
    };

    let observer = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleMeasure);
      observer.observe(containerEl);
    }

    window.addEventListener('resize', scheduleMeasure);

    // Re-measure once web fonts finish loading so Figtree glyph widths are exact
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(scheduleMeasure).catch(() => {});
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [containerRef, measureAll]);

  return useMemo(
    () =>
      computeVisibleSubMenus({
        items,
        itemWidths,
        containerWidth,
        overflowTriggerWidth,
        gap,
        activeKey,
      }),
    [items, itemWidths, containerWidth, overflowTriggerWidth, gap, activeKey]
  );
}
