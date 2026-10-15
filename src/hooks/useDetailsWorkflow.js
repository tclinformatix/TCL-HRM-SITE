'use client';

import { useMemo, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { showToast } from '@/utils/toast';

/**
 * Universal Hook for Details Page Workflow Action Mutations.
 *
 * Generalizes TanStack Query workflow mutations (submit, cancel, reverse, approve, reject, delete),
 * automatically invalidates cache, shows backend response messages as toasts (no static strings),
 * and generates ready-to-use handlers for DetailsHeader and action buttons.
 *
 * @param {object} options
 * @param {object} options.config - Module config (e.g. RESIGNATION_CONFIG)
 * @param {object} options.api - Module API service containing action methods
 * @param {string|number} options.recordId - Active record identifier
 * @param {Function} [options.onSuccess] - Callback after successful mutation (e.g. loadDetails)
 * @param {Record<string, Function>} [options.customHandlers={}] - Non-workflow handlers (e.g. edit, history)
 * @returns {{
 *   handlers: Record<string, Function>,
 *   actionLoading: boolean,
 *   executeAction: (action: string, payload?: any) => Promise<any>,
 *   workflowMutation: object,
 * }}
 */
export function useDetailsWorkflow({
  config,
  api,
  recordId,
  onSuccess,
  customHandlers = {},
} = {}) {
  const queryClient = useQueryClient();

  const workflowMutation = useMutation({
    mutationFn: async ({ action, payload } = {}) => {
      const method = api?.[action];
      if (typeof method !== 'function') {
        throw new Error(`Action "${action}" is not implemented on the API service.`);
      }
      return payload !== undefined ? method(recordId, payload) : method(recordId);
    },
    onSuccess: (data, variables) => {
      // 1. Invalidate module queries in cache
      if (config?.queryKey) {
        queryClient.invalidateQueries({ queryKey: [config.queryKey] });
      }

      // 2. Display backend response as toast message (avoid static hardcoded strings)
      const backendMsg =
        data?.detail ||
        data?.message ||
        data?.msg ||
        data?.success_message ||
        (typeof data === 'string' && data.trim() ? data : null);

      if (backendMsg) {
        showToast(backendMsg, 'success');
      }

      // 3. Trigger consumer success callback (e.g. reload details)
      onSuccess?.(data, variables);
    },
    onError: (err) => {
      const errorMsg = err?.message || 'Operation failed.';
      showToast(errorMsg, 'danger');
    },
  });

  const executeAction = useCallback(
    (action, payload) => workflowMutation.mutateAsync({ action, payload }),
    [workflowMutation]
  );

  const handlers = useMemo(() => {
    const generated = {};
    const knownActions = ['submit', 'cancel', 'reverse', 'approve', 'reject', 'delete'];

    knownActions.forEach((act) => {
      if (typeof api?.[act] === 'function') {
        generated[act] = (payload) => workflowMutation.mutateAsync({ action: act, payload });
      }
    });

    return {
      ...generated,
      ...customHandlers,
      ...(onSuccess ? { onSuccess, reload: onSuccess, refetch: onSuccess } : {}),
    };
  }, [api, customHandlers, workflowMutation, onSuccess]);

  return {
    handlers,
    actionLoading: workflowMutation.isPending,
    executeAction,
    workflowMutation,
  };
}

export default useDetailsWorkflow;
