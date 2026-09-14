'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useAppAccess } from '@/context/MenuPermissionContext';
import { authManager } from '@/utils/secureTokenManager';

export const usePermissions = () => {
    const access = useAppAccess();
    const isSuper = typeof window !== 'undefined' && authManager.isSuperUser();

    const checkPermission = useCallback(async (featureName, actionName = 'view', companyId = null) => {
        return access.checkPermission(featureName, actionName, companyId);
    }, [access]);

    const checkMultiplePermissions = useCallback(async (featureName, actionNames = ['view'], companyId = null) => {
        return access.checkMultiplePermissions(featureName, actionNames, companyId);
    }, [access]);

    const checkBulkPermissions = useCallback(async (featuresConfig, companyId = null) => {
        return access.checkBulkPermissions(featuresConfig, companyId);
    }, [access]);

    const getCachedPermission = useCallback((featureName, actionName = 'view', companyId = null) => {
        if (isSuper || (typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser())) {
            return true;
        }
        if (access.isPublicMenuItem(featureName)) {
            return true;
        }
        return access.menuPermissions[featureName] ?? false;
    }, [access, isSuper]);

    const isSuperUser = useCallback(() => {
        if (typeof authManager?.isSuperUser === 'function') {
            return authManager.isSuperUser();
        }
        return isSuper;
    }, [isSuper]);

    const clearCache = useCallback(() => {
        access.refreshAccess();
    }, [access]);

    return {
        checkPermission,
        checkMultiplePermissions,
        checkBulkPermissions,
        getCachedPermission,
        isSuperUser,
        clearCache,
        loading: access.loading,
        error: access.error,
        permissions: access.menuPermissions,
    };
};

// Hook for page-level permissions (e.g. view, create, update, delete)
export const usePagePermissions = (featureName, actionNames = ['view', 'create', 'update', 'delete'], companyId = null) => {
    const access = useAppAccess();
    const isSuper = typeof window !== 'undefined' && authManager.isSuperUser();

    const [permissions, setPermissions] = useState(() => {
        if (isSuper || (featureName && access.isPublicMenuItem(featureName))) {
            return actionNames.reduce((acc, a) => ({ ...acc, [a]: true }), {});
        }
        return {};
    });
    const [loading, setLoading] = useState(!isSuper && !access.isPublicMenuItem(featureName));
    const [error, setError] = useState(null);

    const actionNamesRef = useRef(actionNames);
    const featureNameRef = useRef(featureName);
    const initializedRef = useRef(isSuper);

    useEffect(() => {
        actionNamesRef.current = actionNames;
    }, [actionNames]);

    useEffect(() => {
        if (featureNameRef.current !== featureName) {
            featureNameRef.current = featureName;
            initializedRef.current = false;
            setLoading(!isSuper);
        }
    }, [featureName, isSuper]);

    useEffect(() => {
        let mounted = true;

        const loadPermissions = async () => {
            if (initializedRef.current) return;

            if (!featureName) {
                initializedRef.current = true;
                if (mounted) setLoading(false);
                return;
            }

            if (isSuper || (typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser()) || access.isPublicMenuItem(featureName)) {
                const superPermissions = {};
                actionNamesRef.current.forEach(action => {
                    superPermissions[action] = true;
                });
                initializedRef.current = true;
                if (mounted) {
                    setPermissions(superPermissions);
                    setLoading(false);
                }
                return;
            }

            try {
                const results = await access.checkMultiplePermissions(featureName, actionNamesRef.current, companyId);
                initializedRef.current = true;
                if (mounted) {
                    setPermissions(results);
                    setLoading(false);
                }
            } catch (err) {
                initializedRef.current = true;
                if (mounted) {
                    setError(err.message);
                    setPermissions({});
                    setLoading(false);
                }
            }
        };

        loadPermissions();

        return () => {
            mounted = false;
        };
    }, [featureName, companyId, access, isSuper]);

    return {
        permissions,
        loading,
        error,
        hasPermission: useCallback((action) => permissions[action] || false, [permissions]),
        hasAnyPermission: useCallback((actions = null) => {
            const actionsToCheck = actions || actionNamesRef.current;
            return actionsToCheck.some(action => permissions[action]);
        }, [permissions]),
        hasAllPermissions: useCallback((actions = null) => {
            const actionsToCheck = actions || actionNamesRef.current;
            return actionsToCheck.every(action => permissions[action]);
        }, [permissions]),
        isSuperUser: isSuper || (typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser()),
    };
};

// Hook for checking permissions across multiple features in bulk
export const useBulkPagePermissions = (featuresConfig, companyId = null) => {
    const access = useAppAccess();
    const isSuper = typeof window !== 'undefined' && authManager.isSuperUser();

    const [permissions, setPermissions] = useState(() => {
        if (isSuper && featuresConfig) {
            const superPermissions = {};
            Object.entries(featuresConfig).forEach(([featureName, actions]) => {
                superPermissions[featureName] = {};
                (actions || []).forEach(action => {
                    superPermissions[featureName][action] = true;
                });
            });
            return superPermissions;
        }
        return {};
    });
    const [loading, setLoading] = useState(!isSuper);
    const [error, setError] = useState(null);

    const featuresConfigRef = useRef(featuresConfig);
    const initializedRef = useRef(isSuper);

    useEffect(() => {
        featuresConfigRef.current = featuresConfig;
    }, [featuresConfig]);

    useEffect(() => {
        let mounted = true;

        const loadPermissions = async () => {
            if (initializedRef.current) return;

            const config = featuresConfigRef.current;
            if (!config || Object.keys(config).length === 0) {
                initializedRef.current = true;
                if (mounted) setLoading(false);
                return;
            }

            if (isSuper || (typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser())) {
                const superPermissions = {};
                Object.entries(config).forEach(([featureName, actions]) => {
                    superPermissions[featureName] = {};
                    (actions || []).forEach(action => {
                        superPermissions[featureName][action] = true;
                    });
                });
                initializedRef.current = true;
                if (mounted) {
                    setPermissions(superPermissions);
                    setLoading(false);
                }
                return;
            }

            try {
                const results = await access.checkBulkPermissions(config, companyId);
                initializedRef.current = true;
                if (mounted) {
                    setPermissions(results);
                    setLoading(false);
                }
            } catch (err) {
                initializedRef.current = true;
                if (mounted) {
                    setError(err.message);
                    setPermissions({});
                    setLoading(false);
                }
            }
        };

        loadPermissions();

        return () => {
            mounted = false;
        };
    }, [access, companyId, isSuper]);

    return {
        permissions,
        loading,
        error,
        hasPermission: useCallback((featureName, action) => {
            return permissions[featureName]?.[action] || false;
        }, [permissions]),
        isSuperUser: isSuper || (typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser()),
    };
};