'use client';

import { useMemo, useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissionStore, useFeaturePermissions } from '@/context/PermissionsStore';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { useModal } from './useModalView';
import { useRecordActions } from './useRecordActions';
import { useSubTableState } from './useSubTableState';
import { showToast } from '../utils/toast';
import { handleFormError } from '../utils/handleFormError';
import { normalizePaginatedResponse } from '../utils/normalizeErpData';

/**
 * Universal Tab Sub-Module Hook: useCrudTab
 *
 * Encapsulates the entire lifecycle of a child collection or embedded tab:
 * - Scoped RBAC permissions for the tab feature via usePermissionStore
 * - Dual-gating with parent record state (`parentRecord.can_edit`)
 * - Non-destructive URL namespacing (`${tableKey}_page`, `${tableKey}_page_size`, `${tableKey}_search`)
 * - Data fetching via TanStack Query with automatic parameter resolution
 * - Centralized modal management (Create, Edit, Bulk Upload, Delete Confirm, Audit History)
 * - Declarative rowActions and headerActions derivation directly from tab.config.js
 *
 * @param {object} config - Tab configuration descriptor (from defineTabConfig)
 * @param {object} api - API service for this sub-module
 * @param {object} [options={}] - Runtime options
 * @param {object} [options.parentRecord] - Parent entity record
 * @param {object} [options.extraFilters={}] - Additional filters to merge into queries
 * @param {number} [options.defaultPageSize] - Initial page size override
 * @param {object} [options.queryOptions={}] - TanStack Query options
 * @param {Function} [options.onMutationSuccess] - Callback invoked after create/edit/delete
 */
export function useCrudTab(config, api, options = {}) {
  const {
    parentRecord = null,
    extraFilters = {},
    defaultPageSize,
    queryOptions = {},
    onMutationSuccess,
  } = options;

  const queryClient = useQueryClient();
  const permissionStore = usePermissionStore();

  // 1. Parent Context & Keys
  const parentKey = config?.parentKey || 'header_id';
  const companyParamKey = config?.companyParamKey || 'company_id';
  const rowKey = config?.rowKey;
  const headerPk = parentRecord?.id ?? parentRecord?.pk;
  const companyId =
    parentRecord?.company_id ??
    (typeof parentRecord?.company === 'object' ? parentRecord?.company?.id : parentRecord?.company) ??
    parentRecord?.pay_period_information?.company_id ??
    (typeof parentRecord?.pay_period_information?.company === 'object' ? parentRecord?.pay_period_information?.company?.id : parentRecord?.pay_period_information?.company);

  // 2. Scoped RBAC Permissions for this Tab Sub-Module
  const featureKey = config?.featureName || config?.feature;
  const tabActions = useMemo(() => {
    if (!featureKey) return undefined;
    const registryEntry = FEATURES_REGISTRY[featureKey];
    return (
      config?.listPermissions ||
      config?.actions ||
      registryEntry?.actions || [
        'view',
        'create',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
      ]
    );
  }, [featureKey, config?.listPermissions, config?.actions]);

  const featureConfig = useMemo(() => {
    if (!featureKey) return null;
    return {
      featureName: featureKey,
      scopedPermissions: tabActions,
      actions: tabActions,
    };
  }, [featureKey, tabActions]);

  const { can: hookCan } = useFeaturePermissions(featureConfig, tabActions);

  const tabCan = useMemo(() => {
    if (options.can) return options.can;
    if (options.tabCan) return options.tabCan;

    const source = (featureKey && hookCan && Object.keys(hookCan).length > 0)
      ? hookCan
      : (featureKey && permissionStore?.getModuleCan ? permissionStore.getModuleCan(featureKey) : {});

    const normalized = { ...source };
    Object.entries(source).forEach(([k, v]) => {
      const snake = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      const camel = k.replace(/_([a-z])/g, (_, l) => l.toUpperCase());
      normalized[snake] = v;
      normalized[camel] = v;
    });

    const hasFormatPermission = Boolean(
      normalized.bulkUploadExcel ||
      normalized.bulkUploadCsv ||
      normalized.bulkUploadJson ||
      normalized.bulk_upload_excel ||
      normalized.bulk_upload_csv ||
      normalized.bulk_upload_json ||
      normalized['bulk-upload-excel'] ||
      normalized['bulk-upload-csv'] ||
      normalized['bulk-upload-json']
    );
    normalized.bulkUpload = hasFormatPermission;
    normalized.bulk_upload = hasFormatPermission;
    normalized['bulk-upload'] = hasFormatPermission;

    return normalized;
  }, [options.can, options.tabCan, featureKey, hookCan, permissionStore]);

  // Dual-gating rule: parent record must be editable if requiresParentEdit is true
  const effectiveParentCanEdit = config?.requiresParentEdit !== false
    ? Boolean(parentRecord?.can_edit !== false)
    : true;

  // 3. Namespaced URL Search & Pagination State
  const tableKey = config?.key || config?.tabKey || 'tab';
  const subTableState = useSubTableState({
    tableKey,
    syncUrl: true,
    defaultPageSize: defaultPageSize || config?.defaultPageSize || 20,
    searchKeys: config?.searchKeys || [],
    serverPagination: true,
  });

  // 4. TanStack Query for Sub-Module Data Fetching
  const queryKey = useMemo(() => [
    tableKey,
    headerPk,
    subTableState.currentPage,
    subTableState.pageSize,
    subTableState.searchText,
    companyId,
    extraFilters,
  ], [
    tableKey,
    headerPk,
    subTableState.currentPage,
    subTableState.pageSize,
    subTableState.searchText,
    companyId,
    extraFilters,
  ]);

  const {
    data: rawData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!headerPk || !api?.get) return { results: [], count: 0 };
      const params = {
        [parentKey]: headerPk,
        page: subTableState.currentPage,
        page_size: subTableState.pageSize,
        ...(subTableState.searchText ? { search: subTableState.searchText } : {}),
        ...(companyId ? { [companyParamKey]: companyId } : {}),
        ...extraFilters,
      };
      return api.get(params);
    },
    enabled: Boolean(headerPk && api?.get && tabCan?.view !== false),
    ...queryOptions,
  });

  // 5. Normalized Records & Counts (supports both flat DRF & nested ERP pagination envelopes)
  const normalizedTabPage = useMemo(
    () =>
      normalizePaginatedResponse(rawData, {
        page: subTableState.currentPage,
        pageSize: subTableState.pageSize,
      }),
    [rawData, subTableState.currentPage, subTableState.pageSize]
  );
  const records = normalizedTabPage.results;
  const totalRecords = normalizedTabPage.count;

  // 6. Modals Management
  const createModal = useModal();
  const editModal = useModal();
  const viewModal = useModal();
  const bulkUploadModal = useModal();
  const bulkHistoryModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Record Actions (Delete confirmation & Row History)
  const recordActions = useRecordActions({
    modelName: config?.modelName || 'Record',
    rowKey,
    deleteApiFn: api?.delete,
    historyApiFn: api?.getHistory,
    onDeleteSuccess: async () => {
      await refetch();
      queryClient.invalidateQueries({ queryKey: [tableKey] });
      onMutationSuccess?.();
    },
  });

  // 7. Mutations Handlers (supports `(payload, form)` for field-level server error mapping)
  const handleCreate = useCallback(async (payload, formArg = null) => {
    if (!api?.create) return;
    setSubmitting(true);
    try {
      const finalPayload = {
        [parentKey]: headerPk,
        ...(companyId ? { company_id: companyId } : {}),
        ...payload,
      };
      await api.create(finalPayload);
      showToast(`${config?.modelName || 'Record'} created successfully.`, 'success');
      createModal.hide();
      await refetch();
      queryClient.invalidateQueries({ queryKey: [tableKey] });
      onMutationSuccess?.();
    } catch (err) {
      handleFormError(
        err,
        formArg,
        `Failed to create ${config?.modelName?.toLowerCase() || 'record'}.`
      );
    } finally {
      setSubmitting(false);
    }
  }, [api, parentKey, headerPk, companyId, config?.modelName, createModal, refetch, queryClient, tableKey, onMutationSuccess]);

  const handleEdit = useCallback(async (arg1, arg2) => {
    if (!api?.update) return;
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
      } else {
        payload = arg1;
        formArg = arg2;
      }
    }

    const targetId =
      explicitId ??
      (rowKey ? selectedRecord?.[rowKey] : undefined) ??
      selectedRecord?.id ??
      selectedRecord?.pk;
    if (!targetId) return;

    setSubmitting(true);
    try {
      await api.update(targetId, payload);
      showToast(`${config?.modelName || 'Record'} updated successfully.`, 'success');
      editModal.hide();
      setSelectedRecord(null);
      await refetch();
      queryClient.invalidateQueries({ queryKey: [tableKey] });
      onMutationSuccess?.();
    } catch (err) {
      handleFormError(
        err,
        formArg,
        `Failed to update ${config?.modelName?.toLowerCase() || 'record'}.`
      );
    } finally {
      setSubmitting(false);
    }
  }, [api, rowKey, selectedRecord, config?.modelName, editModal, refetch, queryClient, tableKey, onMutationSuccess]);

  // 8. Declarative Row Actions for CrudSubTable
  const rowActions = useMemo(() => {
    const actions = [];
    const declared = config?.listActions || ['edit', 'delete', 'history'];

    if (declared.includes('view')) {
      actions.push({
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'info',
        onClick: (row) => {
          setViewingRecord(row);
          viewModal.show();
        },
      });
    }

    if (declared.includes('edit')) {
      actions.push({
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'primary',
        hidden: () => !Boolean(tabCan?.update),
        disabled: (row) => !effectiveParentCanEdit || (row?.can_edit === false),
        onClick: (row) => {
          setSelectedRecord(row);
          editModal.show();
        },
      });
    }

    if (declared.includes('history')) {
      actions.push({
        key: 'history',
        label: 'Audit History',
        icon: 'solar:history-broken',
        variant: 'secondary',
        hidden: () => !Boolean(tabCan?.auditView ?? tabCan?.['audit-view'] ?? tabCan?.audit_view),
        onClick: (row) => {
          recordActions.openHistory(row);
        },
      });
    }

    if (declared.includes('delete')) {
      actions.push({
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'danger',
        hidden: () => !Boolean(tabCan?.delete),
        disabled: (row) => !effectiveParentCanEdit || (row?.can_delete === false),
        onClick: (row) => {
          recordActions.openDelete(row);
        },
      });
    }

    return actions;
  }, [config?.listActions, tabCan, effectiveParentCanEdit, viewModal, editModal, recordActions]);

  // 9. Declarative Header Action Flags
  const canCreate = Boolean(tabCan?.create && effectiveParentCanEdit);
  const canBulkUpload = Boolean(
    (tabCan?.bulkUploadExcel ||
      tabCan?.bulkUploadCsv ||
      tabCan?.bulkUploadJson ||
      tabCan?.bulk_upload_excel ||
      tabCan?.bulk_upload_csv ||
      tabCan?.bulk_upload_json ||
      tabCan?.['bulk-upload-excel'] ||
      tabCan?.['bulk-upload-csv'] ||
      tabCan?.['bulk-upload-json']) &&
    effectiveParentCanEdit
  );
  const canExport = Boolean(tabCan?.export || tabCan?.excel_export);
  const canModelHistory = Boolean(
    tabCan?.auditViewModel || tabCan?.audit_view_model || tabCan?.['audit-view-model']
  );

  return {
    config,
    api,
    parentRecord,
    headerPk,
    companyId,
    parentKey,
    tabCan,
    can: tabCan,
    effectiveParentCanEdit,
    records,
    totalRecords,
    loading: isLoading && records.length === 0,
    isFetching,
    error,
    refetch,
    subTableState,
    createModal,
    editModal,
    viewModal,
    bulkUploadModal,
    bulkHistoryModal,
    selectedRecord,
    setSelectedRecord,
    viewingRecord,
    setViewingRecord,
    submitting,
    recordActions,
    handleCreate,
    handleEdit,
    rowActions,
    canCreate,
    canBulkUpload,
    canExport,
    canModelHistory,
  };
}

export default useCrudTab;
