'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { MENU_ITEMS } from '@/assets/data/menu-items';
import { getMenuItemFromURL, findMenuItem } from '@/helpers/Menu';

import GuideButton from '@/guidance/components/GuideButton';

/**
 * Format kebab-case or underscore slugs into human-readable Title Case
 */
const formatSlug = (slug = '') => {
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
};

/**
 * TopbarPageTitle
 *
 * Displays the current module and page title in the sticky topbar.
 * Automatically resolves the title from MENU_ITEMS based on the active URL route,
 * with real-time override support if a page emits custom title updates.
 */
export default function TopbarPageTitle() {
  const pathname = usePathname();
  const [customTitle, setCustomTitle] = useState(null);

  // Clear custom title on route navigation
  useEffect(() => {
    setCustomTitle(null);
  }, [pathname]);

  // Listen for custom title updates from PageTitle or detail pages
  useEffect(() => {
    const handleTitleUpdate = (event) => {
      if (event?.detail?.title) {
        setCustomTitle(event.detail.title);
      } else if (event?.detail?.title === null) {
        setCustomTitle(null);
      }
    };

    window.addEventListener('page-title-update', handleTitleUpdate);
    return () => {
      window.removeEventListener('page-title-update', handleTitleUpdate);
    };
  }, []);

  // Compute breadcrumbs and title from route matching MENU_ITEMS
  const { parentLabel, routeTitle } = useMemo(() => {
    if (!pathname) return { parentLabel: null, routeTitle: '' };

    const matchedItem = getMenuItemFromURL(MENU_ITEMS, pathname);
    if (matchedItem) {
      let parent = null;
      if (matchedItem.parentKey) {
        parent = findMenuItem(MENU_ITEMS, matchedItem.parentKey);
      }
      return {
        parentLabel: parent?.label || null,
        routeTitle: matchedItem.label || '',
      };
    }

    // Fallback if route is not explicitly mapped in MENU_ITEMS
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) {
      return { parentLabel: null, routeTitle: 'Dashboard' };
    }

    if (segments.length === 1) {
      return { parentLabel: null, routeTitle: formatSlug(segments[0]) };
    }

    return {
      parentLabel: formatSlug(segments[0]),
      routeTitle: formatSlug(segments[segments.length - 1]),
    };
  }, [pathname]);

  const activeTitle = customTitle || routeTitle;

  if (!activeTitle) return null;

  return (
    <div className="d-none d-md-flex align-items-center gap-2 ms-2 min-w-0 flex-grow-1">
      {/* Category / Parent Module (Large screens & up to keep tablet titles legible) */}
      {parentLabel && (
        <>
          <span
            className="text-muted fs-13 d-none d-lg-inline text-truncate"
            style={{ maxWidth: '160px' }}
          >
            {parentLabel}
          </span>
          <IconifyIcon
            icon="solar:alt-arrow-right-linear"
            className="fs-12 text-muted d-none d-lg-inline opacity-50 flex-shrink-0"
          />
        </>
      )}

      {/* Active Page Title */}
      <span
        className="fw-semibold text-body-emphasis fs-13 fs-sm-14 text-truncate"
        style={{ maxWidth: 'min(450px, 100%)' }}
        title={activeTitle}
      >
        {activeTitle}
      </span>

      {/* Page Guide Button */}
      <GuideButton />
    </div>
  );
}
