'use client';

import BaseURL from '@/components/utils/BaseURL';
import { useState, useCallback, useEffect, useRef } from 'react';
import { secureTokenManager, authManager, refreshAccessToken } from '@/utils/secureTokenManager';
import { isPublicFeature } from '@/assets/data/publicFeatures';
import { fetchWithTimeout } from '@/utils/fetchWithTimeout';

const API_BASE_URL = BaseURL;

// Public features have no Feature row in the backend catalog by design, so bulk-check can
// only ever answer `false` for them. Grant them here — the same shape as the superuser
// short-circuit — instead of asking a question that has no answer.
const grantAll = (actionNames) =>
    actionNames.reduce((acc, action) => ({ ...acc, [action]: true }), {});

// Module-level global cache shared across all hooks and guards in the session
const globalPermissionsCache = {};
const globalOngoingRequests = new Set();

// Every result has to land in globalPermissionsCache, not only in the calling
// hook's state. The two hooks on a page share globalOngoingRequests, so the
// second one to ask for a key defers to the first's in-flight request and then
// reads the answer back out of here. While this was written to state only, that
// read was always undefined -> false, and whichever hook mounted second saw
// every permission denied.
const rememberPermissions = (updates) => {
    Object.assign(globalPermissionsCache, updates);
};

// Emptied in place rather than reassigned, so the object every permissionsRef
// points at stays the shared one.
const forgetPermissions = () => {
    Object.keys(globalPermissionsCache).forEach(key => delete globalPermissionsCache[key]);
};

// Cache keys are feature_action_company, with no user in them, and the cache now
// outlives the hooks that filled it. Whoever it was filled for is tracked here so
// signing in as someone else cannot inherit the previous user's answers.
let globalCacheOwner = null;

const claimCacheFor = (userId) => {
    if (globalCacheOwner === userId) return;
    forgetPermissions();
    globalOngoingRequests.clear();
    globalCacheOwner = userId;
};

export const usePermissions = () => {
    const isSuper = typeof window !== 'undefined' && authManager.isSuperUser();
    const [permissions, setPermissions] = useState(() => ({ ...globalPermissionsCache }));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Use refs to avoid re-renders and track ongoing requests
    const permissionsRef = useRef(globalPermissionsCache);
    const ongoingRequestsRef = useRef(globalOngoingRequests);
    const userDataRef = useRef(null);

    // Update ref when permissions state changes
    useEffect(() => {
        permissionsRef.current = globalPermissionsCache;
    }, [permissions]);

    // ✅ Get user ID based on user type (matches useMenuPermissions: employee_id for regular users)
    const getUserData = useCallback(() => {
        try {
            const super_user = authManager.isSuperUser();

            const userId = super_user
                ? (localStorage.getItem('username') || 'admin')
                : (localStorage.getItem('employee_id') || localStorage.getItem('username') || localStorage.getItem('user_id') || 'admin');

            claimCacheFor(userId);

            const companyId = localStorage.getItem('company_id');
            const accessToken = authManager.getAccessToken() || authManager.getRawAccessToken();

            return { userId, companyId, accessToken, super_user };
        } catch (error) {
            return { userId: null, companyId: null, accessToken: null, super_user: false };
        }
    }, []);

    // ✅ OPTIMIZED: checkMultiplePermissions using bulk-check API in a single request
    const checkMultiplePermissions = useCallback(async (featureName, actionNames, companyId = null) => {
        // ✅ PUBLIC: no grant needed, and no Feature row exists to check against
        if (isPublicFeature(featureName)) {
            return grantAll(actionNames);
        }

        const { userId, companyId: defaultCompanyId, super_user } = getUserData();
        let accessToken = await authManager.getValidAccessToken();

        if (!userId || !accessToken) {
            authManager.handleSessionExpired(true);
            return actionNames.reduce((acc, action) => ({ ...acc, [action]: false }), {});
        }

        // ✅ SUPERUSER: Auto-grant without API call
        if (super_user) {
            const results = {};
            const cacheUpdates = {};
            actionNames.forEach(actionName => {
                const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;
                results[actionName] = true;
                cacheUpdates[permissionKey] = true;
            });
            rememberPermissions(cacheUpdates);
            setPermissions(prev => ({
                ...prev,
                ...cacheUpdates
            }));
            return results;
        }

        const results = {};
        const missingActions = [];
        const ongoingPromises = [];

        actionNames.forEach(actionName => {
            const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;

            // Check cache first
            if (permissionsRef.current[permissionKey] !== undefined) {
                results[actionName] = permissionsRef.current[permissionKey];
            } else if (ongoingRequestsRef.current.has(permissionKey)) {
                // Wait for ongoing request
                const waitPromise = new Promise((resolve) => {
                    const checkInterval = setInterval(() => {
                        if (!ongoingRequestsRef.current.has(permissionKey)) {
                            clearInterval(checkInterval);
                            resolve({ actionName, result: permissionsRef.current[permissionKey] || false });
                        }
                    }, 100);
                });
                ongoingPromises.push(waitPromise);
            } else {
                missingActions.push(actionName);
            }
        });

        if (missingActions.length > 0) {
            // Mark all missing actions as ongoing
            const missingKeys = missingActions.map(actionName => {
                const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;
                ongoingRequestsRef.current.add(permissionKey);
                return permissionKey;
            });

            try {
                setError(null);
                setLoading(true);

                const checks = missingActions.map(actionName => ({
                    feature_name: featureName,
                    action_name: actionName,
                }));

                const requestBody = {
                    user_name: userId,
                    user_id: localStorage.getItem('employee_id') || localStorage.getItem('user_id') || userId,
                    checks
                };

                let response = await fetchWithTimeout(`${API_BASE_URL}/api/service_permission/permission-check/bulk-check/`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${accessToken}`,
                    },
                    body: JSON.stringify(requestBody),
                });

                // Auto-refresh token on 401 and retry once
                if (response.status === 401) {
                    const refreshed = await refreshAccessToken();
                    if (refreshed) {
                        accessToken = authManager.getAccessToken() || authManager.getRawAccessToken();
                        response = await fetchWithTimeout(`${API_BASE_URL}/api/service_permission/permission-check/bulk-check/`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${accessToken}`,
                            },
                            body: JSON.stringify(requestBody),
                        });
                    }
                }

                if (response.ok) {
                    const data = await response.json();
                    const bulkResults = Array.isArray(data) ? data : (data.results || data.data || []);

                    const cacheUpdates = {};
                    missingActions.forEach(actionName => {
                        const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;
                        const matchingResult = bulkResults.find(
                            r => (r.feature === featureName || r.feature_name === featureName) &&
                                 (r.action === actionName || r.action_name === actionName)
                        );
                        const hasPermission = matchingResult ? matchingResult.has_permission : false;

                        results[actionName] = hasPermission;
                        cacheUpdates[permissionKey] = hasPermission;
                    });

                    rememberPermissions(cacheUpdates);
                    setPermissions(prev => ({
                        ...prev,
                        ...cacheUpdates
                    }));
                } else {
                    // The server did not answer the question, so we do not know the answer.
                    // Deny for this render, but leave the cache unset so the next check
                    // retries — caching this `false` made a few seconds of backend downtime
                    // look like a permanent denial for the rest of the session.
                    setError(`Permission check failed: ${response.status}`);
                    missingActions.forEach(actionName => {
                        results[actionName] = false;
                    });
                }
            } catch (err) {
                setError(err.message);
                missingActions.forEach(actionName => {
                    results[actionName] = false;
                });
            } finally {
                // Remove from ongoing
                missingKeys.forEach(permissionKey => {
                    ongoingRequestsRef.current.delete(permissionKey);
                });
                setLoading(false);
            }
        }

        // Wait for any ongoing requests that were started elsewhere
        if (ongoingPromises.length > 0) {
            const waitedResults = await Promise.all(ongoingPromises);
            waitedResults.forEach(({ actionName, result }) => {
                results[actionName] = result;
            });
        }

        return results;
    }, [getUserData]);

    // ✅ OPTIMIZED: checkPermission redirects to checkMultiplePermissions
    const checkPermission = useCallback(async (featureName, actionName, companyId = null) => {
        const results = await checkMultiplePermissions(featureName, [actionName], companyId);
        return results[actionName] || false;
    }, [checkMultiplePermissions]);

    // ✅ NEW: checkBulkPermissions using bulk-check API for multiple features at once
    const checkBulkPermissions = useCallback(async (featuresConfig, companyId = null) => {
        const { userId, companyId: defaultCompanyId, super_user } = getUserData();
        let accessToken = await authManager.getValidAccessToken();

        if (!userId || !accessToken) {
            authManager.handleSessionExpired(true);
            const results = {};
            Object.entries(featuresConfig).forEach(([feature, actions]) => {
                results[feature] = actions.reduce((acc, act) => ({ ...acc, [act]: false }), {});
            });
            return results;
        }

        if (super_user) {
            const results = {};
            const cacheUpdates = {};
            Object.entries(featuresConfig).forEach(([feature, actions]) => {
                results[feature] = {};
                actions.forEach(action => {
                    const permissionKey = `${feature}_${action}_${companyId || defaultCompanyId || 'default'}`;
                    results[feature][action] = true;
                    cacheUpdates[permissionKey] = true;
                });
            });
            rememberPermissions(cacheUpdates);
            setPermissions(prev => ({
                ...prev,
                ...cacheUpdates
            }));
            return results;
        }

        const results = {};
        const missingChecks = [];
        const ongoingPromises = [];

        Object.entries(featuresConfig).forEach(([featureName, actionNames]) => {
            results[featureName] = {};

            // ✅ PUBLIC: granted outright, never sent to bulk-check
            if (isPublicFeature(featureName)) {
                results[featureName] = grantAll(actionNames);
                return;
            }

            actionNames.forEach(actionName => {
                const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;

                if (permissionsRef.current[permissionKey] !== undefined) {
                    results[featureName][actionName] = permissionsRef.current[permissionKey];
                } else if (ongoingRequestsRef.current.has(permissionKey)) {
                    const waitPromise = new Promise((resolve) => {
                        const checkInterval = setInterval(() => {
                            if (!ongoingRequestsRef.current.has(permissionKey)) {
                                clearInterval(checkInterval);
                                resolve({ featureName, actionName, result: permissionsRef.current[permissionKey] || false });
                            }
                        }, 100);
                    });
                    ongoingPromises.push(waitPromise);
                } else {
                    missingChecks.push({ featureName, actionName });
                }
            });
        });

        if (missingChecks.length > 0) {
            const missingKeys = missingChecks.map(({ featureName, actionName }) => {
                const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;
                ongoingRequestsRef.current.add(permissionKey);
                return permissionKey;
            });

            try {
                setError(null);
                setLoading(true);

                const checks = missingChecks.map(({ featureName, actionName }) => ({
                    feature_name: featureName,
                    action_name: actionName,
                }));

                const requestBody = {
                    user_name: userId,
                    user_id: localStorage.getItem('employee_id') || localStorage.getItem('user_id') || userId,
                    checks
                };

                let response = await fetchWithTimeout(`${API_BASE_URL}/api/service_permission/permission-check/bulk-check/`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${accessToken}`,
                    },
                    body: JSON.stringify(requestBody),
                });

                // Auto-refresh token on 401 and retry once
                if (response.status === 401) {
                    const refreshed = await refreshAccessToken();
                    if (refreshed) {
                        accessToken = authManager.getAccessToken() || authManager.getRawAccessToken();
                        response = await fetchWithTimeout(`${API_BASE_URL}/api/service_permission/permission-check/bulk-check/`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${accessToken}`,
                            },
                            body: JSON.stringify(requestBody),
                        });
                    }
                }

                if (response.ok) {
                    const data = await response.json();
                    const bulkResults = Array.isArray(data) ? data : (data.results || data.data || []);

                    const cacheUpdates = {};
                    missingChecks.forEach(({ featureName, actionName }) => {
                        const permissionKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;
                        const matchingResult = bulkResults.find(
                            r => (r.feature === featureName || r.feature_name === featureName) &&
                                 (r.action === actionName || r.action_name === actionName)
                        );
                        const hasPermission = matchingResult ? matchingResult.has_permission : false;

                        results[featureName][actionName] = hasPermission;
                        cacheUpdates[permissionKey] = hasPermission;
                    });

                    rememberPermissions(cacheUpdates);
                    setPermissions(prev => ({
                        ...prev,
                        ...cacheUpdates
                    }));
                } else {
                    // Unanswered, not denied — deny for this render but leave the cache
                    // unset so the next check retries. See checkMultiplePermissions.
                    setError(`Permission check failed: ${response.status}`);
                    missingChecks.forEach(({ featureName, actionName }) => {
                        results[featureName][actionName] = false;
                    });
                }
            } catch (err) {
                setError(err.message);
                missingChecks.forEach(({ featureName, actionName }) => {
                    results[featureName][actionName] = false;
                });
            } finally {
                missingKeys.forEach(permissionKey => {
                    ongoingRequestsRef.current.delete(permissionKey);
                });
                setLoading(false);
            }
        }

        if (ongoingPromises.length > 0) {
            const waitedResults = await Promise.all(ongoingPromises);
            waitedResults.forEach(({ featureName, actionName, result }) => {
                results[featureName][actionName] = result;
            });
        }

        return results;
    }, [getUserData]);

    const getCachedPermission = useCallback((featureName, actionName, companyId = null) => {
        // Public features are always available and are never put in the cache
        if (isPublicFeature(featureName)) {
            return true;
        }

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
        forgetPermissions();
        globalCacheOwner = null;
        permissionsRef.current = globalPermissionsCache;
        ongoingRequestsRef.current.clear();
        userDataRef.current = null; // ✅ CLEAR USER DATA CACHE
        setError(null);
    }, []);

    const isSuperUser = useCallback(() => {
        const { super_user } = getUserData();
        return super_user;
    }, [getUserData]);

    return {
        checkPermission,
        checkMultiplePermissions,
        checkBulkPermissions,
        getCachedPermission,
        isSuperUser,
        clearCache,
        loading,
        error,
        permissions
    };
};

// ✅ OPTIMIZED: usePagePermissions with single load
export const usePagePermissions = (featureName, actionNames = ['view', 'create', 'update', 'delete'], companyId = null) => {
    const { checkMultiplePermissions, isSuperUser } = usePermissions();
    const isSuper = typeof window !== 'undefined' && authManager.isSuperUser();

    // Initialize synchronously if superuser
    const [permissions, setPermissions] = useState(() => {
        if (isSuper) {
            return actionNames.reduce((acc, a) => ({ ...acc, [a]: true }), {});
        }
        return {};
    });
    const [loading, setLoading] = useState(!isSuper);
    const [error, setError] = useState(null);

    // Use refs to avoid including unstable values in effect deps
    const actionNamesRef = useRef(actionNames);
    const featureNameRef = useRef(featureName);
    const initializedRef = useRef(isSuper);

    // Keep refs in sync with latest values
    useEffect(() => {
        actionNamesRef.current = actionNames;
    }, [actionNames]);

    // Reset when featureName changes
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
                const results = await checkMultiplePermissions(featureName, actionNamesRef.current, companyId);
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
    }, [featureName, companyId, checkMultiplePermissions, isSuperUser]); // actionNames intentionally excluded — managed via ref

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

// ✅ NEW: useBulkPagePermissions for checking multiple features at once
export const useBulkPagePermissions = (featuresConfig, companyId = null) => {
    const { checkBulkPermissions, isSuperUser } = usePermissions();
    const isSuper = typeof window !== 'undefined' && authManager.isSuperUser();

    const [permissions, setPermissions] = useState(() => {
        if (isSuper && featuresConfig) {
            const superuserPermissions = {};
            Object.entries(featuresConfig).forEach(([featureName, actions]) => {
                superuserPermissions[featureName] = {};
                (actions || []).forEach(action => {
                    superuserPermissions[featureName][action] = true;
                });
            });
            return superuserPermissions;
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

            if (isSuperUser()) {
                const superuserPermissions = {};
                Object.entries(config).forEach(([featureName, actions]) => {
                    superuserPermissions[featureName] = {};
                    actions.forEach(action => {
                        superuserPermissions[featureName][action] = true;
                    });
                });
                initializedRef.current = true;
                if (mounted) {
                    setPermissions(superuserPermissions);
                    setLoading(false);
                }
                return;
            }

            try {
                const results = await checkBulkPermissions(config, companyId);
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
    }, [checkBulkPermissions, companyId, isSuperUser]);

    return {
        permissions,
        loading,
        error,
        hasPermission: useCallback((featureName, action) => {
            return permissions[featureName]?.[action] || false;
        }, [permissions]),
        isSuperUser: isSuperUser()
    };
};