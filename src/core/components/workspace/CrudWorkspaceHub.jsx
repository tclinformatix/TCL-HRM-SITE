'use client';

import React, {
  startTransition,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Card, CardBody, Col, Nav, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import PageTitle from '@/components/ui/PageTitle';
import AppBadge from '@/components/ui/AppBadge';
import LoadingComponent from '@/components/ui/LoadingComponent';
import AccessDeniedView from '@/components/guards/AccessDeniedView';
import FilterContainer from '@/components/ui/FilterContainer';
import GlobalDropdown from '@/components/form/GlobalDropdown';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { guideAnchor } from '@/guidance/anchor';
import { useCompanySolver } from '../../hooks/useCompanySolver';
import useUrlFilter from '../../hooks/useUrlFilter';
import { readEventValue } from '../../utils/handleFormError';
import KpiStrip from '../ui/KpiStrip';
import { WorkspaceProvider } from './WorkspaceContext';
import {
  DEFAULT_CLEAR_ON_TAB_CHANGE,
  buildFeatureCanMap,
  buildWorkspaceTabUrl,
  collectWorkspaceFeatureConfig,
  filterPermittedWorkspaceTabs,
  normalizeWorkspaceTabs,
  resolveWorkspaceTabState,
  toUiPermissions,
} from './workspaceHelpers';

/**
 * Universal Architecture E Multi-Tab & Hierarchical Workspace Hub (`CrudWorkspaceHub`).
 *
 * Replaces ad-hoc hub pages with one unified shell providing:
 * - Combined multi-feature RBAC via a single `useBulkPagePermissions` call
 * - Shared company/project/entity scope via `WorkspaceProvider` + `useWorkspaceScope()`
 * - 1-level (`?tab=`) and 2-level (`?tab=&sub_tab=`) URL-synced navigation with auto-fallback
 * - Stable tab component rendering (zero React tab remount bugs on filter/company changes)
 * - Optional KPI strip (`stats`), scope filter bar (`companyScope` + `scopeBarExtra`),
 *   and `beforeTabs` / `afterTabs` / `header` slots.
 */
export default function CrudWorkspaceHub({
  // Header & Identity
  config = null,
  title,
  subName,
  titleActions = null,
  header = null,
  guideId,

  // Multi-feature RBAC
  features = null,
  skipPermissions = false,
  accessDeniedTitle,

  // Tabs (1-level or 2-level via `tab.subTabs`)
  tabs = [],
  tabKey = 'tab',
  subTabKey = 'sub_tab',
  defaultTab = '',
  defaultSubTab = '',
  preserveParams = null,
  clearOnTabChange = DEFAULT_CLEAR_ON_TAB_CHANGE,
  onTabChange,
  onSubTabChange,

  // Shared Scopes
  companyScope = false,
  projectCode = '',
  record = null,
  initialScope = null,
  reload = null,

  // Slots & Layout
  stats = null,
  scopeBarExtra = null,
  beforeTabs = null,
  afterTabs = null,
  headerActions = null,
  cardWrapper = true,
  cardClassName = 'border-0 shadow-sm mb-3',
  bodyClassName = 'p-3',
  subTabsVariant = 'pills',
  loading = false,
  loadingMessage = 'Checking permissions...',
  children,
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const tabsIdPrefix = useId();
  const getTabId = useCallback((key) => `${tabsIdPrefix}-tab-${key}`, [tabsIdPrefix]);
  const getPanelId = useCallback((key) => `${tabsIdPrefix}-panel-${key}`, [tabsIdPrefix]);

  const resolvedTitle = title !== undefined ? title : config?.title || '';
  const resolvedSubName = subName !== undefined ? subName : config?.subName || '';
  const resolvedGuideId = guideId || config?.guideId || config?.featureName;

  // 1. Normalize Tabs & Collect Combined Multi-Feature RBAC Config
  const normalizedTabs = useMemo(() => normalizeWorkspaceTabs(tabs), [tabs]);

  const featuresConfig = useMemo(
    () =>
      skipPermissions
        ? {}
        : collectWorkspaceFeatureConfig(normalizedTabs, { config, features }),
    [skipPermissions, normalizedTabs, config, features]
  );

  const hasDeclaredFeatures = Object.keys(featuresConfig).length > 0;

  const {
    permissions: rawPermissions,
    loading: bulkPermissionsLoading,
    isSuperUser,
  } = useBulkPagePermissions(hasDeclaredFeatures ? featuresConfig : null);

  const permissionsLoading = hasDeclaredFeatures && bulkPermissionsLoading;

  const canByFeature = useMemo(
    () => buildFeatureCanMap(rawPermissions, featuresConfig, { isSuperUser }),
    [rawPermissions, featuresConfig, isSuperUser]
  );

  const parentCan = useMemo(() => {
    if (!hasDeclaredFeatures) {
      return { view: true, create: true, update: true, delete: true };
    }
    if (config?.featureName && canByFeature[config.featureName]) {
      return canByFeature[config.featureName];
    }
    const anyView = Object.values(canByFeature).some((c) => Boolean(c?.view));
    return { view: anyView };
  }, [hasDeclaredFeatures, config?.featureName, canByFeature]);

  // 2. Custom Scope State + Refresh Counter
  const [extraScope, setExtraScope] = useState(() =>
    initialScope && typeof initialScope === 'object' ? { ...initialScope } : {}
  );
  const [refreshKey, setRefreshKey] = useState(0);
  const tabListRef = useRef(null);
  const [tabScroll, setTabScroll] = useState({ canScrollLeft: false, canScrollRight: false });

  const updateTabScroll = useCallback(() => {
    const el = tabListRef.current;
    if (!el) return;
    const canScrollLeft = el.scrollLeft > 2;
    const canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setTabScroll((prev) =>
      prev.canScrollLeft === canScrollLeft && prev.canScrollRight === canScrollRight
        ? prev
        : { canScrollLeft, canScrollRight }
    );
  }, []);

  const scrollTabs = useCallback((direction) => {
    const el = tabListRef.current;
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientWidth * 0.65));
    if (typeof el.scrollBy === 'function') {
      el.scrollBy({ left: direction * step, behavior: 'smooth' });
    } else {
      el.scrollLeft += direction * step;
    }
  }, []);

  const setScopeValue = useCallback(
    (key, value, { syncUrl = false } = {}) => {
      setExtraScope((prev) => ({ ...prev, [key]: value }));
      if (syncUrl) {
        patchUrl({ [key]: value ?? '' });
      }
    },
    [patchUrl]
  );

  const triggerRefresh = useCallback(async () => {
    setRefreshKey((k) => k + 1);
    if (typeof reload === 'function') {
      await reload();
    }
  }, [reload]);

  // 3. Evaluate Permitted 1- & 2-Level Tabs
  const prelimScope = useMemo(
    () => ({
      projectCode,
      record,
      ...extraScope,
    }),
    [projectCode, record, extraScope]
  );

  const permittedTabs = useMemo(
    () =>
      filterPermittedWorkspaceTabs(normalizedTabs, {
        can: parentCan,
        canByFeature,
        scope: prelimScope,
      }),
    [normalizedTabs, parentCan, canByFeature, prelimScope]
  );

  const hasAnyAccess = useMemo(() => {
    if (!hasDeclaredFeatures) return true;
    if (normalizedTabs.length > 0) return permittedTabs.length > 0;
    return Boolean(parentCan?.view);
  }, [hasDeclaredFeatures, normalizedTabs.length, permittedTabs.length, parentCan]);

  // 4. Optional Shared Company Scope (Autonomous via useCompanySolver)
  const companyCfg = useMemo(() => {
    if (!companyScope) return null;
    return companyScope === true ? {} : companyScope;
  }, [companyScope]);

  const companyUrlKey = companyCfg?.urlKey || 'company';
  const companyRequired = companyCfg ? companyCfg.required !== false : false;
  const showCompanySelector = companyCfg ? companyCfg.showSelector !== false : false;

  const {
    companies,
    companyId,
    selectedCompany,
    loading: companiesLoading,
    handleCompanyChange: solverCompanyChange,
  } = useCompanySolver({
    utilsApi: companyCfg?.utilsApi,
    companies: companyCfg?.companies,
    companyId: companyCfg?.companyId,
    urlKey: companyUrlKey,
    autoSelectFirst: companyCfg?.autoSelectFirst !== false,
    autoSelectSingle: companyCfg?.autoSelectSingle !== false,
    syncUrl: companyCfg?.syncUrl !== false,
    enabled: Boolean(companyCfg && !permissionsLoading && hasAnyAccess),
    onCompanySelected: companyCfg?.onCompanySelected,
  });

  const setCompanyId = useCallback(
    (nextVal) => {
      const resolved = readEventValue(nextVal);
      solverCompanyChange(resolved);
      const toClear = Array.isArray(companyCfg?.clearParamsOnChange)
        ? companyCfg.clearParamsOnChange
        : DEFAULT_CLEAR_ON_TAB_CHANGE;
      if (companyCfg?.syncUrl !== false && toClear.length > 0) {
        const legacyKeys = companyUrlKey === 'company' ? ['company_id'] : [];
        patchUrl({ [companyUrlKey]: resolved || '' }, [...legacyKeys, ...toClear]);
      }
      companyCfg?.onChange?.(resolved);
    },
    [solverCompanyChange, companyCfg, companyUrlKey, patchUrl]
  );

  // 5. Resolve 1- & 2-Level URL Tab State
  const urlTab = searchParams?.get?.(tabKey) || '';
  const urlSubTab = searchParams?.get?.(subTabKey) || '';

  const {
    activeTab,
    activeTabConfig,
    activeSubTab,
    activeSubTabConfig,
    activeLeafConfig,
    permittedSubTabs,
    needsTabRedirect,
    needsSubTabRedirect,
  } = useMemo(
    () =>
      resolveWorkspaceTabState({
        permittedTabs,
        urlTab,
        urlSubTab,
        defaultTab,
        defaultSubTab,
      }),
    [permittedTabs, urlTab, urlSubTab, defaultTab, defaultSubTab]
  );

  const effectivePreserveParams = useMemo(() => {
    if (Array.isArray(preserveParams)) return preserveParams;
    const keys = [companyUrlKey, 'company', 'company_id'];
    if (projectCode) keys.push('project', 'project_code');
    return Array.from(new Set(keys));
  }, [preserveParams, companyUrlKey, projectCode]);

  const getCurrentSearch = useCallback(() => {
    if (typeof window !== 'undefined') return window.location.search;
    return searchParams ? searchParams.toString() : '';
  }, [searchParams]);

  const navigateTab = useCallback(
    (nextTabKey, { subTab, params, clearParams } = {}) => {
      const targetTab = permittedTabs.find((t) => t.key === nextTabKey);
      if (!targetTab) return;

      if (targetTab.external && targetTab.href) {
        const q = companyId ? `?${companyUrlKey}=${encodeURIComponent(companyId)}` : '';
        router.push(`${targetTab.href}${q}`);
        return;
      }

      const resolvedNextSub =
        subTab !== undefined
          ? subTab
          : targetTab.subTabs?.length > 0
            ? targetTab.defaultSubTab || targetTab.subTabs[0]?.key || ''
            : '';

      const nextUrl = buildWorkspaceTabUrl({
        pathname,
        currentSearch: getCurrentSearch(),
        tabKey,
        subTabKey,
        nextTab: nextTabKey,
        nextSubTab: resolvedNextSub,
        preserveParams: effectivePreserveParams,
        clearParams: clearParams ?? clearOnTabChange,
        extraParams: params,
      });

      const prevTab = activeTab;
      startTransition(() => {
        router.replace(nextUrl, { scroll: false });
      });
      if (nextTabKey !== prevTab) {
        onTabChange?.(nextTabKey, prevTab);
      }
      if (resolvedNextSub && resolvedNextSub !== activeSubTab) {
        onSubTabChange?.(resolvedNextSub, activeSubTab, nextTabKey);
      }
    },
    [
      permittedTabs,
      companyId,
      companyUrlKey,
      router,
      pathname,
      getCurrentSearch,
      tabKey,
      subTabKey,
      effectivePreserveParams,
      clearOnTabChange,
      activeTab,
      activeSubTab,
      onTabChange,
      onSubTabChange,
    ]
  );

  const setActiveTab = useCallback(
    (nextTabKey, opts) => {
      if (!nextTabKey) return;
      navigateTab(nextTabKey, opts);
    },
    [navigateTab]
  );

  const setActiveSubTab = useCallback(
    (nextSubKey, { params, clearParams } = {}) => {
      if (!nextSubKey || !activeTab) return;
      if (!permittedSubTabs.some((s) => s.key === nextSubKey)) return;

      const nextUrl = buildWorkspaceTabUrl({
        pathname,
        currentSearch: getCurrentSearch(),
        tabKey,
        subTabKey,
        nextTab: activeTab,
        nextSubTab: nextSubKey,
        preserveParams: effectivePreserveParams,
        clearParams: clearParams ?? clearOnTabChange,
        extraParams: params,
      });

      const prevSub = activeSubTab;
      startTransition(() => {
        router.replace(nextUrl, { scroll: false });
      });
      if (nextSubKey !== prevSub) {
        onSubTabChange?.(nextSubKey, prevSub, activeTab);
      }
    },
    [
      activeTab,
      permittedSubTabs,
      pathname,
      getCurrentSearch,
      tabKey,
      subTabKey,
      effectivePreserveParams,
      clearOnTabChange,
      activeSubTab,
      router,
      onSubTabChange,
    ]
  );

  // Security & typo auto-redirect for invalid/forbidden URL tab or sub_tab
  useEffect(() => {
    if (permissionsLoading || !hasAnyAccess) return;
    if (!needsTabRedirect && !needsSubTabRedirect) return;

    const nextUrl = buildWorkspaceTabUrl({
      pathname,
      currentSearch: getCurrentSearch(),
      tabKey,
      subTabKey,
      nextTab: activeTab,
      nextSubTab: permittedSubTabs.length > 0 ? activeSubTab : '',
      preserveParams: effectivePreserveParams,
    });

    startTransition(() => {
      router.replace(nextUrl, { scroll: false });
    });
  }, [
    permissionsLoading,
    hasAnyAccess,
    needsTabRedirect,
    needsSubTabRedirect,
    pathname,
    getCurrentSearch,
    tabKey,
    subTabKey,
    activeTab,
    activeSubTab,
    permittedSubTabs.length,
    effectivePreserveParams,
    router,
  ]);

  // Keep primary tab scroll cues synced with container/content size and scroll position
  useEffect(() => {
    const el = tabListRef.current;
    if (!el) return undefined;

    updateTabScroll();
    el.addEventListener('scroll', updateTabScroll, { passive: true });
    window.addEventListener('resize', updateTabScroll);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateTabScroll);
      observer.observe(el);
    }

    return () => {
      el.removeEventListener('scroll', updateTabScroll);
      window.removeEventListener('resize', updateTabScroll);
      observer?.disconnect();
    };
  }, [permittedTabs.length, permissionsLoading, updateTabScroll]);

  // Auto-scroll active primary tab fully into view so deep links / narrow screens never clip it
  useEffect(() => {
    const el = tabListRef.current;
    if (!el || !activeTab) return;
    const activeEl = el.querySelector('[role="tab"][aria-selected="true"]');
    activeEl?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    updateTabScroll();
  }, [activeTab, permittedTabs.length, updateTabScroll]);

  // 6. Active Feature Scoped `can` + Workspace Context Value
  const activeFeatureKey =
    activeSubTabConfig?.feature || activeTabConfig?.feature || config?.featureName || null;

  const activeCan = useMemo(() => {
    if (activeFeatureKey && canByFeature[activeFeatureKey]) {
      return canByFeature[activeFeatureKey];
    }
    return parentCan;
  }, [activeFeatureKey, canByFeature, parentCan]);

  const activeUiPermissions = useMemo(
    () => toUiPermissions(activeCan, { isSuperUser }),
    [activeCan, isSuperUser]
  );

  const workspaceCtx = useMemo(
    () => ({
      // Company & entity scope
      companyId,
      company: companyId,
      companies,
      selectedCompany,
      companiesLoading,
      setCompanyId,
      projectCode,
      record,
      scope: {
        companyId,
        projectCode,
        record,
        ...extraScope,
      },
      setScopeValue,
      patchScopeUrl: patchUrl,

      // Navigation
      activeTab,
      activeSubTab,
      activeTabConfig,
      activeSubTabConfig,
      activeLeafConfig,
      permittedTabs,
      permittedSubTabs,
      setActiveTab,
      setActiveSubTab,
      navigateTab,
      getTabId,
      getPanelId,

      // Multi-feature RBAC
      can: activeCan,
      parentCan,
      canByFeature,
      uiPermissions: activeUiPermissions,
      hasAnyAccess,
      isSuperUser,

      // Reload & refresh
      reload: triggerRefresh,
      refreshKey,
      triggerRefresh,
    }),
    [
      companyId,
      companies,
      selectedCompany,
      companiesLoading,
      setCompanyId,
      projectCode,
      record,
      extraScope,
      setScopeValue,
      patchUrl,
      activeTab,
      activeSubTab,
      activeTabConfig,
      activeSubTabConfig,
      activeLeafConfig,
      permittedTabs,
      permittedSubTabs,
      setActiveTab,
      setActiveSubTab,
      navigateTab,
      getTabId,
      getPanelId,
      activeCan,
      parentCan,
      canByFeature,
      activeUiPermissions,
      hasAnyAccess,
      isSuperUser,
      triggerRefresh,
      refreshKey,
    ]
  );

  // Compute scope bar visibility & filter chips before any early returns to keep hook order stable.
  const needsSingleCompanySelector =
    companies.length === 1 &&
    (Boolean(companyCfg?.isClearable) || !companyId);
  const isCompanySelectorVisible = Boolean(
    companyCfg &&
      showCompanySelector &&
      (companies.length > 1 || needsSingleCompanySelector)
  );

  const scopeAppliedFilters = useMemo(() => {
    if (!isCompanySelectorVisible || !companyId) return [];
    const match = companies.find((c) => String(c.id ?? c.value) === String(companyId));
    const displayValue =
      selectedCompany?.company_name ||
      selectedCompany?.name ||
      selectedCompany?.label ||
      match?.company_name ||
      match?.name ||
      match?.label ||
      companyId;
    return [
      {
        key: companyUrlKey,
        label: companyCfg?.label || 'Company',
        value: String(displayValue),
        removable: Boolean(companyCfg?.isClearable),
      },
    ];
  }, [isCompanySelectorVisible, companyId, companies, selectedCompany, companyUrlKey, companyCfg]);

  const handleRemoveScopeFilter = useCallback(
    (key) => {
      if (key === companyUrlKey && companyCfg?.isClearable) {
        setCompanyId('');
      }
    },
    [companyUrlKey, companyCfg?.isClearable, setCompanyId]
  );

  // 7. Loading & Access Guards
  if (permissionsLoading || loading || (companyCfg && companiesLoading && companies.length === 0)) {
    return (
      <LoadingComponent
        subName={resolvedSubName || undefined}
        title={typeof resolvedTitle === 'string' ? resolvedTitle : undefined}
        message={permissionsLoading ? loadingMessage : 'Loading workspace...'}
      />
    );
  }

  if (!hasAnyAccess) {
    return (
      <AccessDeniedView
        featureName={
          accessDeniedTitle ||
          (typeof resolvedTitle === 'string' && resolvedTitle) ||
          config?.title ||
          'Workspace'
        }
        card
      />
    );
  }

  // 8. Badge & Header Actions Resolution
  const resolveBadge = (tab) => {
    if (tab.badge === undefined || tab.badge === null) return null;
    return typeof tab.badge === 'function' ? tab.badge(workspaceCtx) : tab.badge;
  };

  const resolveBadgeVariant = (tab, isActive) => {
    if (tab.badgeVariant) {
      return typeof tab.badgeVariant === 'function'
        ? tab.badgeVariant(workspaceCtx, isActive)
        : tab.badgeVariant;
    }
    return isActive ? 'primary' : 'secondary';
  };

  const resolvedHeaderActions =
    typeof activeLeafConfig?.headerActions === 'function'
      ? activeLeafConfig.headerActions(workspaceCtx)
      : activeLeafConfig?.headerActions ||
        (typeof headerActions === 'function'
          ? headerActions(workspaceCtx)
          : headerActions);

  const resolvedStats =
    typeof stats === 'function' ? stats(workspaceCtx) : stats;

  const resolvedTitleActions =
    typeof titleActions === 'function' ? titleActions(workspaceCtx) : titleActions;

  const needsCompanySelection = Boolean(companyCfg && companyRequired && !companyId);

  // 9. Active Leaf Content Renderer (Zero React Remount Guarantee)
  const renderLeafBody = () => {
    if (needsCompanySelection) {
      const noCompaniesAvailable = companies.length === 0;
      return (
        <div
          className="text-center py-5 text-muted"
          data-testid="workspace-select-company"
        >
          <IconifyIcon
            icon="solar:buildings-2-broken"
            className="fs-42 opacity-50 d-block mx-auto mb-2"
          />
          <h6 className="fw-semibold text-body-emphasis mb-1">
            {companyCfg?.emptyTitle ||
              (noCompaniesAvailable ? 'No Company Available' : 'Select a Company')}
          </h6>
          <p className="fs-13 mb-0">
            {companyCfg?.emptyMessage ||
              (noCompaniesAvailable
                ? 'No companies are available to view this workspace.'
                : 'Choose a company above to view this workspace.')}
          </p>
        </div>
      );
    }

    if (typeof children === 'function') {
      return children(workspaceCtx);
    }

    if (!activeLeafConfig) return null;

    if (typeof activeLeafConfig.render === 'function') {
      return activeLeafConfig.render(workspaceCtx);
    }

    const ActiveComponent = activeLeafConfig.component;
    if (!ActiveComponent) return null;

    if (React.isValidElement(ActiveComponent)) {
      return ActiveComponent;
    }

    const isComponentType =
      typeof ActiveComponent === 'function' ||
      (typeof ActiveComponent === 'object' && ActiveComponent !== null && Boolean(ActiveComponent.$$typeof));

    if (isComponentType) {
      const extraProps =
        typeof activeLeafConfig.props === 'function'
          ? activeLeafConfig.props(workspaceCtx)
          : activeLeafConfig.props || {};

      return (
        <ActiveComponent
          isTab
          workspace={workspaceCtx}
          companyId={workspaceCtx.companyId}
          company={workspaceCtx.companyId}
          companies={workspaceCtx.companies}
          onCompanyChange={workspaceCtx.setCompanyId}
          projectCode={workspaceCtx.projectCode}
          record={workspaceCtx.record}
          can={workspaceCtx.can}
          tabCan={workspaceCtx.can}
          parentCan={workspaceCtx.parentCan}
          canByFeature={workspaceCtx.canByFeature}
          uiPermissions={workspaceCtx.uiPermissions}
          reload={workspaceCtx.triggerRefresh}
          activeTab={workspaceCtx.activeTab}
          activeSubTab={workspaceCtx.activeSubTab}
          setActiveTab={workspaceCtx.setActiveTab}
          setActiveSubTab={workspaceCtx.setActiveSubTab}
          navigateTab={workspaceCtx.navigateTab}
          {...extraProps}
        />
      );
    }

    return null;
  };

  const tabBar = permittedTabs.length > 0 && (
    <div
      className="d-flex align-items-center justify-content-between flex-wrap gap-2 border-bottom px-2 px-sm-3 pt-2"
      {...(resolvedGuideId ? guideAnchor(`${resolvedGuideId}.tabs`) : {})}
    >
      <div
        className={`custom-card-tabs-scroll d-flex align-items-center flex-nowrap gap-1 flex-grow-1 min-w-0${
          tabScroll.canScrollLeft ? ' has-scroll-left' : ''
        }${tabScroll.canScrollRight ? ' has-scroll-right' : ''}`}
      >
        {tabScroll.canScrollLeft && (
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary rounded-circle flex-shrink-0 p-0 d-inline-flex align-items-center justify-content-center border-0"
            style={{ width: 28, height: 28 }}
            aria-label="Scroll tabs left"
            title="Scroll tabs left"
            tabIndex={-1}
            onClick={() => scrollTabs(-1)}
          >
            <IconifyIcon icon="solar:alt-arrow-left-linear" className="fs-18" />
          </button>
        )}
        <Nav
          ref={tabListRef}
          variant="tabs"
          role="tablist"
          className="border-bottom-0 custom-card-tabs flex-grow-1 flex-nowrap min-w-0"
          data-testid="workspace-primary-tabs"
        >
        {permittedTabs.map((tab, tabIdx) => {
          const isActive = tab.key === activeTab;
          const badgeVal = resolveBadge(tab);

          return (
            <Nav.Item key={tab.key} className="flex-shrink-0" role="presentation">
              <button
                type="button"
                role="tab"
                id={getTabId(tab.key)}
                aria-selected={isActive}
                aria-controls={getPanelId(tab.key)}
                tabIndex={isActive ? 0 : -1}
                {...(tab.guideAnchor ? guideAnchor(tab.guideAnchor) : {})}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab(tab.key);
                }}
                onKeyDown={(e) => {
                  if (permittedTabs.length <= 1) return;
                  let nextIdx = null;
                  if (e.key === 'ArrowRight') {
                    nextIdx = (tabIdx + 1) % permittedTabs.length;
                  } else if (e.key === 'ArrowLeft') {
                    nextIdx = (tabIdx - 1 + permittedTabs.length) % permittedTabs.length;
                  } else if (e.key === 'Home') {
                    nextIdx = 0;
                  } else if (e.key === 'End') {
                    nextIdx = permittedTabs.length - 1;
                  }
                  if (nextIdx !== null) {
                    e.preventDefault();
                    const tabButtons = e.currentTarget
                      .closest('[role="tablist"]')
                      ?.querySelectorAll('[role="tab"]');
                    tabButtons?.[nextIdx]?.focus();
                  }
                }}
                className={`nav-link custom-tab-link d-inline-flex align-items-center gap-2 px-3 py-2 fs-13 fw-semibold border-0 text-nowrap ${
                  isActive
                    ? 'active text-primary border-bottom border-primary border-2'
                    : 'text-muted'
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
                {badgeVal !== null && badgeVal !== undefined && badgeVal !== '' && (
                  React.isValidElement(badgeVal) ? (
                    badgeVal
                  ) : (
                    <AppBadge
                      variant={resolveBadgeVariant(tab, isActive)}
                      size="sm"
                      pill
                      className="ms-1 font-monospace"
                    >
                      {badgeVal}
                    </AppBadge>
                  )
                )}
              </button>
            </Nav.Item>
          );
        })}
        </Nav>
        {tabScroll.canScrollRight && (
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary rounded-circle flex-shrink-0 p-0 d-inline-flex align-items-center justify-content-center border-0"
            style={{ width: 28, height: 28 }}
            aria-label="Scroll tabs right"
            title="Scroll tabs right"
            tabIndex={-1}
            onClick={() => scrollTabs(1)}
          >
            <IconifyIcon icon="solar:alt-arrow-right-linear" className="fs-18" />
          </button>
        )}
      </div>

      {resolvedHeaderActions && (
        <div className="d-flex align-items-center gap-2 py-1 mb-1">
          {resolvedHeaderActions}
        </div>
      )}
    </div>
  );

  const subTabBar = permittedSubTabs.length > 0 && (
    <div
      className="d-flex align-items-center flex-wrap gap-2 pb-3 mb-3 border-bottom"
      data-testid="workspace-sub-tabs"
    >
      <Nav variant={subTabsVariant} className="gap-1 flex-wrap">
        {permittedSubTabs.map((sub) => {
          const isSubActive = sub.key === activeSubTab;
          const subBadge = resolveBadge(sub);

          return (
            <Nav.Item key={sub.key}>
              <Nav.Link
                eventKey={sub.key}
                active={isSubActive}
                {...(sub.guideAnchor ? guideAnchor(sub.guideAnchor) : {})}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveSubTab(sub.key);
                }}
                className={`d-inline-flex align-items-center gap-1 px-3 py-1 fs-13 fw-medium ${
                  isSubActive ? '' : 'text-muted'
                }`}
                style={{ cursor: 'pointer' }}
              >
                {sub.icon && <IconifyIcon icon={sub.icon} className="fs-15" />}
                <span>{sub.label}</span>
                {subBadge !== null && subBadge !== undefined && subBadge !== '' && (
                  <AppBadge
                    variant={resolveBadgeVariant(sub, isSubActive)}
                    size="sm"
                    pill
                    className="ms-1 font-monospace"
                  >
                    {subBadge}
                  </AppBadge>
                )}
              </Nav.Link>
            </Nav.Item>
          );
        })}
      </Nav>
    </div>
  );

  const scopeBarContent =
    isCompanySelectorVisible || scopeBarExtra ? (
      <div className="mb-3" data-testid="workspace-scope-bar">
        <FilterContainer
          collapsible={companyCfg?.collapsible !== false}
          defaultCollapsed={false}
          appliedFilters={scopeAppliedFilters}
          onRemoveFilter={companyCfg?.isClearable ? handleRemoveScopeFilter : undefined}
          {...(resolvedGuideId ? guideAnchor(`${resolvedGuideId}.filters`) : {})}
        >
          <Row className="g-2 align-items-end">
            {isCompanySelectorVisible && (
              <Col
                xs={12}
                sm={6}
                md={4}
                lg={3}
                className="d-flex"
                {...(resolvedGuideId ? guideAnchor(`${resolvedGuideId}.company`) : {})}
              >
                <GlobalDropdown
                  type="company"
                  label={companyCfg.label || 'Company'}
                  options={companies}
                  value={companyId}
                  onChange={setCompanyId}
                  isClearable={Boolean(companyCfg.isClearable)}
                />
              </Col>
            )}
            {typeof scopeBarExtra === 'function'
              ? scopeBarExtra(workspaceCtx)
              : scopeBarExtra}
          </Row>
        </FilterContainer>
      </div>
    ) : null;

  const hubBody =
    permittedTabs.length > 0 && typeof children !== 'function' && activeTab ? (
      <div
        role="tabpanel"
        id={getPanelId(activeTab)}
        aria-labelledby={getTabId(activeTab)}
      >
        {subTabBar}
        {renderLeafBody()}
      </div>
    ) : (
      <>
        {subTabBar}
        {renderLeafBody()}
      </>
    );

  return (
    <WorkspaceProvider value={workspaceCtx}>
      <div
        data-testid="crud-workspace-hub"
        {...(resolvedGuideId ? guideAnchor(resolvedGuideId) : {})}
      >
        {header !== null ? (
          typeof header === 'function' ? header(workspaceCtx) : header
        ) : resolvedTitle !== false && resolvedTitle ? (
          <PageTitle
            title={resolvedTitle}
            subName={resolvedSubName || undefined}
            actions={resolvedTitleActions}
          />
        ) : null}

        {Array.isArray(resolvedStats) && resolvedStats.length > 0 && (
          <div className="mb-3">
            <KpiStrip items={resolvedStats} />
          </div>
        )}

        {scopeBarContent}

        {typeof beforeTabs === 'function'
          ? beforeTabs(workspaceCtx)
          : beforeTabs}

        {cardWrapper ? (
          <Card className={cardClassName}>
            {tabBar}
            <CardBody className={bodyClassName}>{hubBody}</CardBody>
          </Card>
        ) : (
          <div className="crud-workspace-hub-container">
            {tabBar}
            <div className={bodyClassName}>{hubBody}</div>
          </div>
        )}

        {typeof afterTabs === 'function' ? afterTabs(workspaceCtx) : afterTabs}
      </div>
    </WorkspaceProvider>
  );
}
