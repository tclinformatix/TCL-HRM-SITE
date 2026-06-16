import { useMemo } from 'react';
import { useBulkPagePermissions } from '@/hooks/usePermissions';

/** Permissions helper for Bank Reconciliation using bulk permission checker. */
export const usePageSetup = (companyId = null) => {
    const featuresConfig = useMemo(() => ({
        'reconcile-entry': ['view', 'create', 'update', 'delete'],
        'bank-statements': ['view', 'create', 'update', 'delete'],
        'reconciliations': ['view', 'create', 'update', 'delete']
    }), []);

    const { loading, hasPermission } = useBulkPagePermissions(featuresConfig, companyId);

    const uiPermissions = useMemo(() => {
        const getCan = (feature) => ({
            view: hasPermission(feature, 'view'),
            create: hasPermission(feature, 'create'),
            update: hasPermission(feature, 'update'),
            delete: hasPermission(feature, 'delete'),
        });

        return {
            reconcileEntry: getCan('reconcile-entry'),
            bankStatements: getCan('bank-statements'),
            reconciliations: getCan('reconciliations'),
        };
    }, [hasPermission]);

    return { uiPermissions, permissionsLoading: loading };
};
