'use client';

import React, { useMemo, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { useMenuPermissionContext } from '@/context/MenuPermissionContext';
import { resolveActiveModuleContext } from '@/helpers/Menu';
import { useSubMenuOverflow } from '@/hooks/useSubMenuOverflow';
import TopbarSubMenuOverflow from './TopbarSubMenuOverflow';
import TopbarPageTitle from './TopbarPageTitle';

const PILL_GAP_PX = 2;
const RAIL_CHROME_PX = 12;

/**
 * TopbarSubMenuNav
 *
 * Displays the active sidebar module's permitted sub-menus inside the sticky topbar
 * as a single-row pilled rail. Dynamically fits as many pills as space allows via
 * Priority+ measurement, pins the active pill so it is never hidden in overflow,
 * and moves remaining items into a `••• +N` overflow popover.
 *
 * Falls back cleanly to `<TopbarPageTitle />` on top-level leaf routes (`/settings`)
 * and unmapped custom routes.
 */
export default function TopbarSubMenuNav() {
  const pathname = usePathname();
  const { filteredMenuItems, loading } = useMenuPermissionContext();

  const containerRef = useRef(null);
  const measureRef = useRef(null);

  const moduleContext = useMemo(
    () => resolveActiveModuleContext(filteredMenuItems, pathname),
    [filteredMenuItems, pathname]
  );

  const { activeGroup, activeItem, siblingItems } = moduleContext;
  const activeKey = activeItem?.key || null;

  const { visibleItems, overflowItems, promotedActive, isMeasured } = useSubMenuOverflow({
    items: siblingItems,
    activeKey,
    containerRef,
    measureRef,
    gap: PILL_GAP_PX,
    railChromeWidth: RAIL_CHROME_PX,
  });

  // Initial permission bootstrap skeleton (prevents layout jump on first load)
  if (loading && (!filteredMenuItems || filteredMenuItems.length === 0)) {
    return (
      <div
        className="topbar-submenu-nav d-none d-md-flex"
        aria-busy="true"
        aria-label="Loading module navigation"
      >
        <div className="topbar-submenu-rail is-loading">
          <span className="topbar-submenu-skeleton" style={{ width: '116px' }} />
          <span className="topbar-submenu-skeleton" style={{ width: '92px' }} />
          <span className="topbar-submenu-skeleton" style={{ width: '108px' }} />
        </div>
      </div>
    );
  }

  // Leaf routes (e.g. /settings) or unmapped custom routes fall back to compact title
  if (!siblingItems || siblingItems.length === 0) {
    return <TopbarPageTitle />;
  }

  const moduleLabel = activeGroup?.label || '';
  const mobileActiveLabel = activeItem?.label || siblingItems[0]?.label || moduleLabel;

  return (
    <>
      {/* Desktop & Tablet (>= 768px): Single-row Priority+ Pilled Sub-Menu Rail */}
      <nav
        ref={containerRef}
        className="topbar-submenu-nav d-none d-md-flex"
        aria-label={`${moduleLabel || 'Module'} sub-navigation`}
      >
        {/* Off-flow width measurement mirror (uses active bold weight for safe upper bound) */}
        <div ref={measureRef} className="topbar-submenu-measure" aria-hidden="true">
          {siblingItems.map((item) => (
            <span
              key={item.key}
              data-submenu-key={item.key}
              className="topbar-submenu-pill is-measure"
            >
              <span className="topbar-submenu-pill-label">{item.label}</span>
            </span>
          ))}
          <span
            data-submenu-overflow-measure="true"
            className="topbar-submenu-more-btn is-measure"
          >
            <span className="topbar-submenu-more-icon-placeholder" />
            <span className="topbar-submenu-more-count">+{Math.max(9, siblingItems.length)}</span>
          </span>
        </div>

        {/* Visible Pill Rail */}
        <div className={clsx('topbar-submenu-rail', { 'is-unmeasured': !isMeasured })}>
          {visibleItems.map((item) => {
            const isActive = item.key === activeKey;
            const isExternal = item.target === '_blank' || item.url?.startsWith('http');
            const pillClassName = clsx('topbar-submenu-pill', {
              'is-active': isActive,
              'is-promoted': isActive && promotedActive,
              disabled: item.isDisabled,
            });

            if (isExternal) {
              return (
                <a
                  key={item.key}
                  href={item.url ?? '#'}
                  target={item.target || '_blank'}
                  rel="noopener noreferrer"
                  className={pillClassName}
                  aria-current={isActive ? 'page' : undefined}
                  title={item.label}
                >
                  <span className="topbar-submenu-pill-label">{item.label}</span>
                  {item.badge && (
                    <span className={`topbar-submenu-pill-badge bg-${item.badge.variant}`}>
                      {item.badge.text}
                    </span>
                  )}
                </a>
              );
            }

            return (
              <Link
                key={item.key}
                href={item.url ?? '#'}
                prefetch={false}
                className={pillClassName}
                aria-current={isActive ? 'page' : undefined}
                title={item.label}
              >
                <span className="topbar-submenu-pill-label">{item.label}</span>
                {item.badge && (
                  <span className={`topbar-submenu-pill-badge bg-${item.badge.variant}`}>
                    {item.badge.text}
                  </span>
                )}
              </Link>
            );
          })}

          {overflowItems.length > 0 && (
            <TopbarSubMenuOverflow
              items={overflowItems}
              activeKey={activeKey}
              moduleLabel={moduleLabel}
              variant="more"
            />
          )}
        </div>
      </nav>

      {/* Mobile (< 768px): Compact Active-Pill Dropdown Switcher */}
      <div className="topbar-submenu-mobile d-flex d-md-none min-w-0">
        {siblingItems.length === 1 ? (
          <span className="topbar-submenu-mobile-static" title={mobileActiveLabel}>
            <span className="topbar-submenu-mobile-label">{mobileActiveLabel}</span>
          </span>
        ) : (
          <TopbarSubMenuOverflow
            items={siblingItems}
            activeKey={activeKey}
            activeLabel={mobileActiveLabel}
            moduleLabel={moduleLabel}
            variant="mobile"
          />
        )}
      </div>
    </>
  );
}
