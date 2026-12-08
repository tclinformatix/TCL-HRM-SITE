import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { STEPS } from '../config/steps';
import { accountingUtilityApi } from '../utils/accountingConfigApi';
import { useBulkPagePermissions } from '@/hooks/usePermissions';

/**
 * Fetches the completion status of every setup step for a company.
 * Optimized to fetch shared utility data (stats, fiscal years) once
 * and pass it down, significantly reducing the number of API calls.
 * Re-run via `refresh()` after any change.
 */
export const useSetupStatus = (companyId) => {
    const [statuses, setStatuses] = useState({});
    const [loading, setLoading] = useState(true);
    const latestRequest = useRef(0);

    const featuresConfig = useMemo(() => {
        const config = {
            'accounting-configuration': ['view']
        };
        STEPS.forEach(step => {
            if (step.permissionFeature) {
                const action = step.permissionAction || 'view';
                if (!config[step.permissionFeature]) {
                    config[step.permissionFeature] = [];
                }
                if (!config[step.permissionFeature].includes(action)) {
                    config[step.permissionFeature].push(action);
                }
            }
        });
        return config;
    }, []);

    const { hasPermission, loading: permissionsLoading } = useBulkPagePermissions(featuresConfig);

    const refresh = useCallback(async () => {
        if (!companyId || permissionsLoading) return;
        const requestId = ++latestRequest.current;
        setLoading(true);

        let utilData = null;
        let utilError = null;
        try {
            utilData = await accountingUtilityApi.getUtils(companyId);
        } catch (e) {
            utilError = e;
        }

        const entries = await Promise.all(
            STEPS.map(async (step) => {
                const feature = step.permissionFeature || 'accounting-configuration';
                const action = step.permissionAction || 'view';
                const hasStepPermission = hasPermission(feature, action);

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
                    return [step.key, { status: step.pending ? 'pending' : 'not-started', summary: step.description }];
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
    }, [companyId, permissionsLoading, hasPermission]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const requiredSteps = STEPS.filter((s) => !s.optional && !s.pending);
    const doneCount = requiredSteps.filter((s) => statuses[s.key]?.status === 'configured').length;

    return {
        statuses,
        loading: loading || permissionsLoading,
        refresh,
        doneCount,
        totalRequired: requiredSteps.length,
    };
};