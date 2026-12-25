'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import PageTitle from '@/components/ui/PageTitle';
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
import {
  buildFeatureCanMap,
  collectWorkspaceFeatureConfig,
  toUiPermissions,
} from '../workspace/workspaceHelpers';
import { WorkbenchProvider } from './WorkbenchContext';

/**
 * Universal Architecture H Specialized Interactive Workbench Shell (`CrudWorkbenchPage`).
 *
 * Provides a standardized, declarative perimeter for interactive domain canvases
 * (e.g. AR Collections Allocator, AI Requisition Summarizer / SummaryForge, Daily Site
 * Requisitions inline grid, MRP Shortage Workbench, Gantt/Kanban/DAG canvases, Cheque
 * Print Calibrator, GL Variance Waterfall):
 * - Combined single- and multi-feature RBAC via `useBulkPagePermissions` (fail-closed)
 * - Optional autonomous `companyScope` backed by `useCompanySolver` + `GlobalDropdown`
 * - Standardized filter/toolbar bar (`FilterContainer`), KPI strip (`KpiStrip`),
 *   `beforeCanvas`, `children`/`canvas`, `afterCanvas`, and `extraModals` slots
 * - Shared context via `WorkbenchProvider` / `useWorkbenchScope()`
 */
export default function CrudWorkbenchPage({
  // Identity & Header
  config = null,
  title,
  subName,
  titleActions = null,
  header = null,
  guideId,
  className = '',

  // Multi-feature RBAC
  features = null,
  skipPermissions = false,
  requiredPermission = 'view',
  hasAccess = null,
  accessDeniedTitle,

  // Optional Autonomous Company Scope
  companyScope = false,

  // Custom Scope & Reload
  initialScope = null,
  extraScope = null,
  reload = null,

  // Toolbar / Filter Bar
  filterContainer = true,
  filterCollapsible = false,
  filterDefaultCollapsed = false,
  activeFilterCount = undefined,
  appliedFilters = undefined,
  onRemoveFilter = undefined,
  onClearFilters = undefined,
  filters = null,
  toolbar = null,
  toolbarActions = null,
  renderToolbar = null,

  // KPI Strip & Visual Canvas Slots
  stats = null,
  statsClassName = 'my-3',
  beforeCanvas = null,
  canvas = null,
  afterCanvas = null,
  extraModals = null,

  // Optional Selection / Empty-State Guard
  requireCompany = false,
  companyEmptyMessage = 'Please select a company to continue.',
  emptyState = null,
  showEmptyState = false,

  // Loading state
  loading = false,
  loadingMessage = 'Loading...',
  children,
}) {
  const patchUrl = useUrlFilter();

  const resolvedTitle = title !== undefined ? title : config?.title || '';
  const resolvedSubName = subName !== undefined ? subName : config?.subName || '';
  const resolvedGuideId = guideId || config?.guideId;

  // 1. Collect Combined Single / Multi-Feature RBAC Config
  const featuresConfig = useMemo(
    () =>
      skipPermissions
        ? {}
        : collectWorkspaceFeatureConfig([], { config, features }),
    [skipPermissions, config, features]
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

  const can = useMemo(() => {
    if (!hasDeclaredFeatures) {
      return { view: true, create: true, update: true, delete: true };
    }
    if (config?.featureName && canByFeature[config.featureName]) {
      return canByFeature[config.featureName];
    }
    const firstKey = Object.keys(canByFeature)[0];
    return firstKey ? canByFeature[firstKey] : { view: false };
  }, [hasDeclaredFeatures, config?.featureName, canByFeature]);

  const uiPermissions = useMemo(
    () => toUiPermissions(can, { isSuperUser }),
    [can, isSuperUser]
  );

  const permitted = useMemo(() => {
    if (!hasDeclaredFeatures) return true;
    if (typeof hasAccess === 'function') {
      return Boolean(hasAccess({ can, canByFeature, isSuperUser }));
    }
    return Boolean(can?.[requiredPermission]);
  }, [hasDeclaredFeatures, hasAccess, can, canByFeature, isSuperUser, requiredPermission]);

  // 2. Custom Scope State + Refresh Counter
  const [localScope, setLocalScope] = useState(() =>
    initialScope && typeof initialScope === 'object' ? { ...initialScope } : {}
  );
  const [refreshKey, setRefreshKey] = useState(0);

  const setScopeValue = useCallback(
    (key, value, { syncUrl = false } = {}) => {
      setLocalScope((prev) => ({ ...prev, [key]: value }));
      if (syncUrl) {
        patchUrl({ [key]: value ?? '' });
      }
    },
    [patchUrl]
  );

  const triggerReload = useCallback(async () => {
    setRefreshKey((k) => k + 1);
    if (typeof reload === 'function') {
      await reload();
    }
  }, [reload]);

  // 3. Optional Shared Company Scope (Autonomous via useCompanySolver)
  const companyCfg = useMemo(() => {
    if (!companyScope) return null;
    return companyScope === true ? {} : companyScope;
  }, [companyScope]);

  const companyUrlKey = companyCfg?.urlKey || 'company';
  const showCompanyPicker = companyCfg ? companyCfg.showSelector !== false : false;
  const effectiveRequireCompany = Boolean(
    requireCompany || (companyCfg && companyCfg.required === true)
  );

  // Stabilize inline utilsApi functions so callers can pass `utilsApi: () => ...` safely
  const hasUtilsApi = typeof companyCfg?.utilsApi === 'function';
  const utilsApiRef = useRef(companyCfg?.utilsApi);
  utilsApiRef.current = companyCfg?.utilsApi;
  const stableUtilsApi = useMemo(
    () => (hasUtilsApi ? (...args) => utilsApiRef.current?.(...args) : undefined),
    [hasUtilsApi]
  );

  const {
    companies,
    companyId,
    selectedCompany,
    loading: companiesLoading,
    handleCompanyChange: solverCompanyChange,
  } = useCompanySolver({
    utilsApi: stableUtilsApi,
    companies: companyCfg?.companies,
    companyId: companyCfg?.companyId,
    urlKey: companyUrlKey,
    autoSelectFirst: companyCfg?.autoSelectFirst !== false,
    autoSelectSingle: companyCfg?.autoSelectSingle !== false,
    syncUrl: companyCfg?.syncUrl !== false,
    enabled: Boolean(companyCfg && !permissionsLoading && permitted),
    onCompanySelected: companyCfg?.onCompanySelected,
  });

  const setCompanyId = useCallback(
    (nextVal) => {
      const resolved = readEventValue(nextVal);
      solverCompanyChange(resolved);
      const toClear = Array.isArray(companyCfg?.clearParamsOnChange)
        ? companyCfg.clearParamsOnChange
        : [];
      if (companyCfg?.syncUrl !== false && toClear.length > 0) {
        const legacyKeys = companyUrlKey === 'company' ? ['company_id'] : [];
        patchUrl({ [companyUrlKey]: resolved || '' }, [...legacyKeys, ...toClear]);
      }
      companyCfg?.onChange?.(resolved);
    },
    [solverCompanyChange, companyCfg, companyUrlKey, patchUrl]
  );

  // 4. Unified Workbench Context
  const mergedScope = useMemo(
    () => ({
      ...localScope,
      ...(extraScope && typeof extraScope === 'object' ? extraScope : {}),
    }),
    [localScope, extraScope]
  );

  const workbenchCtx = useMemo(
    () => ({
      config,
      companyId,
      companies,
      selectedCompany,
      companiesLoading,
      setCompanyId,
      can,
      canByFeature,
      uiPermissions,
      isSuperUser,
      scope: mergedScope,
      setScopeValue,
      patchUrl,
      reload: triggerReload,
      refreshKey,
    }),
    [
      config,
      companyId,
      companies,
      selectedCompany,
      companiesLoading,
      setCompanyId,
      can,
      canByFeature,
      uiPermissions,
      isSuperUser,
      mergedScope,
      setScopeValue,
      patchUrl,
      triggerReload,
      refreshKey,
    ]
  );

  // 5. Loading & Access Control Perimeter
  const isBootLoading =
    permissionsLoading || (companyCfg && companiesLoading && !companies.length) || loading;

  if (isBootLoading) {
    return (
      <LoadingComponent
        subName={resolvedSubName}
        title={resolvedTitle}
        message={permissionsLoading ? 'Checking permissions...' : loadingMessage}
      />
    );
  }

  if (!permitted) {
    return (
      <AccessDeniedView
        featureName={accessDeniedTitle || resolvedTitle || config?.featureName || 'Workbench'}
      />
    );
  }

  const resolveSlot = (slot) => (typeof slot === 'function' ? slot(workbenchCtx) : slot);

  const resolvedFilters = resolveSlot(filters ?? toolbar);
  const resolvedToolbarActions = resolveSlot(toolbarActions);
  const resolvedStats = resolveSlot(stats);
  const resolvedBeforeCanvas = resolveSlot(beforeCanvas);
  const resolvedCanvas = resolveSlot(canvas ?? children);
  const resolvedAfterCanvas = resolveSlot(afterCanvas);
  const resolvedExtraModals = resolveSlot(extraModals);
  const resolvedEmptyState = resolveSlot(emptyState);
  const resolvedTitleActions = resolveSlot(titleActions);

  const renderCompanyCol = Boolean(
    showCompanyPicker &&
      (companyCfg?.alwaysShow ||
        companies.length > 1 ||
        (effectiveRequireCompany && !companyId && companies.length === 1))
  );
  const hasFilterFields = Boolean(
    renderCompanyCol || resolvedFilters || (!filterContainer && resolvedToolbarActions)
  );
  const companyColProps = companyCfg?.colProps || { xs: 12, sm: 6, md: 4, lg: 3 };
  const missingCompany = effectiveRequireCompany && !companyId;

  const filterFieldsRow = hasFilterFields ? (
    <Row className="g-2 align-items-end">
      {renderCompanyCol && (
        <Col
          {...companyColProps}
          className="d-flex"
          {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.filters.company` : undefined)}
        >
          <GlobalDropdown
            className="w-100"
            type="company"
            options={companies}
            value={companyId}
            onChange={setCompanyId}
            label={companyCfg?.label}
            required={effectiveRequireCompany}
            isClearable={companyCfg?.isClearable ?? false}
          />
        </Col>
      )}
      {resolvedFilters}
      {!filterContainer && resolvedToolbarActions && (
        <Col xs={12} md="auto" className="d-flex gap-2 justify-content-md-end ms-md-auto">
          {resolvedToolbarActions}
        </Col>
      )}
    </Row>
  ) : null;

  const externalFilterActions =
    filterContainer && resolvedToolbarActions ? (
      <div className="d-flex align-items-center justify-content-end flex-wrap gap-2 py-2">
        {resolvedToolbarActions}
      </div>
    ) : null;

  return (
    <WorkbenchProvider value={workbenchCtx}>
      <div className={`crud-workbench-page ${className}`.trim()}>
        {/* Header */}
        {typeof header === 'function' ? (
          header(workbenchCtx)
        ) : header !== null ? (
          header
        ) : (
          <PageTitle
            title={resolvedTitle}
            subName={resolvedSubName}
            guideId={resolvedGuideId}
          >
            {resolvedTitleActions}
          </PageTitle>
        )}

        {/* Standardized Perimeter Toolbar / Filters */}
        {typeof renderToolbar === 'function' ? (
          <div {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.filters` : undefined)}>
            {renderToolbar(workbenchCtx)}
          </div>
        ) : filterFieldsRow || externalFilterActions ? (
          filterContainer ? (
            <FilterContainer
              collapsible={filterCollapsible}
              defaultCollapsed={filterDefaultCollapsed}
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
              onRemoveFilter={onRemoveFilter}
              onClearFilters={onClearFilters}
              actions={externalFilterActions}
              extractActions={false}
              {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.filters` : undefined)}
            >
              {filterFieldsRow}
            </FilterContainer>
          ) : (
            <div
              className="mb-3"
              {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.filters` : undefined)}
            >
              {filterFieldsRow}
            </div>
          )
        ) : null}

        {/* Optional KPI Strip */}
        {Array.isArray(resolvedStats) && resolvedStats.length > 0 && (
          <div
            className={statsClassName}
            {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.stats` : undefined)}
          >
            <KpiStrip items={resolvedStats} />
          </div>
        )}

        {/* Before Canvas Slot */}
        {resolvedBeforeCanvas}

        {/* Main Domain Visual Canvas or Empty State */}
        <div {...guideAnchor(resolvedGuideId ? `${resolvedGuideId}.canvas` : undefined)}>
          {missingCompany ? (
            <Alert variant="info" className="fs-13 mt-3">
              {companyEmptyMessage}
            </Alert>
          ) : showEmptyState && resolvedEmptyState ? (
            resolvedEmptyState
          ) : (
            resolvedCanvas
          )}
        </div>

        {/* After Canvas Slot */}
        {resolvedAfterCanvas}

        {/* Extra Domain Modals */}
        {resolvedExtraModals}
      </div>
    </WorkbenchProvider>
  );
}
