'use client';

import { useState, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from './useModalView';
import { useRecordActions } from './useRecordActions';
import { showToast } from '../utils/toast';
import downloadBlob from '@/utils/downloadBlob';
import { openPdfBlob } from '@/utils/openPdfBlob';
import { handleFormError } from '../utils/handleFormError';

/**
 * Universal Hook for Declarative CRUD Details Pages.
 *
 * Encapsulates the complete details page lifecycle:
 * - Extracts record ID from route parameters (or explicit argument)
 * - Evaluates declarative RBAC permissions via PermissionsStore
 * - Queries record data with TanStack Query
 * - Configures record actions (Delete confirmation modal, Record audit history, Model history)
 * - Resolves record Title and Subtitle without defensive fallback guessing ladders
 * - Generates workflow action handlers (submit, approve, reject, cancel, reverse, etc.)
 * - Manages EditModal lifecycle and submission states
 *
 * @param {object} options
 * @param {object} options.config - Central module config descriptor (from defineModuleConfig)
 * @param {object} options.api - Module API service
 * @param {string|number} [options.recordId] - Explicit record ID (defaults to useParams().id)
 * @param {string|Function} [options.title] - Override title or formatter function
 * @param {string|Function} [options.subtitle] - Override subtitle or formatter function
 * @param {Record<string, Function>} [options.customHandlers={}] - Custom or overridden action callbacks
 * @param {Function} [options.onDeleteSuccess] - Callback after record is deleted
 * @param {Function} [options.onUpdateSuccess] - Callback after record is updated
 * @param {object} [options.queryOptions={}] - Additional options for TanStack Query
 * @returns {object} Details state, handlers, modals, permissions, and metadata
 */
export function useCrudDetails({
  config,
  detailConfig,
  detailsConfig,
  api,
  recordId,
  title: propTitle,
  subtitle: propSubtitle,
  status: propStatus,
  status_display: propStatusDisplay,
  customHandlers = {},
  onDeleteSuccess,
  onUpdateSuccess,
  onSignatorySuccess,
  queryOptions = {},
} = {}) {
  const dConfig = detailsConfig || detailConfig || {};
  const params = useParams();

  const router = useRouter();
  const queryClient = useQueryClient();

  // 1. Resolve Record ID (explicit recordId -> config.idParam -> params.id -> params.pk -> single dynamic route param)
  const explicitIdParam = config?.idParam || dConfig?.idParam;
  const id = useMemo(() => {
    if (recordId !== undefined) return recordId;
    if (explicitIdParam && params?.[explicitIdParam] !== undefined) {
      return params[explicitIdParam];
    }
    if (params?.id !== undefined) return params.id;
    if (params?.pk !== undefined) return params.pk;
    if (params && typeof params === 'object') {
      const dynamicValues = Object.values(params).filter(
        (val) => val !== undefined && val !== null && val !== ''
      );
      if (dynamicValues.length === 1) return dynamicValues[0];
    }
    return undefined;
  }, [recordId, explicitIdParam, params]);

  // 2. Declarative RBAC Permissions (Details Page)
  const detailsActions = config?.detailsPermissions || config?.actions;
  const scopedConfig = useMemo(
    () =>
      config && detailsActions
        ? { ...config, scopedPermissions: detailsActions, actions: detailsActions }
        : config,
    [config, detailsActions]
  );
  const { loading: permissionsLoading, can } = useFeaturePermissions(scopedConfig, detailsActions);

  // 3. TanStack Query for Record Details
  const [isDeleted, setIsDeleted] = useState(false);
  const queryKey = useMemo(
    () => [config?.queryKey || config?.featureName || 'module', 'details', id],
    [config?.queryKey, config?.featureName, id]
  );

  const {
    data: record,
    isLoading: dataLoading,
    error,
    refetch: reload,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      if (typeof api?.getById !== 'function') {
        throw new Error(
          `[useCrudDetails] api.getById is not implemented for module "${config?.featureName || 'unknown'}".`
        );
      }
      return api.getById(id);
    },
    enabled: Boolean(
      !isDeleted &&
        id &&
        Boolean(can?.view) &&
        (queryOptions.enabled !== undefined ? queryOptions.enabled : true)
    ),
    ...queryOptions,
  });

  // 4. Edit Modal & Form State
  const editModal = useModal();
  const [submitting, setSubmitting] = useState(false);

  // 5. Global Record Action Modals (History, Delete)
  const moduleQueryKey = config?.queryKey || config?.featureName;
  const finalizeDelete = useCallback(() => {
    setIsDeleted(true);
    queryClient.cancelQueries({ queryKey });
    queryClient.removeQueries({ queryKey });
    if (moduleQueryKey) {
      queryClient.invalidateQueries({
        queryKey: [moduleQueryKey],
        predicate: (q) => !(q.queryKey?.[1] === 'details' && String(q.queryKey?.[2]) === String(id)),
      });
    }
    if (typeof onDeleteSuccess === 'function') {
      onDeleteSuccess();
    } else if (config?.basePath) {
      router.push(config.basePath);
    }
  }, [queryClient, queryKey, moduleQueryKey, id, onDeleteSuccess, config?.basePath, router]);

  const recordActions = useRecordActions({
    modelName: config?.modelName,
    basePath: config?.basePath,
    deleteApiFn: api?.delete,
    historyApiFn: api?.getHistory,
    modelHistoryApiFn: api?.getModelHistory,
    record,
    recordLabel: config?.recordLabel,
    onDeleteSuccess: finalizeDelete,
    // For modules where deleting only asks for approval.
    successMessage: config?.deleteSuccessMessage,
  });

  // 6. Delete Action Execution
  const handleDelete = useCallback(async () => {
    if (typeof api?.delete !== 'function') {
      throw new Error(`[useCrudDetails] api.delete is not defined on module API service.`);
    }
    try {
      await api.delete(id);
      showToast(
        config?.deleteSuccessMessage || `${config?.modelName || 'Record'} deleted successfully.`,
        'success'
      );
      finalizeDelete();
    } catch (err) {
      showToast(err.message || 'Failed to delete record.', 'danger');
      throw err;
    }
  }, [api, id, config?.modelName, config?.deleteSuccessMessage, finalizeDelete]);

  // 6b. Signatory Approval / Rejection Success Handler
  const handleSignatorySuccess = useCallback(
    async (result) => {
      if (config?.queryKey) {
        queryClient.invalidateQueries({ queryKey: [config.queryKey] });
      }
      await reload();
      if (typeof onSignatorySuccess === 'function') {
        await onSignatorySuccess({ record, reload, id, result });
      }
    },
    [config?.queryKey, queryClient, reload, onSignatorySuccess, record, id]
  );

  // 6c. Document PDF Preview / Download Helper
  const openDocumentPdf = useCallback(
    async (fetchOrBlob, { filename, download = false } = {}) => {
      try {
        const load = () =>
          typeof fetchOrBlob === 'function' ? fetchOrBlob(id, record) : fetchOrBlob;
        const safeName =
          filename ||
          `${(config?.featureName || config?.modelName || 'document')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')}-${id || 'export'}.pdf`;
        if (download) {
          const blob = await load();
          if (blob) downloadBlob(blob, safeName);
        } else {
          await openPdfBlob(load, { filename: safeName });
        }
      } catch (err) {
        showToast(err?.message || 'Failed to generate PDF document.', 'danger');
        throw err;
      }
    },
    [id, record, config?.featureName, config?.modelName]
  );

  // 7. Auto-Wired Handlers for Standard Details Actions
  const handlers = useMemo(() => {
    const autoHandlers = {
      // Edit: opens EditModal or navigates to edit page
      edit: () => {
        editModal.show();
      },
      // Delete: executes deletion directly (DetailsHeader prompts confirm dialog)
      delete: handleDelete,
      // Record Audit History: opens history modal
      history: () => {
        recordActions.recordHistoryModal.show(record || id);
      },
      // Model History: opens model audit history modal
      modelHistory: () => {
        recordActions.modelHistoryModal.show();
      },
      // Signatory & Workflow Success Callbacks
      onSuccess: handleSignatorySuccess,
      reload,
      refetch: reload,
      openDocumentPdf,
    };

    // Auto-wire PDF export if API exposes exportPdf / downloadPdf / getPdf / pdf
    const pdfApiFn = api?.exportPdf || api?.downloadPdf || api?.getPdf || api?.pdf;
    if (typeof pdfApiFn === 'function') {
      autoHandlers.export = async (opts = {}) => {
        await openDocumentPdf(() => pdfApiFn(id, opts), {
          filename: opts?.filename,
          download: Boolean(opts?.download),
        });
      };
    }

    // Auto-wire Excel export if API exposes exportExcel / downloadExcel
    const excelApiFn = api?.exportExcel || api?.downloadExcel;
    if (typeof excelApiFn === 'function') {
      autoHandlers.excel_export = async (opts = {}) => {
        try {
          const blob = await excelApiFn(id, opts);
          if (!blob) return;
          const safeName =
            opts?.filename ||
            `${(config?.featureName || config?.modelName || 'document')
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')}-${id || 'export'}.xlsx`;
          downloadBlob(blob, safeName);
        } catch (err) {
          showToast(err?.message || 'Failed to export Excel document.', 'danger');
          throw err;
        }
      };
    }

    // Auto-generate workflow mutation handlers if defined on API service
    const workflowActions = [
      'submit',
      'approve',
      'reject',
      'cancel',
      'reverse',
      'publish',
      'finalize',
      'markAsPaid',
      'mark_as_paid',
      // Canonical ERP document lifecycle verbs
      'post',
      'release',
      'resubmit',
      'reopen',
      'revise',
      'archive',
    ];

    workflowActions.forEach((act) => {
      if (typeof api?.[act] === 'function') {
        autoHandlers[act] = async (payload, formArg) => {
          try {
            const res = payload !== undefined ? await api[act](id, payload) : await api[act](id);
            const backendMsg =
              res?.detail ||
              res?.message ||
              res?.msg ||
              res?.success_message ||
              `${act.charAt(0).toUpperCase() + act.slice(1)} completed successfully.`;
            showToast(backendMsg, 'success');

            if (config?.queryKey) {
              queryClient.invalidateQueries({ queryKey: [config.queryKey] });
            }
            await reload();
            return res;
          } catch (err) {
            handleFormError(err, formArg, `Failed to ${act} record.`);
            throw err;
          }
        };
      }
    });

    return {
      ...autoHandlers,
      ...customHandlers,
    };
  }, [
    editModal,
    handleDelete,
    recordActions,
    record,
    id,
    api,
    config?.queryKey,
    config?.featureName,
    config?.modelName,
    queryClient,
    reload,
    handleSignatorySuccess,
    openDocumentPdf,
    customHandlers,
  ]);

  // 8. Strict Config-Driven Title Resolution
  const resolvedTitle = useMemo(() => {
    const titleSource = propTitle || dConfig.title || config?.detailsTitle;
    if (typeof titleSource === 'function') {
      if (!record) return config?.modelName ? `${config.modelName} Details` : 'Record Details';
      return titleSource(record);
    }
    if (typeof titleSource === 'string') return titleSource;

    if (typeof config?.recordLabel === 'function') {
      const lbl = config.recordLabel(record);
      if (lbl) return lbl;
    } else if (typeof config?.recordLabel === 'string' && record?.[config.recordLabel]) {
      return record[config.recordLabel];
    }

    if (record?.id) {
      return `${config?.modelName || 'Record'} #${record.id}`;
    }

    return config?.modelName ? `${config.modelName} Details` : 'Record Details';
  }, [propTitle, dConfig.title, config, record]);

  // 9. Strict Config-Driven Subtitle Resolution
  const resolvedSubtitle = useMemo(() => {
    const subtitleSource = propSubtitle || dConfig.subtitle || config?.detailsSubtitle;
    if (typeof subtitleSource === 'function') {
      if (!record) return '';
      return subtitleSource(record);
    }
    if (typeof subtitleSource === 'string') return subtitleSource;

    return config?.title || config?.modelName || '';
  }, [propSubtitle, dConfig.subtitle, config, record]);

  // 10. Strict Config-Driven Status Resolution
  const resolvedStatus = useMemo(() => {
    const statusSource = propStatus || dConfig.status || config?.detailsStatus;
    if (typeof statusSource === 'function') {
      if (!record) return undefined;
      return statusSource(record);
    }
    if (typeof statusSource === 'string') return statusSource;
    return record?.status;
  }, [propStatus, dConfig.status, config?.detailsStatus, record]);

  const resolvedStatusDisplay = useMemo(() => {
    const displaySource = propStatusDisplay || dConfig.status_display || config?.detailsStatusDisplay;
    if (typeof displaySource === 'function') {
      if (!record) return undefined;
      return displaySource(record);
    }
    if (typeof displaySource === 'string') return displaySource;
    return record?.status_display;
  }, [propStatusDisplay, dConfig.status_display, config?.detailsStatusDisplay, record]);

  return {
    id,
    record,
    dataLoading,
    permissionsLoading,
    isLoading: Boolean(permissionsLoading || dataLoading),
    error,
    can,
    reload,
    onSignatorySuccess: handleSignatorySuccess,
    editModal,
    openEdit: editModal.show,
    submitting,
    setSubmitting,
    recordActions,
    handlers,
    openDocumentPdf,
    title: resolvedTitle,
    subtitle: resolvedSubtitle,
    status: resolvedStatus,
    status_display: resolvedStatusDisplay,
    router,
  };
}

export default useCrudDetails;
