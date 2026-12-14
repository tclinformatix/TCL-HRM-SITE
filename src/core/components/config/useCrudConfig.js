'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { erpHttp } from '@/utils/httpClient';
import { useCompanySolver } from '../../hooks/useCompanySolver';
import { useModal } from '../../hooks/useModalView';
import { zodResolver } from '../../utils/zodResolver';
import { showToast } from '../../utils/toast';
import { handleFormError } from '../../utils/handleFormError';
import { buildInitialFormValues } from '../form/CrudFormModal';
import {
  detectSentinelPlaceholder,
  isNotFoundConfigError,
  resolveFormConfigWithLookups,
  unwrapConfigLookups,
  unwrapConfigRecord,
} from './configHelpers';

const DEFAULT_ERP_COMPANY_UTILS_URL =
  '/api/accounting/accounting-utils/journal-entries/utils/';

const defaultErpCompanyUtils = () =>
  erpHttp.get(DEFAULT_ERP_COMPANY_UTILS_URL, { params: { static: 'true' } });

/**
 * Headless state & query engine for Architecture F (Company-Singleton Configuration).
 *
 * Encapsulates:
 * - Declarative RBAC via `useFeaturePermissions` (or explicit `can` override for embedded panels)
 * - Company scoping via `useCompanySolver` (or controlled `companyId` in embedded mode)
 * - TanStack Query config load with graceful 404 (and optional 400) init state
 * - Optional lookups & readiness status queries + `-1` sentinel detection
 * - RHF + `@/core` `zodResolver` form lifecycle with guarded resets
 * - View/Edit mode transitions, save mutation with `handleFormError`, optional delete mutation,
 *   and Model/Record audit history modal triggers
 */
export function useCrudConfig({
  config,
  api,
  formConfig,
  companyId: controlledCompanyId,
  companies: propCompanies,
  companyUtilsApi,
  can: propCan,
  embedded = false,
  companyParamKey: propCompanyParamKey,
  companyPayloadKey = 'company',
  treat400AsEmpty = false,
  autoEnterEditOnEmpty = true,
  fetchLookups = true,
  sentinelKeys = ['accounts'],
  blockSaveOnSentinel = false,
  sentinelBlockMessage = 'Company Accounting Configuration must be created before saving this configuration.',
  saveSuccessMessage,
  saveErrorMessage = 'Failed to save configuration.',
  deleteSuccessMessage,
  deleteErrorMessage = 'Failed to delete configuration.',
  onSaveSuccess,
  onDeleteSuccess,
  queryOptions = {},
} = {}) {
  const queryClient = useQueryClient();

  const queryPrefix = config?.queryKey || config?.featureName || 'crud-config';
  const companyParamKey = propCompanyParamKey || config?.companyParamKey || 'company';
  const modelLabel = config?.modelName || config?.title || 'Configuration';

  // 1. RBAC Permissions
  const scopedActions = config?.listPermissions || config?.actions;
  const scopedConfig = useMemo(
    () =>
      !propCan && config && scopedActions
        ? { ...config, scopedPermissions: scopedActions, actions: scopedActions }
        : !propCan
        ? config
        : null,
    [propCan, config, scopedActions]
  );

  const { loading: hookPermissionsLoading, can: hookCan } = useFeaturePermissions(
    scopedConfig,
    propCan ? undefined : scopedActions
  );

  const can = propCan || hookCan || {};
  const permissionsLoading = propCan ? false : hookPermissionsLoading;
  const canView = can.view !== false;
  const canSave = Boolean(can.update || can.create);
  const canDelete = Boolean(can.delete);
  const canAuditModel = Boolean(can.auditViewModel);
  const canAuditRecord = Boolean(can.auditView);

  // 2. Company Context (controlled when embedded + companyId provided, else useCompanySolver)
  const resolvedCompanyUtilsApi = useMemo(() => {
    if (typeof companyUtilsApi === 'function') return companyUtilsApi;
    if (typeof api?.getCompanies === 'function') return () => api.getCompanies();
    if (typeof api?.getUtils === 'function') return (params) => api.getUtils(params || { static: 'true' });
    return defaultErpCompanyUtils;
  }, [companyUtilsApi, api]);

  const isControlledCompany = Boolean(embedded && controlledCompanyId !== undefined);
  const solver = useCompanySolver({
    utilsApi: isControlledCompany ? undefined : resolvedCompanyUtilsApi,
    companies: propCompanies,
    companyId: controlledCompanyId,
    urlKey: companyParamKey,
    autoSelectSingle: true,
    autoSelectFirst: !embedded,
    syncUrl: !embedded,
    enabled: !isControlledCompany,
  });

  const companyId = isControlledCompany ? String(controlledCompanyId || '') : solver.companyId;
  const companies = solver.companies;
  const selectedCompany = solver.selectedCompany;
  const companyLoading = isControlledCompany ? false : solver.loading;

  // 3. Config Singleton Query (handles 404 -> null cleanly)
  const configFetcher = useMemo(() => {
    if (typeof api?.getConfig === 'function') return api.getConfig;
    if (typeof api?.fetch === 'function') return api.fetch;
    if (typeof api?.get === 'function') return api.get;
    return null;
  }, [api]);

  const configQueryKey = useMemo(
    () => [queryPrefix, 'config', companyId],
    [queryPrefix, companyId]
  );

  const {
    data: rawConfigData,
    isLoading: configLoading,
    isFetching: configFetching,
    error: configError,
    refetch: refetchConfig,
  } = useQuery({
    queryKey: configQueryKey,
    queryFn: async () => {
      if (!configFetcher || !companyId) return null;
      try {
        const res = await configFetcher(companyId);
        return unwrapConfigRecord(res);
      } catch (err) {
        if (isNotFoundConfigError(err, { treat400AsEmpty })) {
          return null;
        }
        throw err;
      }
    },
    enabled: Boolean(companyId && canView && !permissionsLoading && configFetcher),
    retry: false,
    ...queryOptions,
  });

  const record = rawConfigData ?? null;
  const hasSavedConfig = Boolean(record);

  // 4. Optional Lookups Query (System B /lookups/ or company-scoped /utils/)
  const lookupsFetcher = useMemo(() => {
    if (!fetchLookups) return null;
    if (typeof api?.lookups === 'function') return api.lookups;
    if (typeof api?.getLookups === 'function') return api.getLookups;
    if (typeof api?.getCompanyUtils === 'function') return api.getCompanyUtils;
    if (typeof api?.getUtils === 'function' && api?.getCompanies) return api.getUtils;
    return null;
  }, [api, fetchLookups]);

  const lookupsQueryKey = useMemo(
    () => [queryPrefix, 'lookups', companyId],
    [queryPrefix, companyId]
  );

  const {
    data: rawLookupsData,
    isLoading: lookupsLoading,
    refetch: refetchLookups,
  } = useQuery({
    queryKey: lookupsQueryKey,
    queryFn: async () => {
      if (!lookupsFetcher || !companyId) return {};
      return lookupsFetcher(companyId);
    },
    enabled: Boolean(companyId && canView && !permissionsLoading && lookupsFetcher),
    staleTime: 60 * 1000,
  });

  const hasSentinel = useMemo(
    () => detectSentinelPlaceholder(rawLookupsData, sentinelKeys),
    [rawLookupsData, sentinelKeys]
  );

  const lookups = useMemo(
    () => unwrapConfigLookups(rawLookupsData),
    [rawLookupsData]
  );

  // 5. Optional Readiness / Status Query (e.g. Payroll Accounting Config status banner)
  const hasStatusFetcher = typeof api?.getConfigStatus === 'function';
  const statusQueryKey = useMemo(
    () => [queryPrefix, 'status', companyId],
    [queryPrefix, companyId]
  );

  const {
    data: statusData = null,
    isLoading: statusLoading,
    refetch: refetchStatus,
  } = useQuery({
    queryKey: statusQueryKey,
    queryFn: () => api.getConfigStatus(companyId),
    enabled: Boolean(companyId && canView && !permissionsLoading && hasStatusFetcher),
    staleTime: 30 * 1000,
  });

  // 6. Resolved Declarative FormConfig (enriches lookupKind / functional options)
  const resolvedFormConfig = useMemo(
    () =>
      resolveFormConfigWithLookups(formConfig, {
        lookups,
        companyId,
        selectedCompany,
        record,
        statusData,
      }),
    [formConfig, lookups, companyId, selectedCompany, record, statusData]
  );

  const activeSchema =
    (hasSavedConfig && resolvedFormConfig?.editSchema) || resolvedFormConfig?.schema;

  // 7. React Hook Form Instance (with @/core zodResolver)
  const form = useForm({
    resolver: activeSchema ? zodResolver(activeSchema) : undefined,
    defaultValues: buildInitialFormValues(resolvedFormConfig, record, hasSavedConfig),
  });

  const { reset } = form;
  const [isEditing, setIsEditing] = useState(false);

  // Sync form state & View/Edit mode when company or loaded record identity changes
  const syncedKeyRef = useRef(null);
  const recordIdentity = hasSavedConfig
    ? `saved:${companyId}:${record?.id ?? record?.pk ?? 'singleton'}:${record?.updated_at ?? ''}`
    : `empty:${companyId}:${configError ? 'err' : 'init'}:${canSave ? 'w' : 'r'}`;

  useEffect(() => {
    if (!companyId) {
      syncedKeyRef.current = null;
      setIsEditing(false);
      return;
    }
    if (configLoading) return;
    if (syncedKeyRef.current === recordIdentity) return;

    syncedKeyRef.current = recordIdentity;
    if (hasSavedConfig) {
      reset(buildInitialFormValues(resolvedFormConfig, record, true));
      setIsEditing(false);
    } else if (!configError) {
      reset(buildInitialFormValues(resolvedFormConfig, null, false));
      setIsEditing(Boolean(autoEnterEditOnEmpty && canSave));
    }
  }, [
    companyId,
    configLoading,
    recordIdentity,
    hasSavedConfig,
    record,
    configError,
    autoEnterEditOnEmpty,
    canSave,
    resolvedFormConfig,
    reset,
  ]);

  const startEdit = useCallback(() => {
    reset(buildInitialFormValues(resolvedFormConfig, record, hasSavedConfig));
    setIsEditing(true);
  }, [reset, resolvedFormConfig, record, hasSavedConfig]);

  const cancelEdit = useCallback(() => {
    reset(buildInitialFormValues(resolvedFormConfig, record, hasSavedConfig));
    if (hasSavedConfig || !autoEnterEditOnEmpty) {
      setIsEditing(false);
    }
  }, [reset, resolvedFormConfig, record, hasSavedConfig, autoEnterEditOnEmpty]);

  const handleCompanyChange = useCallback(
    (nextVal) => {
      syncedKeyRef.current = null;
      setIsEditing(false);
      solver.handleCompanyChange(nextVal);
    },
    [solver]
  );

  // 8. Reload Helper
  const reload = useCallback(async () => {
    const tasks = [refetchConfig()];
    if (lookupsFetcher) tasks.push(refetchLookups());
    if (hasStatusFetcher) tasks.push(refetchStatus());
    await Promise.all(tasks);
  }, [refetchConfig, refetchLookups, refetchStatus, lookupsFetcher, hasStatusFetcher]);

  // 9. Save Mutation
  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const finalPayload =
        companyPayloadKey && payload?.[companyPayloadKey] === undefined
          ? { [companyPayloadKey]: companyId, ...payload }
          : payload;

      if (typeof api?.save === 'function') {
        return api.save(finalPayload);
      }
      if (typeof api?.setConfig === 'function') {
        return api.setConfig(finalPayload);
      }
      if (hasSavedConfig && typeof api?.update === 'function') {
        return api.update(record?.id ?? record?.pk, finalPayload);
      }
      if (typeof api?.create === 'function') {
        return api.create(finalPayload);
      }
      throw new Error(
        `[useCrudConfig] No save/setConfig/create/update method implemented on API for "${queryPrefix}".`
      );
    },
  });

  const handleSave = useCallback(
    async (payload, formArg = form) => {
      if (!companyId) return;
      if (blockSaveOnSentinel && hasSentinel) {
        showToast(sentinelBlockMessage, 'warning');
        return;
      }

      try {
        const res = await saveMutation.mutateAsync(payload);
        showToast(
          saveSuccessMessage || `${modelLabel} saved successfully.`,
          'success'
        );
        syncedKeyRef.current = null;
        setIsEditing(false);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: configQueryKey }),
          ...(hasStatusFetcher
            ? [queryClient.invalidateQueries({ queryKey: statusQueryKey })]
            : []),
        ]);
        await onSaveSuccess?.({ res, payload, companyId });
      } catch (err) {
        handleFormError(err, formArg, saveErrorMessage);
      }
    },
    [
      companyId,
      blockSaveOnSentinel,
      hasSentinel,
      sentinelBlockMessage,
      saveMutation,
      saveSuccessMessage,
      modelLabel,
      queryClient,
      configQueryKey,
      hasStatusFetcher,
      statusQueryKey,
      onSaveSuccess,
      form,
      saveErrorMessage,
    ]
  );

  // 10. Optional Delete Mutation
  const deleteModal = useModal();
  const deleteMutation = useMutation({
    mutationFn: async () => {
      const targetId = record?.id ?? record?.pk;
      if (typeof api?.delete === 'function') {
        return api.delete(targetId);
      }
      if (typeof api?.remove === 'function') {
        return api.remove(targetId);
      }
      throw new Error(`[useCrudConfig] api.delete is not implemented for "${queryPrefix}".`);
    },
  });

  const handleConfirmDelete = useCallback(async () => {
    try {
      await deleteMutation.mutateAsync();
      showToast(
        deleteSuccessMessage || `${modelLabel} deleted successfully.`,
        'success'
      );
      deleteModal.hide();
      syncedKeyRef.current = null;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: configQueryKey }),
        ...(hasStatusFetcher
          ? [queryClient.invalidateQueries({ queryKey: statusQueryKey })]
          : []),
      ]);
      await onDeleteSuccess?.({ companyId });
    } catch (err) {
      showToast(err?.message || deleteErrorMessage, 'danger');
    }
  }, [
    deleteMutation,
    deleteSuccessMessage,
    modelLabel,
    deleteModal,
    queryClient,
    configQueryKey,
    hasStatusFetcher,
    statusQueryKey,
    onDeleteSuccess,
    companyId,
    deleteErrorMessage,
  ]);

  // 11. Audit History Modals
  const modelHistoryModal = useModal();
  const recordHistoryModal = useModal();

  const modelHistoryFetcher = api?.getModelHistory || api?.modelHistory || null;
  const recordHistoryFetcher = useMemo(() => {
    if (typeof api?.getHistory !== 'function') return null;
    const targetId = record?.id ?? record?.pk;
    if (!targetId) return null;
    return () => api.getHistory(targetId);
  }, [api, record]);

  return {
    config,
    api,
    can,
    canView,
    canSave,
    canDelete,
    canAuditModel,
    canAuditRecord,
    permissionsLoading,
    companies,
    companyId,
    selectedCompany,
    companyLoading,
    handleCompanyChange,
    record,
    hasSavedConfig,
    lookups,
    hasSentinel,
    statusData,
    loading: Boolean(configLoading || (lookupsLoading && !rawLookupsData)),
    configLoading,
    configFetching,
    lookupsLoading,
    statusLoading,
    configError,
    resolvedFormConfig,
    form,
    isEditing,
    setIsEditing,
    startEdit,
    cancelEdit,
    submitting: saveMutation.isPending,
    handleSave,
    deleting: deleteMutation.isPending,
    deleteModal,
    handleConfirmDelete,
    modelHistoryModal,
    recordHistoryModal,
    modelHistoryFetcher,
    recordHistoryFetcher,
    reload,
  };
}

export default useCrudConfig;
