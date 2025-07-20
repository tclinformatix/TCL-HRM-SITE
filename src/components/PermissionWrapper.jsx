'use client';

import { useEffect, useState } from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { Spinner } from 'react-bootstrap';

/**
 * Enhanced PermissionWrapper component for protecting UI elements
 * @param {Object} props
 * @param {React.ReactNode} props.children - Content to render if permission is granted
 * @param {string} props.featureName - Feature name to check permission for
 * @param {string} props.actionName - Action name to check permission for
 * @param {string} [props.companyId] - Optional company ID for scoped permissions
 * @param {React.ReactNode} [props.fallback] - Content to render if permission is denied
 * @param {React.ReactNode} [props.loadingComponent] - Custom loading component
 * @param {boolean} [props.showLoading] - Whether to show loading state
 * @param {string} [props.loadingText] - Custom loading text
 * @param {Function} [props.onPermissionChecked] - Callback when permission is checked
 * @param {Function} [props.onAccessDenied] - Callback when access is denied
 * @param {boolean} [props.hideOnDeny] - Hide completely instead of showing fallback
 */
export const PermissionWrapper = ({
    children,
    featureName,
    actionName,
    companyId = null,
    fallback = null,
    loadingComponent = null,
    showLoading = false,
    loadingText = '',
    onPermissionChecked = null,
    onAccessDenied = null,
    hideOnDeny = false
}) => {
    const { checkPermission, loading } = usePermissions();
    const [hasPermission, setHasPermission] = useState(null);
    const [isChecking, setIsChecking] = useState(true);

    useEffect(() => {
        const checkAccess = async () => {
            if (!featureName || !actionName) {
                // console.warn('PermissionWrapper: Missing featureName or actionName');
                setHasPermission(false);
                setIsChecking(false);
                return;
            }

            try {
                setIsChecking(true);
                const permission = await checkPermission(featureName, actionName, companyId);
                setHasPermission(permission);

                // Call callbacks if provided
                if (onPermissionChecked) {
                    onPermissionChecked(permission, featureName, actionName);
                }

                if (!permission && onAccessDenied) {
                    onAccessDenied(featureName, actionName);
                }
            } catch (error) {
                // console.error('Permission check failed:', error);
                setHasPermission(false);

                if (onAccessDenied) {
                    onAccessDenied(featureName, actionName, error);
                }
            } finally {
                setIsChecking(false);
            }
        };

        checkAccess();
    }, [featureName, actionName, companyId, checkPermission, onPermissionChecked, onAccessDenied]);

    // Show loading state
    if ((isChecking || loading) && showLoading) {
        if (loadingComponent) {
            return loadingComponent;
        }

        return (
            <div className="d-flex align-items-center gap-2 text-muted">
                <Spinner animation="border" size="sm" />
                {loadingText && <span className="fs-13">{loadingText}</span>}
            </div>
        );
    }

    // Still checking but not showing loading
    if (isChecking || hasPermission === null) {
        return null;
    }

    // Access denied
    if (!hasPermission) {
        if (hideOnDeny) {
            return null;
        }
        return fallback;
    }

    // Access granted
    return children;
};

/**
 * Hook for checking multiple permissions at once
 * @param {Array} permissionChecks - Array of {featureName, actionName, companyId?} objects
 * @returns {Object} Object with permission results and helper functions
 */
export const useMultiplePermissions = (permissionChecks = []) => {
    const { checkPermission } = usePermissions();
    const [permissions, setPermissions] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAllPermissions = async () => {
            if (permissionChecks.length === 0) {
                setLoading(false);
                return;
            }

            setLoading(true);
            const results = {};

            for (const check of permissionChecks) {
                const key = `${check.featureName}_${check.actionName}`;
                try {
                    const hasPermission = await checkPermission(
                        check.featureName,
                        check.actionName,
                        check.companyId
                    );
                    results[key] = hasPermission;
                } catch (error) {
                    // console.error(`Failed to check permission ${key}:`, error);
                    results[key] = false;
                }
            }

            setPermissions(results);
            setLoading(false);
        };

        checkAllPermissions();
    }, [permissionChecks, checkPermission]);

    const hasPermission = (featureName, actionName) => {
        const key = `${featureName}_${actionName}`;
        return permissions[key] || false;
    };

    const hasAllPermissions = (checks) => {
        return checks.every(check => hasPermission(check.featureName, check.actionName));
    };

    const hasAnyPermissions = (checks) => {
        return checks.some(check => hasPermission(check.featureName, check.actionName));
    };

    return {
        permissions,
        loading,
        hasPermission,
        hasAllPermissions,
        hasAnyPermissions
    };
};

/**
 * Component for checking if user has all required permissions
 */
export const RequireAllPermissions = ({
    checks,
    children,
    fallback = null,
    showLoading = false
}) => {
    const { permissions, loading, hasAllPermissions } = useMultiplePermissions(checks);

    if (loading && showLoading) {
        return (
            <div className="d-flex align-items-center gap-2 text-muted">
                <Spinner animation="border" size="sm" />
                <span className="fs-13">Checking permissions...</span>
            </div>
        );
    }

    if (loading) {
        return null;
    }

    if (!hasAllPermissions(checks)) {
        return fallback;
    }

    return children;
};

/**
 * Component for checking if user has any of the required permissions
 */
export const RequireAnyPermissions = ({
    checks,
    children,
    fallback = null,
    showLoading = false
}) => {
    const { permissions, loading, hasAnyPermissions } = useMultiplePermissions(checks);

    if (loading && showLoading) {
        return (
            <div className="d-flex align-items-center gap-2 text-muted">
                <Spinner animation="border" size="sm" />
                <span className="fs-13">Checking permissions...</span>
            </div>
        );
    }

    if (loading) {
        return null;
    }

    if (!hasAnyPermissions(checks)) {
        return fallback;
    }

    return children;
};

export default PermissionWrapper;