import { useState, useCallback, useMemo } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';

/**
 * Provides uiPermissions, permissionsLoading, alert state helpers
 * for the Requisition List page.
 */
export const usePageSetup = () => {
    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        'requisition-list',
        ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'submit']
    );

    const uiPermissions = useMemo(() => ({
        canView:           hasPermission('view'),
        canCreate:         hasPermission('create'),
        canUpdate:         hasPermission('update'),
        canDelete:         hasPermission('delete'),
        canAuditView:      hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        canApprove:        hasPermission('approve'),
        canReject:         hasPermission('reject'),
        canSubmit:         hasPermission('submit'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const showAlert = useCallback((message, type = 'success') => {
        if (type === 'danger') window.scrollTo({ top: 0, behavior: 'smooth' });
        setAlert({ show: true, message, type });
        const t = setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
        return () => clearTimeout(t);
    }, []);

    const dismissAlert = useCallback(() => setAlert({ show: false, message: '', type: '' }), []);

    return { uiPermissions, permissionsLoading, alert, showAlert, dismissAlert };
};
