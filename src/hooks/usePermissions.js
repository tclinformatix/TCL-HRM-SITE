'use client';

import BaseURL from '@/components/BaseURL';
import { useState, useCallback, useEffect, useRef } from 'react';
import { secureTokenManager, authManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

export const usePermissions = () => {
    const [permissions, setPermissions] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Use refs to avoid re-renders and track ongoing requests
    const permissionsRef = useRef({});
    const ongoingRequestsRef = useRef(new Set());
    const userDataRef = useRef(null);

    // Update ref when permissions state changes
    useEffect(() => {
        permissionsRef.current = permissions;
    }, [permissions]);

    // ✅ UPDATED: Get user ID based on user type
    const getUserData = useCallback(() => {
        if (userDataRef.current) {
            return userDataRef.current;
        }

        try {
            // const super_user = localStorage.getItem('super_user') === 'true';
            const super_user = authManager.isSuperUser();

            // ✅ NEW LOGIC: Use username for superuser, employee_id for regular user
            const userId = super_user
                ? localStorage.getItem('username') || 'admin'
                : localStorage.getItem('employee_id');

            const companyId = localStorage.getItem('company_id');
            const accessToken = secureTokenManager.getToken('access_token');

            const userData = { userId, companyId, accessToken, super_user };
            userDataRef.current = userData;

            return userData;
        } catch (error) {
            const fallback = { userId: null, companyId: null, accessToken: null, super_user: false };
            userDataRef.current = fallback;
            return fallback;
        }
    }, []);

    // ✅ OPTIMIZED: Prevent duplicate requests and use proper caching
    const checkPermission = useCallback(async (featureName, actionName, companyId = null) => {
        const { userId, companyId: defaultCompanyId, accessToken, super_user } = getUserData();

        if (!userId || !accessToken) {
            // console.warn('Missing user credentials for permission check');
            return false;
        }

        // ✅ SUPERUSER: Auto-grant without API call
        if (super_user) {
            // console.log(`👑 SUPERUSER: Auto-granting ${featureName}:${actionName} (NO API CALL)`);

            // Cache the superuser permission for consistency
            const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;
            setPermissions(prev => ({
                ...prev,
                [permissionKey]: true
            }));

            return true;
        }

        const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;

        // Check cache first
        if (permissionsRef.current[permissionKey] !== undefined) {
            // console.log(`📋 Using cached permission for ${featureName}:${actionName} = ${permissionsRef.current[permissionKey]}`);
            return permissionsRef.current[permissionKey];
        }

        // Prevent duplicate requests
        if (ongoingRequestsRef.current.has(permissionKey)) {
            // console.log(`⏳ Permission check already in progress for ${permissionKey}, waiting...`);

            // Wait for ongoing request to complete
            return new Promise((resolve) => {
                const checkInterval = setInterval(() => {
                    if (!ongoingRequestsRef.current.has(permissionKey)) {
                        clearInterval(checkInterval);
                        resolve(permissionsRef.current[permissionKey] || false);
                    }
                }, 100);
            });
        }

        try {
            // Mark request as ongoing
            ongoingRequestsRef.current.add(permissionKey);
            setError(null);

            const requestBody = {
                user_id: userId,  // ✅ UPDATED: Use userId instead of employeeId
                feature_name: featureName,
                action_name: actionName
            };

            if (companyId || defaultCompanyId) {
                requestBody.company_id = companyId || defaultCompanyId;
            }

            // console.log(`🔍 API call: Checking permission ${featureName}:${actionName} (User: ${userId})`);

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

                // console.log(`${hasPermission ? '✅' : '❌'} ${featureName}:${actionName} = ${hasPermission ? 'ALLOWED' : 'DENIED'}`);

                // Cache the result
                setPermissions(prev => ({
                    ...prev,
                    [permissionKey]: hasPermission
                }));

                return hasPermission;
            } else {
                // console.warn(`❌ Permission check failed for ${featureName}:${actionName}:`, response.status);

                // Cache negative result
                setPermissions(prev => ({
                    ...prev,
                    [permissionKey]: false
                }));
                return false;
            }
        } catch (error) {
            // console.error(`❌ Permission check error for ${featureName}:${actionName}:`, error);
            setError(error.message);

            // Cache negative result on error
            setPermissions(prev => ({
                ...prev,
                [permissionKey]: false
            }));
            return false;
        } finally {
            // Remove from ongoing requests
            ongoingRequestsRef.current.delete(permissionKey);
        }
    }, [getUserData]);

    const checkMultiplePermissions = useCallback(async (featureName, actionNames, companyId = null) => {
        // console.log(`🔍 Checking multiple permissions for ${featureName}:`, actionNames);

        const results = {};

        // Check permissions in parallel but with deduplication
        const promises = actionNames.map(async (actionName) => {
            try {
                const result = await checkPermission(featureName, actionName, companyId);
                return { actionName, result };
            } catch (error) {
                // console.error(`Failed to check ${featureName}:${actionName}:`, error);
                return { actionName, result: false };
            }
        });

        const permissionResults = await Promise.all(promises);

        permissionResults.forEach(({ actionName, result }) => {
            results[actionName] = result;
        });

        // console.log(`📊 Multiple permission results for ${featureName}:`, results);
        return results;
    }, [checkPermission]);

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
        // console.log('🗑️ Clearing permission cache');
        setPermissions({});
        permissionsRef.current = {};
        ongoingRequestsRef.current.clear();
        userDataRef.current = null; // ✅ CLEAR USER DATA CACHE
        setError(null);
    }, []);

    // Listen to token change events to clear permissions cache
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const handleTokenChange = () => {
            clearCache();
        };

        window.addEventListener('secure_token_changed', handleTokenChange);
        return () => {
            window.removeEventListener('secure_token_changed', handleTokenChange);
        };
    }, [clearCache]);

    const isSuperUser = useCallback(() => {
        const { super_user } = getUserData();
        return super_user;
    }, [getUserData]);

    return {
        checkPermission,
        checkMultiplePermissions,
        getCachedPermission,
        isSuperUser,
        clearCache,
        loading,
        error,
        permissions
    };
};

// ✅ OPTIMIZED: usePagePermissions with single load
export const usePagePermissions = (featureName, actionNames = ['view', 'create', 'update', 'delete']) => {
    const { checkMultiplePermissions, isSuperUser } = usePermissions();
    const [permissions, setPermissions] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Use refs to avoid including unstable values in effect deps
    const actionNamesRef = useRef(actionNames);
    const featureNameRef = useRef(featureName);
    const initializedRef = useRef(false);

    // Keep refs in sync with latest values
    useEffect(() => {
        actionNamesRef.current = actionNames;
    }, [actionNames]);

    // Reset when featureName changes
    useEffect(() => {
        if (featureNameRef.current !== featureName) {
            featureNameRef.current = featureName;
            initializedRef.current = false;
            setLoading(true);
        }
    }, [featureName]);

    // Listen to token changes and refresh page permissions
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const handleTokenChange = () => {
            initializedRef.current = false;
            setLoading(true);
        };

        window.addEventListener('secure_token_changed', handleTokenChange);
        return () => {
            window.removeEventListener('secure_token_changed', handleTokenChange);
        };
    }, []);

    useEffect(() => {
        let mounted = true;

        const loadPermissions = async () => {
            if (initializedRef.current) return;

            if (!featureName) {
                initializedRef.current = true;
                if (mounted) setLoading(false);
                return;
            }

            if (isSuperUser()) {
                const superuserPermissions = {};
                actionNamesRef.current.forEach(action => {
                    superuserPermissions[action] = true;
                });
                initializedRef.current = true;
                if (mounted) {
                    setPermissions(superuserPermissions);
                    setLoading(false);
                }
                return;
            }

            try {
                const results = await checkMultiplePermissions(featureName, actionNamesRef.current);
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
    }, [featureName, checkMultiplePermissions, isSuperUser]); // actionNames intentionally excluded — managed via ref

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
        isSuperUser: isSuperUser()
    };
};