'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Row, Col } from 'react-bootstrap';
import NProgress from 'nprogress';
import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import AppButton from '@/components/ui/AppButton';
import AnalyticsButton from '@/components/ui/AnalyticsButton';
import CrudHeaderActions from './CrudHeaderActions';
import CrudFilterPanel from './CrudFilterPanel';
import CrudRedirectOverlay from './CrudRedirectOverlay';
import SmartTableSection from '@/components/table/SmartTableSection';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { useModal } from '../../hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { ModuleActionModals } from '../../hooks/useRecordActions';
import { showToast } from '../../utils/toast';
import { handleFormError } from '../../utils/handleFormError';
const BulkUploadModal = dynamic(() => import('@/components/bulk/BulkUploadModal'), { ssr: false });
const BulkJobHistoryModal = dynamic(() => import('@/components/bulk/BulkJobHistoryModal'), { ssr: false });
const BulkSubmitModal = dynamic(() => import('@/components/bulk/BulkSubmitModal'), { ssr: false });
const CrudFormModal = dynamic(() => import('../form/CrudFormModal'), { ssr: false });
const CrudDetailModal = dynamic(() => import('../details/CrudDetailModal'), { ssr: false });
const KpiStrip = dynamic(() => import('../ui/KpiStrip'), { ssr: false });
const AnalyticsDrawerStrip = dynamic(() => import('../ui/AnalyticsDrawerStrip'), { ssr: false });
const CrudTreeTable = dynamic(() => import('../tree/CrudTreeTable'), { ssr: false });
const CrudGroupedTable = dynamic(() => import('../tree/CrudGroupedTable'), { ssr: false });

/**
 * Universal CrudListPage Component
 *
 * Encapsulates the entire standardized CRUD listing page:
 * - ModuleGuard with declarative feature permissions
 * - PageTitle with decoupled CrudHeaderActions in its native actions slot
 * - CrudFilterPanel (renders only when filter controls exist, otherwise returns null)
 * - SmartTableSection (columns, actions, pagination, row click)
 * - Automatic Enterprise Bulk Upload (Excel, CSV, JSON) based on format permissions
 * - CreateModal & EditModal auto-generated via declarative formConfig or explicit components
 * - ModuleActionModals (Delete confirmation modal, Record history, Model history)
 */
export default function CrudListPage({
  config: propConfig,
  crud,
  columns = [],
  actions: propActions,
  extraRowActions = null,
  isNavigation: propIsNavigation,
  onRowClick: propOnRowClick,
  onView: propOnView,
  onEdit: propOnEdit,
  onClone: propOnClone,
  onDelete: propOnDelete,
  onHistory: propOnHistory,
  tableProps: propTableProps,
  viewMode = 'table',
  tree = null,
  treeProps = null,
  groupedProps = null,
  extraFilters = null,
  formConfig,
  detailConfig,
  CreateModal,
  EditModal,
  createModalProps,
  editModalProps,
  canCreate: propCanCreate,
  createLabel: propCreateLabel,
  createOptions = null,
  onCreateClick: propOnCreateClick,
  canExport: propCanExport,
  reportExport = null,
  bulkUpload,
  bulkSubmit = null,
  statsStrip = null,
  onCreateSubmit,
  onEditSubmit,
  title,
  tableTitle,
  titleIcon,
  emptyText,
  leadingActions = null,
  preActions = null,
  extraActions = null,
  secondaryActions = null,
  defaultCollapsedFilters,
  beforeTable = null,
  viewportLocked = true,
  alwaysDrawer,
  guideId: propGuideId,
  guideFilterAliases: propGuideFilterAliases,
  children,
}) {
  const config = propConfig || crud?.config || {};
  const rawGuideId = propGuideId || config?.guideId;
  const resolvedGuideId = rawGuideId ? rawGuideId.replace(/\.list$/, '') : undefined;
  const resolvedFilterAliases = propGuideFilterAliases || config?.guideFilterAliases;
  const router = useRouter();
  const queryClient = useQueryClient();
  const moduleQueryKey = config?.queryKey || config?.featureName;
  const listActions = config?.listPermissions || config?.actions;
  const scopedConfig = useMemo(
    () =>
      config && listActions
        ? { ...config, scopedPermissions: listActions, actions: listActions }
        : config,
    [config, listActions]
  );
  const { loading: permissionsLoading, can: contextCan } = useFeaturePermissions(
    crud?.can ? null : scopedConfig,
    crud?.can ? undefined : listActions
  );
  const can = crud?.can || contextCan;
  const resolvedPermissionsLoading = crud?.can
    ? Boolean(crud?.permissionsLoading)
    : permissionsLoading;

  const baseActions = propActions || config.listActions || ['view', 'edit', 'history', 'delete'];
  const actions = useMemo(() => {
    if (!extraRowActions) return baseActions;
    if (typeof extraRowActions === 'function') return extraRowActions(baseActions);
    if (Array.isArray(extraRowActions) && extraRowActions.length > 0) {
      return [...baseActions, ...extraRowActions];
    }
    return baseActions;
  }, [baseActions, extraRowActions]);

  const createModal = useModal();
  const editModal = useModal();
  const viewModal = useModal();
  const bulkUploadModal = useModal();
  const bulkHistoryModal = useModal();
  const bulkSubmitModal = useModal();
  const [viewingRecord, setViewingRecord] = useState(null);
  const resolvedStatsStrip =
    typeof statsStrip === 'function' ? statsStrip({ crud, can }) : statsStrip;
  const isCollapsibleStats = Boolean(
    resolvedStatsStrip &&
      typeof resolvedStatsStrip === 'object' &&
      !Array.isArray(resolvedStatsStrip) &&
      !React.isValidElement(resolvedStatsStrip) &&
      resolvedStatsStrip.collapsible
  );
  const [internalStatsOpen, setInternalStatsOpen] = useState(() =>
    Boolean(isCollapsibleStats && resolvedStatsStrip.defaultOpen)
  );
  const [wasCollapsibleStats, setWasCollapsibleStats] = useState(isCollapsibleStats);
  if (isCollapsibleStats !== wasCollapsibleStats) {
    setWasCollapsibleStats(isCollapsibleStats);
    if (isCollapsibleStats) {
      setInternalStatsOpen(Boolean(resolvedStatsStrip.defaultOpen));
    }
  }
  const isStatsControlled = isCollapsibleStats && resolvedStatsStrip.open !== undefined;
  const statsDrawerOpen = isStatsControlled
    ? Boolean(resolvedStatsStrip.open)
    : internalStatsOpen;
  const handleToggleStatsDrawer = useCallback(() => {
    const next = !statsDrawerOpen;
    if (!isStatsControlled) setInternalStatsOpen(next);
    resolvedStatsStrip?.onToggle?.(next);
  }, [isStatsControlled, resolvedStatsStrip, statsDrawerOpen]);

  const effectivePreActions = isCollapsibleStats ? (
    <>
      {preActions}
      <AnalyticsButton
        show={statsDrawerOpen}
        onClick={handleToggleStatsDrawer}
        {...(resolvedStatsStrip.toggleLabel ? { label: resolvedStatsStrip.toggleLabel } : {})}
      />
    </>
  ) : (
    preActions
  );

  // Resolve HRM vs ERP service base URL for bulk operations
  const defaultBaseUrl = useMemo(() => {
    if (typeof config?.isHrm === 'boolean') {
      return config.isHrm ? BaseURL : ERP_BASE_URL;
    }
    const featureKey = config?.featureName || config?.feature;
    if (featureKey && FEATURES_REGISTRY[featureKey]) {
      return FEATURES_REGISTRY[featureKey].isHrm !== false ? BaseURL : ERP_BASE_URL;
    }
    return BaseURL;
  }, [config]);

  // Resolve Standard Enterprise Bulk API (Excel, CSV, JSON)
  const resolvedBulkApi = useMemo(() => {
    if (bulkUpload?.options && bulkUpload?.upload) return bulkUpload;
    if (bulkUpload?.api) return bulkUpload.api;
    if (crud?.api?.bulk) return crud.api.bulk;
    if (bulkUpload?.basePath) return createBulkApi(bulkUpload.basePath, defaultBaseUrl);
    if (crud?.api?.basePath) return createBulkApi(`${crud.api.basePath}/bulk`, defaultBaseUrl);
    if (config?.apiBasePath) return createBulkApi(`${config.apiBasePath}/bulk`, defaultBaseUrl);
    if (config?.basePath && typeof config.basePath === 'string' && config.basePath.startsWith('/api')) {
      return createBulkApi(`${config.basePath}/bulk`, defaultBaseUrl);
    }
    return null;
  }, [bulkUpload, crud?.api, config, defaultBaseUrl]);

  // Automatic Bulk Upload format-level permission check: Excel, CSV, JSON
  const canBulkUpload = Boolean(
    can?.bulkUploadExcel ||
    can?.bulkUploadCsv ||
    can?.bulkUploadJson ||
    can?.bulk_upload_excel ||
    can?.bulk_upload_csv ||
    can?.bulk_upload_json ||
    can?.['bulk-upload-excel'] ||
    can?.['bulk-upload-csv'] ||
    can?.['bulk-upload-json'] ||
    can?.bulkUpload ||
    can?.bulk_upload ||
    can?.['bulk-upload'] ||
    crud?.canBulkUpload
  );

  const effectiveCanBulkUpload = Boolean(
    canBulkUpload &&
    resolvedBulkApi &&
    config?.bulkUpload !== false
  );

  const [submitting, setSubmitting] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [redirectMeta, setRedirectMeta] = useState(null);

  // Safety fallback: dismiss overlay and finish NProgress if navigation times out
  useEffect(() => {
    if (!isRedirecting) return;
    const timer = setTimeout(() => {
      setIsRedirecting(false);
      setRedirectMeta(null);
      try {
        NProgress?.done?.();
      } catch (_) {}
    }, 15000);
    return () => clearTimeout(timer);
  }, [isRedirecting]);

  const hasModelHistory = config.headerActions
    ? Boolean(
        config.headerActions.includes('history') ||
        config.headerActions.includes('modelHistory') ||
        config.headerActions.includes('audit-view-model') ||
        config.hasModelHistory === true
      )
    : true;

  const allowsExportHeaderAction = config.headerActions
    ? Boolean(
        config.headerActions.includes('export') ||
        config.headerActions.includes('excel_export')
      )
    : Boolean(crud?.api?.exportPdf || crud?.api?.exportExcel);


  const effectiveCanExport = propCanExport !== undefined
    ? propCanExport
    : Boolean(
        allowsExportHeaderAction &&
        (can.export || can.excel_export) &&
        (crud?.api?.exportPdf || crud?.api?.exportExcel)
      );

  const extractErrorMessage = (err, fallback) =>
    err?.response?.data?.detail ||
    err?.response?.data?.message ||
    err?.response?.data?.msg ||
    err?.detail ||
    err?.message ||
    fallback;

  const rowKey = config?.rowKey;
  const companyParamKey = config?.companyParamKey || 'company_id';
  const getRecordId = useCallback(
    (rec) => (rowKey ? rec?.[rowKey] : undefined) ?? rec?.id ?? rec?.pk,
    [rowKey]
  );

  const hasDetailsPage =
    config?.hasDetailsPage !== false &&
    config?.isNavigation !== false &&
    propIsNavigation !== false &&
    Boolean(config?.basePath);

  // Standard Create Handler
  const handleCreate = async (payload, formArg) => {
    if (typeof onCreateSubmit === 'function') {
      return onCreateSubmit(payload, {
        createModal,
        crud,
        setIsRedirecting,
        setSubmitting,
        form: formArg,
      });
    }

    setSubmitting(true);
    try {
      if (typeof crud?.api?.create !== 'function') {
        throw new Error('API create method is not defined on crud.api');
      }
      const res = await crud.api.create(payload);
      showToast(`${config.modelName || 'Record'} created successfully.`, 'success');
      createModal.hide();
      if (moduleQueryKey) {
        queryClient.invalidateQueries({ queryKey: [moduleQueryKey] });
      }
      const newId =
        (rowKey ? res?.[rowKey] ?? res?.data?.[rowKey] : undefined) ??
        res?.id ??
        res?.data?.id ??
        res?.pk;
      if (newId && hasDetailsPage) {
        setRedirectMeta({
          title: `Opening ${config.modelName || 'Record'} Details`,
          message: 'Record created successfully. Loading details view...',
        });
        setIsRedirecting(true);
        try {
          NProgress?.start?.();
        } catch (_) {}
        const companyQuery = crud?.company ? `?${companyParamKey}=${crud.company}` : '';
        router.push(`${config.basePath}/${newId}${companyQuery}`);
      } else {
        crud.refetch();
        setSubmitting(false);
      }
    } catch (err) {
      handleFormError(err, formArg, 'Failed to create record.');
      setSubmitting(false);
    }
  };

  // Standard Edit Handler
  const handleEdit = async (arg1, arg2) => {
    const isPrimitiveId = (val) => typeof val === 'string' || typeof val === 'number';
    let payload = arg1;
    let explicitId = null;
    let formArg = null;

    if (arg2 !== undefined) {
      if (isPrimitiveId(arg1)) {
        explicitId = arg1;
        payload = arg2;
      } else if (isPrimitiveId(arg2)) {
        payload = arg1;
        explicitId = arg2;
      } else if (arg2 && typeof arg2.setError === 'function') {
        payload = arg1;
        formArg = arg2;
      }
    }

    if (typeof onEditSubmit === 'function') {
      return onEditSubmit(payload, { editModal, crud, editingRecord, form: formArg });
    }

    setSubmitting(true);
    try {
      if (typeof crud?.api?.update !== 'function') {
        throw new Error('API update method is not defined on crud.api');
      }
      const id = explicitId || getRecordId(editingRecord) || getRecordId(payload);
      await crud.api.update(id, payload);
      showToast(`${config.modelName || 'Record'} updated successfully.`, 'success');
      editModal.hide();
      setEditingRecord(null);
      if (moduleQueryKey) {
        queryClient.invalidateQueries({ queryKey: [moduleQueryKey] });
      }
      crud.refetch();
    } catch (err) {
      handleFormError(err, formArg, 'Failed to update record.');
    } finally {
      setSubmitting(false);
    }
  };

  const resolvedFormConfig = formConfig || config?.formConfig || null;
  const hasEditModal = Boolean(EditModal || resolvedFormConfig);
  const hasCreateModal = Boolean(CreateModal || resolvedFormConfig);
  const resolvedDetailConfig = detailConfig || config?.detailConfig || null;
  const hasQuickViewModal = Boolean(!hasDetailsPage && resolvedDetailConfig);

  const viewRecordId = getRecordId(viewingRecord);
  const shouldFetchViewDetail = Boolean(
    hasQuickViewModal &&
      resolvedDetailConfig?.fetchDetail &&
      viewModal.open &&
      viewRecordId &&
      typeof crud?.api?.getById === 'function'
  );

  const { data: fetchedViewDetail, isLoading: viewDetailLoading } = useQuery({
    queryKey: [moduleQueryKey || 'crud-list', 'view-detail', viewRecordId],
    queryFn: () => crud.api.getById(viewRecordId),
    enabled: shouldFetchViewDetail,
  });

  const editRecordId = getRecordId(editingRecord);
  const shouldFetchEditDetail = Boolean(
    !EditModal &&
      resolvedFormConfig?.fetchDetail &&
      editModal.open &&
      editRecordId &&
      typeof crud?.api?.getById === 'function'
  );

  const { data: fetchedEditDetail, isLoading: editDetailLoading } = useQuery({
    queryKey: [moduleQueryKey || 'crud-list', 'edit-detail', editRecordId],
    queryFn: () => crud.api.getById(editRecordId),
    enabled: shouldFetchEditDetail,
    staleTime: 0,
  });
  const hasCreateOptions = Array.isArray(createOptions) && createOptions.length > 0;
  const allowsCreateHeaderAction = config.headerActions
    ? config.headerActions.includes('create')
    : true;

  const effectiveCanCreate = propCanCreate !== undefined
    ? propCanCreate
    : Boolean(can.create && (hasCreateModal || hasCreateOptions || Boolean(propOnCreateClick)) && allowsCreateHeaderAction);

  const effectiveOnCreateClick = propOnCreateClick || (hasCreateModal ? createModal.show : undefined);
  const effectiveCreateLabel = propCreateLabel || config.createLabel;

  const bulkSubmitIds = bulkSubmit?.ids || bulkSubmit?.selectedIds || [];
  const canBulkSubmitAction = Boolean(
    bulkSubmit &&
      resolvedBulkApi &&
      (bulkSubmit.canSubmit !== undefined
        ? bulkSubmit.canSubmit
        : can?.bulkSubmit || can?.bulk_submit || can?.['bulk-submit'] || can?.submit)
  );
  const effectiveBulkDisabled =
    bulkUpload?.disabled !== undefined
      ? Boolean(bulkUpload.disabled)
      : config?.requireCompany !== false && !crud.company;


  // Details navigation handler with redirect overlay feedback
  const handleViewNavigation = useCallback(
    (row, e) => {
      const rowId = getRecordId(row);
      if (hasDetailsPage && rowId) {
        setRedirectMeta({
          title: `Opening ${config.modelName || 'Record'} Details`,
          message: 'Loading details view...',
        });
        setIsRedirecting(true);
        try {
          NProgress?.start?.();
        } catch (_) {}
      }

      if (typeof propOnRowClick === 'function') {
        return propOnRowClick(row, e);
      }
      if (typeof crud.handleView === 'function') {
        return crud.handleView(row);
      }
    },
    [hasDetailsPage, config.modelName, propOnRowClick, crud, getRecordId]
  );

  const handleViewAction = useCallback(
    (row) => {
      const rowId = getRecordId(row);
      if (hasDetailsPage && rowId) {
        setRedirectMeta({
          title: `Opening ${config.modelName || 'Record'} Details`,
          message: 'Loading details view...',
        });
        setIsRedirecting(true);
        try {
          NProgress?.start?.();
        } catch (_) {}
      }

      if (typeof propOnView === 'function') {
        return propOnView(row);
      }
      if (typeof crud.tableProps?.onView === 'function') {
        return crud.tableProps.onView(row);
      }
      if (typeof crud.handleView === 'function') {
        return crud.handleView(row);
      }
    },
    [hasDetailsPage, config.modelName, propOnView, crud, getRecordId]
  );

  const handleQuickView = useCallback(
    (row) => {
      setViewingRecord(row);
      viewModal.show();
    },
    [viewModal]
  );

  const defaultBulkActionsSection =
    canBulkSubmitAction && bulkSubmit?.active ? (
      <div className="d-flex align-items-center gap-2 flex-wrap">
        <span className="fs-13 text-muted">
          {bulkSubmitIds.length} draft{bulkSubmitIds.length === 1 ? '' : 's'} selected
        </span>
        <AppButton
          variant="success"
          size="sm"
          onClick={bulkSubmitModal.show}
          disabled={!bulkSubmitIds.length}
          icon="solar:file-send-broken"
          style={{ height: 32 }}
        >
          {bulkSubmit?.submitButtonLabel || 'Submit for Approval'}
        </AppButton>
      </div>
    ) : null;

  const tableProps = {
    ...crud.tableProps,
    ...(!hasDetailsPage ? { getRowUrl: undefined, getRowHref: undefined } : {}),
    ...(hasDetailsPage || propOnView
      ? { onView: handleViewAction }
      : hasQuickViewModal
      ? { onView: handleQuickView }
      : {}),
    ...(propOnClone ? { onClone: propOnClone } : {}),
    ...(propOnDelete ? { onDelete: propOnDelete } : {}),
    ...(propOnHistory ? { onHistory: propOnHistory } : {}),
    ...(defaultBulkActionsSection ? { bulkActionsSection: defaultBulkActionsSection } : {}),
    ...propTableProps,
    onEdit: propOnEdit || (hasEditModal
      ? (row) => {
          setEditingRecord(row);
          editModal.show();
        }
      : crud.tableProps?.onEdit),
  };

  const isViewportLocked = propTableProps?.viewportLocked !== undefined
    ? propTableProps.viewportLocked
    : viewportLocked;

  return (
    <ModuleGuard
      config={config}
      can={can}
      loading={resolvedPermissionsLoading || crud?.companyLoading}
      apiError={crud?.apiError}
    >
      <div className={isViewportLocked ? 'crud-page-viewport' : ''}>
        {/* 1. Page Title Heading at Top (pass title={false} when embedded inside a tab hub) */}
        {title !== false && <PageTitle title={title || config.title} />}

        {/* 2 & 3. Mobile Sticky Header (Filter Strip + Action Toolbar) */}
        <div className="crud-mobile-sticky-controls">
          <CrudFilterPanel
            {...crud.filterProps}
            onResetFilters={crud.handleResetFilters}
            extraFilters={extraFilters || crud.filterProps?.extraFilters}
            totalFilterCount={crud.totalFilterCount}
            guideId={resolvedGuideId ? `${resolvedGuideId}.filters` : undefined}
            guideFilterAliases={resolvedFilterAliases}
            defaultCollapsed={
              defaultCollapsedFilters !== undefined
                ? defaultCollapsedFilters
                : config?.defaultCollapsedFilters !== undefined
                ? config.defaultCollapsedFilters
                : true
            }
          />

          <Row className="g-0 mb-1 mb-md-2 crud-action-row">
            <Col xs={12}>
              <CrudHeaderActions
                config={config}
                guideId={resolvedGuideId ? `${resolvedGuideId}.filters` : undefined}
                hasFilters={crud.totalFilterCount > 0}
                activeFilterCount={crud.activeFilterCount}
                onResetFilters={crud.handleResetFilters}
                canCreate={effectiveCanCreate}
                onCreateClick={effectiveOnCreateClick}
                createLabel={effectiveCreateLabel}
                createOptions={createOptions}
                canAuditViewModel={hasModelHistory && can.auditViewModel}
                onOpenHistory={crud.recordActions?.modelHistoryModal?.show}
                canExport={effectiveCanExport}
                onExport={crud.handleExport}
                exportFormat={crud.exportFormat}
                exportCan={can}
                reportExport={reportExport}
                canBulkUpload={effectiveCanBulkUpload}
                onBulkUpload={bulkUploadModal.show}
                onBulkHistory={bulkHistoryModal.show}
                onBulkSubmit={canBulkSubmitAction ? bulkSubmitModal.show : null}
                selectedCount={bulkSubmitIds.length}
                bulkCan={can}
                bulkDisabled={effectiveBulkDisabled}
                bulkExtraItems={bulkUpload?.extraItems}
                bulkLabel={bulkUpload?.label}
                bulkVariant={bulkUpload?.variant}
                bulkGuideId={bulkUpload?.guideId}
                bulkUploadGuideId={bulkUpload?.uploadGuideId}
                bulkInDrawer={Boolean(bulkUpload?.inDrawer)}
                leadingActions={leadingActions}
                preActions={effectivePreActions}
                extraActions={extraActions}
                secondaryActions={secondaryActions}
                alwaysDrawer={alwaysDrawer}
              />
            </Col>
          </Row>
        </div>

        {/* Declarative KPI / Analytics Stats Strip above Table */}
        {resolvedStatsStrip && (() => {
          if (React.isValidElement(resolvedStatsStrip)) {
            return <div className="crud-stats-strip mb-2">{resolvedStatsStrip}</div>;
          }
          if (Array.isArray(resolvedStatsStrip)) {
            return (
              <div className="crud-stats-strip mb-2">
                <KpiStrip items={resolvedStatsStrip} />
              </div>
            );
          }
          if (typeof resolvedStatsStrip === 'object') {
            if (resolvedStatsStrip.collapsible) {
              return (
                <div className={`crud-stats-strip${statsDrawerOpen ? ' mb-2' : ''}`}>
                  <AnalyticsDrawerStrip
                    items={resolvedStatsStrip.items || []}
                    minWidth={resolvedStatsStrip.minWidth}
                    open={statsDrawerOpen}
                    onToggle={handleToggleStatsDrawer}
                    showToggle={false}
                    label={resolvedStatsStrip.label || 'Analytics'}
                    loading={Boolean(resolvedStatsStrip.loading)}
                    className=""
                  >
                    {resolvedStatsStrip.children}
                  </AnalyticsDrawerStrip>
                </div>
              );
            }
            return (
              <div className="crud-stats-strip mb-2">
                <KpiStrip items={resolvedStatsStrip.items || []} minWidth={resolvedStatsStrip.minWidth} />
              </div>
            );
          }
          return null;
        })()}

        {/* Optional Top Content above Table (e.g. Analytics Summary Cards, Metric Strips) */}
        {beforeTable && <div className="crud-before-table">{beforeTable}</div>}

        {/* 4. Data Section: SmartTableSection (default) | CrudTreeTable (tree) | CrudGroupedTable (grouped) */}
        {(() => {
          const effectiveIsNavigation = propIsNavigation !== undefined ? propIsNavigation : hasDetailsPage;
          const effectiveOnRowClick = hasDetailsPage
            ? handleViewNavigation
            : (propOnRowClick !== undefined ? propOnRowClick : (hasQuickViewModal ? handleQuickView : null));

          const sharedSectionProps = {
            title: tableTitle !== undefined ? tableTitle : 'All Records',
            titleIcon: titleIcon || config?.icon || config?.titleIcon || 'solar:settings-minimalistic-broken',
            columns,
            actions,
            can,
            isNavigation: effectiveIsNavigation,
            onRowClick: effectiveOnRowClick,
            showRowSpinner: !hasDetailsPage,
            rowClassName: hasDetailsPage ? 'entity-list-row cursor-pointer' : 'entity-list-row',
            emptyText: emptyText || config?.emptyText || `No ${config.title?.toLowerCase() || 'records'} found.`,
            viewportLocked: isViewportLocked,
            ...tableProps,
            guideId: tableProps.guideId || (resolvedGuideId ? `${resolvedGuideId}.list` : undefined),
          };

          if (viewMode === 'tree') {
            const resolvedTree = treeProps?.tree || tree || null;
            const { data: tableData, ...restShared } = sharedSectionProps;
            const shouldUseTreeFlatRows = Boolean(resolvedTree && treeProps?.data === undefined);
            return (
              <Row className="g-0 crud-table-row">
                <Col xl={12}>
                  <CrudTreeTable
                    {...restShared}
                    {...(shouldUseTreeFlatRows ? {} : { data: tableData })}
                    rowClassName={hasDetailsPage ? 'account-tree-row cursor-pointer' : 'account-tree-row'}
                    {...(treeProps || {})}
                    tree={resolvedTree}
                  />
                </Col>
              </Row>
            );
          }

          if (viewMode === 'grouped') {
            return (
              <Row className="g-0 crud-table-row">
                <Col xl={12}>
                  <CrudGroupedTable
                    {...sharedSectionProps}
                    {...(groupedProps || {})}
                  />
                </Col>
              </Row>
            );
          }

          return (
            <Row className="g-0 crud-table-row">
              <Col xl={12}>
                <SmartTableSection {...sharedSectionProps} />
              </Col>
            </Row>
          );
        })()}
      </div>

      {children}

      {/* Create Modal: Explicit component or auto-generated from formConfig */}
      {effectiveCanCreate && (
        CreateModal ? (
          <CreateModal
            show={createModal.open}
            onHide={createModal.hide}
            onSubmit={handleCreate}
            submitting={submitting}
            guideId={config?.formGuideId || (resolvedGuideId ? `${resolvedGuideId}.create` : undefined)}
            {...(createModalProps || {})}
          />
        ) : (formConfig || config?.formConfig) && createModal.open ? (
          <CrudFormModal
            show={createModal.open}
            onHide={createModal.hide}
            formConfig={formConfig || config?.formConfig}
            title={`Create ${config?.modelName || 'Record'}`}
            onSubmit={handleCreate}
            submitting={submitting}
            submitLabel={`Create ${config?.modelName || 'Record'}`}
            guideId={resolvedGuideId ? `${resolvedGuideId}.create` : undefined}
          />
        ) : null
      )}

      {/* Edit Modal: Explicit component or auto-generated from formConfig */}
      {EditModal ? (
        <EditModal
          show={editModal.open}
          onHide={() => {
            editModal.hide();
            setEditingRecord(null);
          }}
          record={editingRecord}
          recordId={getRecordId(editingRecord)}
          onSubmit={handleEdit}
          submitting={submitting}
          guideId={config?.formGuideId || (resolvedGuideId ? `${resolvedGuideId}.edit` : undefined)}
          {...(editModalProps || {})}
        />
      ) : resolvedFormConfig && editModal.open ? (
        <CrudFormModal
          show={editModal.open}
          onHide={() => {
            editModal.hide();
            setEditingRecord(null);
          }}
          formConfig={resolvedFormConfig}
          record={
            shouldFetchEditDetail
              ? fetchedEditDetail || (editDetailLoading ? null : editingRecord)
              : editingRecord
          }
          isEdit={true}
          title={`Edit ${config?.modelName || 'Record'}`}
          onSubmit={handleEdit}
          submitting={submitting}
          submitDisabled={shouldFetchEditDetail && editDetailLoading && !fetchedEditDetail}
          submitLabel="Save Changes"
          guideId={resolvedGuideId ? `${resolvedGuideId}.edit` : undefined}
        />
      ) : null}


      {/* Quick-View Detail Modal (Arch B: declarative detailConfig) */}
      {hasQuickViewModal && viewModal.open && (
        <CrudDetailModal
          show={viewModal.open}
          onHide={() => {
            viewModal.hide();
            setViewingRecord(null);
          }}
          record={shouldFetchViewDetail ? fetchedViewDetail || viewingRecord : viewingRecord}
          detailConfig={resolvedDetailConfig}
          config={config}
          can={can}
          loading={shouldFetchViewDetail && viewDetailLoading && !fetchedViewDetail}
          onEdit={
            hasEditModal && can?.update
              ? (rec) => {
                  setEditingRecord(rec);
                  editModal.show();
                }
              : undefined
          }
          onHistory={
            crud.recordActions?.openHistory
              ? (rec) => crud.recordActions.openHistory(rec)
              : undefined
          }
          guideId={resolvedGuideId ? `${resolvedGuideId}.detail` : undefined}
        />
      )}

      {/* Global Bulk Submit Modal (Draft Documents) */}
      {canBulkSubmitAction && bulkSubmitModal.open && (
        <BulkSubmitModal
          show={bulkSubmitModal.open}
          onHide={bulkSubmitModal.hide}
          api={resolvedBulkApi}
          company={crud.company}
          spec={bulkSubmit.spec}
          ids={bulkSubmitIds}
          documentLabel={bulkSubmit.documentLabel || config?.modelName?.toLowerCase() || 'document'}
          title={bulkSubmit.title || `Bulk Submit ${config?.modelName || 'Document'}s`}
          onCompleted={(job) => {
            crud.refetch();
            bulkSubmit.onCompleted?.(job);
          }}
        />
      )}

      {/* Global Record History & Model History Modals */}
      <ModuleActionModals recordActions={crud.recordActions} />

      {/* Global Enterprise Bulk Upload Modal (Excel, CSV, JSON) */}
      {resolvedBulkApi && canBulkUpload && bulkUploadModal.open && (
        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          api={resolvedBulkApi}
          company={crud.company}
          can={can}
          title={bulkUpload?.title || `Bulk Upload ${config?.modelName || 'Record'}s`}
          templateParams={bulkUpload?.templateParams}
          settings={bulkUpload?.settings}
          onFixRows={bulkUpload?.onFixRows}
          onCompleted={(job) => {
            crud.refetch();
            bulkUpload?.onCompleted?.(job);
          }}
        />
      )}

      {/* Global Bulk Upload Job History Modal */}
      {resolvedBulkApi && bulkHistoryModal.open && (
        <BulkJobHistoryModal
          show={bulkHistoryModal.open}
          onHide={bulkHistoryModal.hide}
          api={resolvedBulkApi}
          company={crud.company}
          title={bulkUpload?.historyTitle || `${config?.modelName || 'Record'} Bulk Upload History`}
          onCompleted={(job) => {
            crud.refetch();
            bulkUpload?.onHistoryCompleted?.(job);
          }}
        />
      )}

      {/* Global Details Navigation & Creation Redirecting Overlay */}
      <CrudRedirectOverlay
        show={isRedirecting}
        title={redirectMeta?.title}
        message={redirectMeta?.message}
        modelName={config.modelName}
      />
    </ModuleGuard>
  );
}
