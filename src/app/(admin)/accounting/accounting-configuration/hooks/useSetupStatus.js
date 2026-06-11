import { useState, useEffect, useCallback } from 'react';
import { STEPS } from '../config/steps';

/**
 * Fetches the completion status of every setup step for a company in parallel
 * and derives overall progress. Re-run via `refresh()` after any change.
 */
export const useSetupStatus = (companyId) => {
    const [statuses, setStatuses] = useState({});
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        if (!companyId) return;
        setLoading(true);
        const entries = await Promise.all(
            STEPS.map(async (step) => {
                if (!step.getStatus) {
                    return [step.key, { status: step.pending ? 'pending' : 'not-started', summary: step.description }];
                }
                try {
                    return [step.key, await step.getStatus(companyId)];
                } catch (e) {
                    const msg = e?.message || 'Failed to load';
                    const isPermissionDenied =
                        e?.status === 403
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
        setStatuses(Object.fromEntries(entries));
        setLoading(false);
    }, [companyId]);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const requiredSteps = STEPS.filter((s) => !s.optional && !s.pending);
    const doneCount = requiredSteps.filter((s) => statuses[s.key]?.status === 'configured').length;

    return {
        statuses,
        loading,
        refresh,
        doneCount,
        totalRequired: requiredSteps.length,
    };
};