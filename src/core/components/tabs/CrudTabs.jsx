'use client';

import React from 'react';
import { Card, CardBody, Nav } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import AppBadge from '@/components/ui/AppBadge';
import { usePermissionStore } from '@/context/PermissionsStore';
import { guideAnchor } from '@/guidance/anchor';
import { useTabNavigation } from '../../hooks/useTabNavigation';

/**
 * Universal Declarative Tab Engine: CrudTabs
 *
 * Designed for tabbed screens (Listing pages, Details pages, Multi-CRUD hubs).
 * - Synchronizes active tab with URL parameters non-destructively.
 * - Declarative RBAC permission evaluation per tab (auto-hides unauthorized tabs).
 * - Automatic redirect fallback if URL deep-links to an unauthorized or invalid tab.
 * - Dynamic badge count support (e.g. badge: (record) => record.items.length).
 * - Per-tab header action slots (buttons next to tabs) with automatic RBAC scoping.
 * - Lazy tab content mounting.
 *
 * @param {object} props
 * @param {Array<object>} props.tabs - Tab descriptors ({ key, label, icon, badge, permission, component, headerActions, actions })
 * @param {string} [props.tabKey='tab'] - Query parameter name in URL (e.g. ?tab=schedule)
 * @param {string} [props.defaultTab] - Optional explicit default tab
 * @param {object} [props.can={}] - User permissions object from useFeaturePermissions
 * @param {object} [props.record] - Entity record passed to tabs & badge functions
 * @param {Function} [props.reload] - Refetch/reload callback passed to tabs
 * @param {boolean} [props.cardWrapper=true] - Whether to wrap in Bootstrap Card container
 * @param {string} [props.cardClassName='border-0 shadow-sm mb-3'] - Wrapper card className
 * @param {string} [props.bodyClassName='p-3'] - Card body className
 * @param {React.ReactNode|Function} [props.headerActions] - Global action buttons for the tab bar header
 * @param {Function} [props.onTabChange] - Optional callback triggered on tab change
 * @param {Function} [props.children] - Optional custom render function: ({ activeTab, activeTabConfig, record, can }) => ReactNode
 */
export default function CrudTabs({
  tabs = [],
  tabKey = 'tab',
  defaultTab,
  can = {},
  record = null,
  reload,
  cardWrapper = true,
  cardClassName = 'border-0 shadow-sm mb-3',
  bodyClassName = 'p-3',
  headerActions,
  preserveParams,
  onTabChange,
  children,
}) {
  const { activeTab, setActiveTab, permittedTabs, activeTabConfig } = useTabNavigation({
    tabKey,
    tabs,
    can,
    record,
    defaultTab,
    preserveParams,
    onTabChange,
  });

  const permissionStore = usePermissionStore();

  // If no tabs are accessible to this user, render nothing or empty state
  if (!permittedTabs || permittedTabs.length === 0) {
    return null;
  }

  // Resolve scoped permission map for active tab (uses separate feature if declared, else inherits parent can)
  const activeFeatureKey = activeTabConfig?.feature || activeTabConfig?.config?.featureName;
  const activeTabCan =
    activeFeatureKey && permissionStore
      ? permissionStore.getModuleCan(activeFeatureKey)
      : can;

  // Evaluate dynamic tab badge
  const resolveBadge = (tab) => {
    if (tab.badge === undefined || tab.badge === null) return null;
    if (typeof tab.badge === 'function') return tab.badge(record);
    return tab.badge;
  };

  // Resolve dynamic tab badge variant (theme-aware)
  const resolveBadgeVariant = (tab, isActive) => {
    if (tab.badgeVariant) {
      if (typeof tab.badgeVariant === 'function') return tab.badgeVariant(record, isActive);
      return tab.badgeVariant;
    }
    return isActive ? 'primary' : 'secondary';
  };

  // Resolve Declarative Tab Actions (tab.actions)
  const tabDeclarativeActions =
    Array.isArray(activeTabConfig?.actions) && activeTabConfig.actions.length > 0
      ? activeTabConfig.actions
          .filter((action) => {
            if (!action) return false;
            if (action.permission && activeTabCan[action.permission] === false) return false;
            if (typeof action.visibleWhen === 'function' && !action.visibleWhen(record)) return false;
            if (typeof action.visible === 'function' && !action.visible({ record, can: activeTabCan })) return false;
            if (action.visible === false) return false;
            if (action.recordKey && record?.[action.recordKey] === false) return false;
            return true;
          })
          .map((action, idx) => {
            if (React.isValidElement(action)) return action;
            const key = typeof action === 'string' ? action : action.key || idx;
            const label = typeof action === 'string' ? action : action.label || action.key;
            const variant = action.variant || 'primary';
            const icon = action.icon;
            const onClick = () => action.onClick?.({ record, can: activeTabCan, reload, activeTab });

            return (
              <AppButton
                key={key}
                variant={variant}
                size={action.size || 'sm'}
                icon={icon}
                onClick={onClick}
                disabled={action.disabled}
              >
                {label}
              </AppButton>
            );
          })
      : null;

  // Resolve Header Actions Slot (combines tab-specific actions, declarative actions, and global header actions)
  const tabSpecificActions =
    typeof activeTabConfig?.headerActions === 'function'
      ? activeTabConfig.headerActions({ record, can: activeTabCan, tabCan: activeTabCan, parentCan: can, reload, activeTab })
      : activeTabConfig?.headerActions;

  const globalActions =
    typeof headerActions === 'function'
      ? headerActions({ record, can: activeTabCan, tabCan: activeTabCan, parentCan: can, reload, activeTab })
      : headerActions;

  const resolvedHeaderActions = tabSpecificActions || tabDeclarativeActions || globalActions;

  // Tab Navigation Bar
  const tabBar = (
    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 border-bottom px-2 px-sm-3 pt-2">
      <Nav variant="tabs" className="border-bottom-0 custom-card-tabs flex-grow-1 flex-nowrap min-w-0">
        {permittedTabs.map((tab) => {
          const isActive = tab.key === activeTab;
          const badgeValue = resolveBadge(tab);

          return (
            <Nav.Item key={tab.key} className="flex-shrink-0">
              <Nav.Link
                eventKey={tab.key}
                active={isActive}
                {...(tab.guideAnchor ? guideAnchor(tab.guideAnchor) : {})}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab(tab.key);
                }}
                className={`custom-tab-link d-inline-flex align-items-center gap-2 px-3 py-2 fs-13 fw-semibold border-0 text-nowrap ${
                  isActive ? 'active text-primary border-bottom border-primary border-2' : 'text-muted'
                }`}
                style={{ cursor: 'pointer', background: 'transparent' }}
              >
                {tab.icon && (
                  <IconifyIcon
                    icon={tab.icon}
                    className={`fs-16 ${isActive ? 'text-primary' : 'text-muted'}`}
                  />
                )}
                <span>{tab.label}</span>
                {badgeValue !== null && badgeValue !== undefined && badgeValue !== '' && (
                  React.isValidElement(badgeValue) ? (
                    badgeValue
                  ) : (
                    <AppBadge
                      variant={resolveBadgeVariant(tab, isActive)}
                      size="sm"
                      pill
                      className="ms-1 font-monospace"
                    >
                      {badgeValue}
                    </AppBadge>
                  )
                )}
              </Nav.Link>
            </Nav.Item>
          );
        })}
      </Nav>

      {/* Optional Right-Aligned Actions Slot */}
      {resolvedHeaderActions && (
        <div className="d-flex align-items-center gap-2 py-1 mb-1">
          {resolvedHeaderActions}
        </div>
      )}
    </div>
  );

  // Content Pane
  const renderContent = () => {
    if (typeof children === 'function') {
      return children({
        activeTab,
        activeTabConfig,
        permittedTabs,
        record,
        can,
        reload,
        setActiveTab,
      });
    }

    if (!activeTabConfig) return null;

    const ActiveComponent = activeTabConfig.component;
    if (!ActiveComponent) return null;

    if (React.isValidElement(ActiveComponent)) {
      return ActiveComponent;
    }

    const isComponentType =
      typeof ActiveComponent === 'function' ||
      (typeof ActiveComponent === 'object' && ActiveComponent !== null && Boolean(ActiveComponent.$$typeof));

    if (isComponentType) {
      return (
        <ActiveComponent
          isTab
          record={record}
          can={activeTabCan}
          tabCan={activeTabCan}
          parentCan={can}
          reload={reload}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      );
    }

    return null;
  };

  if (cardWrapper) {
    return (
      <Card className={cardClassName}>
        {tabBar}
        <CardBody className={bodyClassName}>{renderContent()}</CardBody>
      </Card>
    );
  }

  return (
    <div className="crud-tabs-container">
      {tabBar}
      <div className={bodyClassName}>{renderContent()}</div>
    </div>
  );
}
