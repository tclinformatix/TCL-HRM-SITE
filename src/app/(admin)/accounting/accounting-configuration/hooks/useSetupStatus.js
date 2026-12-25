'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { FEATURE_KEYS } from '@/core';
import { STEPS } from '../config/steps';
import { accountingUtilityApi } from '../utils/accountingConfigApi';

/**
 * Fetches the completion status of every setup step for a company.
 * Consumes `canByFeature` from the enclosing `CrudWorkspaceHub` (avoiding
 * duplicate bulk permission calls) and shares a single `accountingUtilityApi.getUtils`
 * snapshot across all steps. Re-run via `refresh()` after any change.
 */
export const useSetupStatus = (companyId, canByFeature = null) => {
  const [statuses, setStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++latestRequest.current;
    if (!companyId) {
      setStatuses({});
      setLoading(false);
      return;
    }
    setLoading(true);

    let utilData = null;
    let utilError = null;
    try {
      utilData = await accountingUtilityApi.getUtils({
        company_id: companyId,
        statistics: 'true',
        fiscal_years: 'true',
      });
    } catch (e) {
      utilError = e;
    }

    const entries = await Promise.all(
      STEPS.map(async (step) => {
        const feature = step.permissionFeature || FEATURE_KEYS.ACCOUNTING_CONFIGURATION;
        const action = step.permissionAction || 'view';
        const featureCan = canByFeature?.[feature];
        const hasStepPermission = featureCan ? Boolean(featureCan[action]) : true;

        if (!hasStepPermission) {
          return [
            step.key,
            {
              status: 'permission-denied',
              summary: `Access Denied: You do not have permission to view or manage ${step.title}.`,
            },
          ];
        }

        if (!step.getStatus) {
          return [
            step.key,
            {
              status: step.pending ? 'pending' : 'not-started',
              summary: step.description,
            },
          ];
        }
        try {
          if (utilError && step.key !== 'config' && step.key !== 'module-gl') {
            throw utilError;
          }
          return [step.key, await step.getStatus(companyId, utilData)];
        } catch (e) {
          const msg = e?.message || 'Failed to load';
          const isPermissionDenied = e?.status === 403;
          return [
            step.key,
            {
              status: isPermissionDenied ? 'permission-denied' : 'error',
              summary: msg,
            },
          ];
        }
      })
    );
    // A newer load (e.g. another company) has started; drop this result.
    if (requestId !== latestRequest.current) return;
    setStatuses(Object.fromEntries(entries));
    setLoading(false);
  }, [companyId, canByFeature]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const requiredSteps = STEPS.filter((s) => !s.optional && !s.pending);
  const doneCount = requiredSteps.filter(
    (s) => statuses[s.key]?.status === 'configured'
  ).length;

  return {
    statuses,
    loading,
    refresh,
    doneCount,
    totalRequired: requiredSteps.length,
  };
};

export default useSetupStatus;
