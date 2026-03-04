import { useState, useCallback, useMemo } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';

/**
 * Returns uiPermissions, permissionsLoading, alert state, and showAlert
 * for any journal-entry page.
 */
export const usePageSetup = () => {
    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        'journal-entry', ['view', 'create', 'update', 'delete', 'audit_view']
    );

    const uiPermissions = useMemo(() => ({
        canView:      hasPermission('view'),
        canCreate:    hasPermission('create'),
        canUpdate:    hasPermission('update'),
        canDelete:    hasPermission('delete'),
        canAuditView: hasPermission('audit_view'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const showAlert = useCallback((message, type = 'success') => {
        setAlert({ show: true, message, type });
        const t = setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
        return () => clearTimeout(t);
    }, []);

    const dismissAlert = useCallback(() => setAlert({ show: false, message: '', type: '' }), []);

    return { uiPermissions, permissionsLoading, alert, showAlert, dismissAlert };
};