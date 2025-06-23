'use client';

import { useState, useCallback, useEffect, useRef } from 'react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';

export const usePermissions = () => {
    const [permissions, setPermissions] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Use ref to store permissions to avoid circular dependencies
    const permissionsRef = useRef({});

    // Update ref when permissions state changes
    useEffect(() => {
        permissionsRef.current = permissions;
    }, [permissions]);

    // Stable getUserData function - no dependencies needed
    const getUserData = useCallback(() => {
        try {
            const super_user = localStorage.getItem('super_user') === 'true';
            const employeeId = super_user ? 'admin' : localStorage.getItem('employee_id');
            const companyId = localStorage.getItem('company_id');
            const accessToken = localStorage.getItem('access_token');

            console.log(`🔐 User context: ${super_user ? 'SUPERUSER' : 'REGULAR'} (ID: ${employeeId})`);

            return { employeeId, companyId, accessToken, super_user };
        } catch (error) {
            return { employeeId: null, companyId: null, accessToken: null, super_user: false };
        }
    }, []); // No dependencies - localStorage access is stable

    // ✅ FIXED: Remove permissions from dependencies, use ref instead
    const checkPermission = useCallback(async (featureName, actionName, companyId = null) => {
        const { employeeId, companyId: defaultCompanyId, accessToken, super_user } = getUserData();

        if (!employeeId || !accessToken) {
            console.warn('Missing user credentials for permission check');
            return false;
        }

        // Superuser bypass - automatically grant all permissions
        if (super_user) {
            console.log(`👑 SUPERUSER: Auto-granting ${featureName}:${actionName}`);
            const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;

            // Cache the superuser permission
            setPermissions(prev => ({
                ...prev,
                [permissionKey]: true
            }));

            return true;
        }

        const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;

        // Use ref to check cached permissions to avoid circular dependency
        if (permissionsRef.current[permissionKey] !== undefined) {
            console.log(`📋 Using cached permission for ${featureName}:${actionName} = ${permissionsRef.current[permissionKey]}`);
            return permissionsRef.current[permissionKey];
        }

        try {
            setError(null);

            const requestBody = {
                user_id: employeeId,
                feature_name: featureName,
                action_name: actionName
            };

            if (companyId || defaultCompanyId) {
                requestBody.company_id = companyId || defaultCompanyId;
            }

            console.log(`🔍 Checking permission: ${featureName}:${actionName} (User: ${employeeId})`);

            const response = await fetch(`${API_BASE_URL}/api/service_permission/permission-check/check-permission/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`,
                },
                body: JSON.stringify(requestBody),
            });

            if (response.ok) {
                const data = await response.json();
                const hasPermission = data.has_permission || false;

                console.log(`${hasPermission ? '✅' : '❌'} ${featureName}:${actionName} = ${hasPermission ? 'ALLOWED' : 'DENIED'}`);

                // Cache the result
                setPermissions(prev => ({
                    ...prev,
                    [permissionKey]: hasPermission
                }));

                return hasPermission;
            } else {
                console.warn(`❌ Permission check failed for ${featureName}:${actionName}:`, response.status);

                // Cache negative result
                setPermissions(prev => ({
                    ...prev,
                    [permissionKey]: false
                }));
                return false;
            }
        } catch (error) {
            console.error(`❌ Permission check error for ${featureName}:${actionName}:`, error);
            setError(error.message);

            // Cache negative result on error
            setPermissions(prev => ({
                ...prev,
                [permissionKey]: false
            }));
            return false;
        }
    }, [getUserData]); // Only depend on getUserData, not permissions

    // ✅ FIXED: Stable function that doesn't recreate unnecessarily
    const checkMultiplePermissions = useCallback(async (featureName, actionNames, companyId = null) => {
        console.log(`🔍 Checking multiple permissions for ${featureName}:`, actionNames);

        const results = {};

        // Check permissions sequentially to avoid overwhelming the API
        for (const actionName of actionNames) {
            try {
                const result = await checkPermission(featureName, actionName, companyId);
                results[actionName] = result;
            } catch (error) {
                console.error(`Failed to check ${featureName}:${actionName}:`, error);
                results[actionName] = false;
            }
        }

        console.log(`📊 Multiple permission results for ${featureName}:`, results);
        return results;
    }, [checkPermission]);

    const bulkCheckPermissions = useCallback(async (checks) => {
        console.log(`🔍 Bulk checking ${checks.length} permissions...`);

        const results = {};

        // Process checks sequentially to use individual permission caching
        for (const check of checks) {
            const permissionKey = `${check.featureName}_${check.actionName}`;
            try {
                const result = await checkPermission(
                    check.featureName,
                    check.actionName,
                    check.companyId
                );
                results[permissionKey] = result;
            } catch (error) {
                console.error(`Failed to check permission for ${permissionKey}:`, error);
                results[permissionKey] = false;
            }
        }

        console.log(`📊 Bulk permission check completed: ${Object.values(results).filter(Boolean).length}/${checks.length} allowed`);
        return results;
    }, [checkPermission]);

    const hasAnyPermission = useCallback(async (featureName, actionNames, companyId = null) => {
        const results = await checkMultiplePermissions(featureName, actionNames, companyId);
        return Object.values(results).some(Boolean);
    }, [checkMultiplePermissions]);

    const hasAllPermissions = useCallback(async (featureName, actionNames, companyId = null) => {
        const results = await checkMultiplePermissions(featureName, actionNames, companyId);
        return Object.values(results).every(Boolean);
    }, [checkMultiplePermissions]);

    // ✅ FIXED: Use ref for cache lookup to avoid dependency issues
    const getCachedPermission = useCallback((featureName, actionName, companyId = null) => {
        const { companyId: defaultCompanyId, super_user } = getUserData();

        // Superuser always has all permissions
        if (super_user) {
            return true;
        }

        const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;
        return permissionsRef.current[permissionKey];
    }, [getUserData]);

    const clearCache = useCallback(() => {
        console.log('🗑️ Clearing permission cache');
        setPermissions({});
        setError(null);
    }, []);

    const getCacheStats = useCallback(() => {
        const cacheEntries = Object.keys(permissionsRef.current);
        const allowedCount = Object.values(permissionsRef.current).filter(Boolean).length;
        const deniedCount = cacheEntries.length - allowedCount;

        return {
            totalCached: cacheEntries.length,
            allowed: allowedCount,
            denied: deniedCount,
            cacheKeys: cacheEntries
        };
    }, []);

    const isSuperUser = useCallback(() => {
        const { super_user } = getUserData();
        return super_user;
    }, [getUserData]);

    return {
        checkPermission,
        checkMultiplePermissions,
        bulkCheckPermissions,
        hasAnyPermission,
        hasAllPermissions,
        getCachedPermission,
        isSuperUser,
        clearCache,
        getCacheStats,
        loading,
        error,
        permissions
    };
};

// ✅ FIXED: Enhanced usePagePermissions hook
export const usePagePermissions = (featureName, actionNames = ['view', 'create', 'update', 'delete']) => {
    const { checkMultiplePermissions, isSuperUser } = usePermissions();
    const [permissions, setPermissions] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Use string comparison for actionNames to avoid array reference issues
    const actionNamesKey = Array.isArray(actionNames) ? actionNames.join(',') : '';

    useEffect(() => {
        let mounted = true; // Prevent state updates if component unmounts

        const loadPermissions = async () => {
            if (!featureName) {
                if (mounted) {
                    setLoading(false);
                }
                return;
            }

            // Superuser gets all permissions automatically
            if (isSuperUser()) {
                console.log(`👑 SUPERUSER: Auto-granting all permissions for ${featureName}`);
                const superuserPermissions = {};
                actionNames.forEach(action => {
                    superuserPermissions[action] = true;
                });

                if (mounted) {
                    setPermissions(superuserPermissions);
                    setLoading(false);
                }
                return;
            }

            try {
                if (mounted) {
                    setLoading(true);
                    setError(null);
                }

                console.log(`📄 Loading page permissions for: ${featureName}`);

                const results = await checkMultiplePermissions(featureName, actionNames);

                if (mounted) {
                    setPermissions(results);
                    console.log(`✅ Page permissions loaded for ${featureName}:`, results);
                }
            } catch (err) {
                console.error(`❌ Failed to load page permissions for ${featureName}:`, err);
                if (mounted) {
                    setError(err.message);
                    setPermissions({});
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        loadPermissions();

        return () => {
            mounted = false; // Cleanup flag
        };
    }, [featureName, actionNamesKey]); // ✅ Use stable dependencies only

    return {
        permissions,
        loading,
        error,
        hasPermission: useCallback((action) => permissions[action] || false, [permissions]),
        hasAnyPermission: useCallback((actions = null) => {
            const actionsToCheck = actions || actionNames;
            return actionsToCheck.some(action => permissions[action]);
        }, [permissions, actionNames]),
        hasAllPermissions: useCallback((actions = null) => {
            const actionsToCheck = actions || actionNames;
            return actionsToCheck.every(action => permissions[action]);
        }, [permissions, actionNames]),
        isSuperUser: isSuperUser()
    };
};