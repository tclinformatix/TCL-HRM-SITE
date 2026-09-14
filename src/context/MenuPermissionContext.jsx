'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { MENU_ITEMS, SUPPLEMENTARY_ITEMS, isPublicFeature, PUBLIC_FEATURES, flattenMenuItems, findMenuItemByUrl, FEATURE_NAMES, FEATURES } from '@/config/navigationRegistry';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager, authManager, refreshAccessToken } from '@/utils/secureTokenManager';
import { fetchWithTimeout } from '@/utils/fetchWithTimeout';
import MenuAPIInitializer from '@/components/guards/MenuAPIInitializer';



const API_BASE_URL = BaseURL;

// Backoff for transient menu-load failures (backend booting, network blips)
const MENU_RETRY_DELAYS_MS = [1000, 3000, 8000];
const MAX_MENU_RETRIES = MENU_RETRY_DELAYS_MS.length;

// Helper to grant all actions for superusers or public items
const grantAllActions = (actionNames) =>
    (actionNames || []).reduce((acc, action) => ({ ...acc, [action]: true }), {});

// Module-level cache shared across the session
const actionPermissionsCache = {};
const ongoingActionRequests = new Set();

let cacheOwnerId = null;
const claimCacheForUser = (userId) => {
    if (cacheOwnerId === userId) return;
    Object.keys(actionPermissionsCache).forEach(k => delete actionPermissionsCache[k]);
    ongoingActionRequests.clear();
    cacheOwnerId = userId;
};

const MenuPermissionContext = createContext(null);

export const MenuPermissionProvider = ({ children }) => {
    const isSuper = typeof window !== 'undefined' && authManager.isSuperUser();
    const [menuPermissions, setMenuPermissions] = useState({});
    const [viewPermissionsMap, setViewPermissionsMap] = useState({});
    const [actionPermissions, setActionPermissions] = useState(() => ({ ...actionPermissionsCache }));
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [initialized, setInitialized] = useState(false);

    const loadingRef = useRef(false);
    const retryCountRef = useRef(0);
    const retryTimerRef = useRef(null);
    const loadRef = useRef(null);

    // Get current user identifier
    const getUserId = useCallback(() => {
        try {
            if (authManager.isSuperUser()) {
                return localStorage.getItem('username') || 'admin';
            }
            return localStorage.getItem('username') || localStorage.getItem('employee_id');
        } catch {
            return null;
        }
    }, []);

    // Check if a menu key is public
    const isPublicMenuItem = useCallback((menuKey) => isPublicFeature(menuKey), []);

    // Filter menu items hierarchically according to user permissions
    const filterMenuItemsHierarchical = useCallback((items, permissionMap) => {
        const filtered = [];

        for (const item of items) {
            if (item.hideInMenu === true) continue;
            if (item.isTitle) {
                filtered.push(item);
                continue;
            }

            if (item.children && item.children.length > 0) {
                const filteredChildren = filterMenuItemsHierarchical(item.children, permissionMap);
                if (filteredChildren.length > 0) {
                    filtered.push({
                        ...item,
                        children: filteredChildren,
                    });
                }
            } else {
                if (isPublicMenuItem(item.key) || permissionMap[item.key] === true) {
                    filtered.push(item);
                }
            }
        }

        return filtered;
    }, [isPublicMenuItem]);

    // Parse backend feature permissions tree into flat map
    const parseFeaturePermissions = useCallback((featurePermissions) => {
        const map = {};
        const extract = (item) => {
            if (item.name && item.has_permission !== undefined) {
                map[item.name] = item.has_permission;
            }
            if (item.children && Array.isArray(item.children)) {
                item.children.forEach(child => {
                    if (child.name && child.has_permission !== undefined) {
                        map[child.name] = child.has_permission;
                    }
                });
            }
        };

        Object.values(featurePermissions || {}).forEach(feature => extract(feature));
        return map;
    }, []);

    // Base permission map for public features
    const createBasePermissionMap = useCallback(() => {
        const base = {};
        PUBLIC_FEATURES.forEach(key => {
            base[key] = true;
        });
        return base;
    }, []);

    // Main loader for permissions & protected view catalog
    const loadAccessData = useCallback(async () => {
        if (loadingRef.current || initialized) return;

        try {
            loadingRef.current = true;
            setLoading(true);
            setError(null);

            const basePermissions = createBasePermissionMap();
            const superUser = authManager.isSuperUser();

            if (superUser) {
                const allPermissions = { ...basePermissions };
                const extractAllKeys = (items) => {
                    items.forEach(item => {
                        if (!item.isTitle && item.key) {
                            allPermissions[item.key] = true;
                            if (item.children && item.children.length > 0) {
                                extractAllKeys(item.children);
                            }
                        }
                    });
                };
                extractAllKeys(MENU_ITEMS);

                setMenuPermissions(allPermissions);
                setInitialized(true);
                return;
            }

            const userId = getUserId();
            claimCacheForUser(userId);

            let accessToken = await authManager.getValidAccessToken();
            if (!userId || !accessToken) {
                throw new Error('Missing user credentials');
            }

            // Fetch feature permissions and protected view map concurrently
            const [featureRes, viewPermsRes] = await Promise.allSettled([
                fetchWithTimeout(`${API_BASE_URL}/api/service_permission/permission-check/feature-permissions/?user_id=${userId}`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${accessToken}`,
                    },
                }),
                fetch(`${API_BASE_URL}/api/system_manager/common-properties/view-permissions/`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${accessToken}`,
                    },
                }),
            ]);

            // Process view permissions map
            let protectedMap = {};
            if (viewPermsRes.status === 'fulfilled' && viewPermsRes.value.ok) {
                try {
                    protectedMap = await viewPermsRes.value.json();
                    setViewPermissionsMap(protectedMap);
                } catch {
                    // non-blocking
                }
            }

            // Process feature permissions
            let response = featureRes.status === 'fulfilled' ? featureRes.value : null;

            // Handle 401 token refresh retry
            if (response && response.status === 401) {
                const refreshed = await refreshAccessToken();
                if (refreshed) {
                    accessToken = authManager.getAccessToken();
                    response = await fetchWithTimeout(`${API_BASE_URL}/api/service_permission/permission-check/feature-permissions/?user_id=${userId}`, {
                        method: 'GET',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${accessToken}`,
                        },
                    });
                }
            }

            if (!response || !response.ok) {
                const apiError = new Error(`Feature permissions API failed: ${response ? response.status : 'network error'}`);
                apiError.answered = response && response.status < 500;
                throw apiError;
            }

            const data = await response.json();
            const parsedPermissions = parseFeaturePermissions(data.feature_permissions || {});

            const finalMap = {
                ...basePermissions,
                ...parsedPermissions,
            };

            setMenuPermissions(finalMap);
            setInitialized(true);
            retryCountRef.current = 0;

        } catch (err) {
            setError(err.message);

            setMenuPermissions(prev => {
                if (Object.keys(prev).length > PUBLIC_FEATURES.length) return prev;
                return createBasePermissionMap();
            });

            if (err.answered || retryCountRef.current >= MAX_MENU_RETRIES) {
                setInitialized(true);
            } else {
                const delay = MENU_RETRY_DELAYS_MS[retryCountRef.current] ?? 8000;
                retryCountRef.current += 1;
                clearTimeout(retryTimerRef.current);
                retryTimerRef.current = setTimeout(() => loadRef.current?.(), delay);
            }
        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, [createBasePermissionMap, getUserId, parseFeaturePermissions, initialized]);

    loadRef.current = loadAccessData;

    useEffect(() => {
        if (!initialized && !loadingRef.current) {
            loadAccessData();
        }
    }, [initialized, loadAccessData]);

    useEffect(() => () => clearTimeout(retryTimerRef.current), []);

    // Filtered hierarchical menu for sidebar
    const filteredMenuItems = useMemo(() => {
        const superUser = typeof window !== 'undefined' && authManager.isSuperUser();
        if (superUser) {
            return filterMenuItemsHierarchical(MENU_ITEMS, menuPermissions);
        }
        return filterMenuItemsHierarchical(MENU_ITEMS, menuPermissions);
    }, [filterMenuItemsHierarchical, menuPermissions]);

    // Check whether a specific item or route is accessible
    const canAccessItem = useCallback((item) => {
        if (typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser()) {
            return true;
        }
        if (!item) return false;

        const { key, parentKey, moduleKey } = item;

        // If it's a public feature, always accessible
        if (key && isPublicFeature(key)) return true;

        if (!menuPermissions || Object.keys(menuPermissions).length === 0) {
            return true;
        }

        // 1. Check item permission
        if (key && (viewPermissionsMap[key] !== undefined || menuPermissions[key] !== undefined)) {
            if (!menuPermissions[key]) return false;
        }

        // 2. Check parent permission
        if (parentKey && (viewPermissionsMap[parentKey] !== undefined || menuPermissions[parentKey] !== undefined)) {
            if (!menuPermissions[parentKey]) return false;
        }

        // 3. Check module permission
        if (moduleKey && (viewPermissionsMap[moduleKey] !== undefined || menuPermissions[moduleKey] !== undefined)) {
            if (!menuPermissions[moduleKey]) return false;
        }

        return true;
    }, [menuPermissions, viewPermissionsMap]);

    // Pre-computed search index for Global Search (PageSearch)
    const searchableItems = useMemo(() => {
        const flattened = flattenMenuItems(MENU_ITEMS).filter(canAccessItem);

        const allowedSupplements = SUPPLEMENTARY_ITEMS.filter((item) => {
            if (!canAccessItem(item)) return false;
            return !flattened.some((f) => f.url === item.url);
        }).map((item) => ({
            ...item,
            searchTerms: `${item.label} ${item.module || ''} ${(item.breadcrumbs || []).join(' ')} ${item.url ? item.url.replace(/[\/\-_?=&]/g, ' ') : ''} ${item.searchTerms || ''}`.toLowerCase(),
        }));

        const combined = [...flattened, ...allowedSupplements];
        const seen = new Set();
        const unique = [];

        for (const item of combined) {
            if (!item || !item.url) continue;
            const dedupeKey = `${(item.label || '').trim().toLowerCase()}:::${(item.url || '').trim().toLowerCase()}`;
            if (!seen.has(dedupeKey)) {
                seen.add(dedupeKey);
                unique.push(item);
            }
        }

        return unique;
    }, [canAccessItem]);

    // Quick menu permission check
    const hasMenuPermission = useCallback((menuKey) => {
        if (isPublicFeature(menuKey)) return true;
        if (typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser()) return true;
        return menuPermissions[menuKey] || false;
    }, [menuPermissions]);

    // Async check multiple permissions (e.g. ['view', 'create', 'update', 'delete'])
    const checkMultiplePermissions = useCallback(async (featureName, actionNames = ['view'], companyId = null) => {
        if (isPublicFeature(featureName) || (typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser())) {
            return grantAllActions(actionNames);
        }

        const userId = getUserId();
        const defaultCompanyId = typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
        let accessToken = await authManager.getValidAccessToken();

        if (!userId || !accessToken) {
            return (actionNames || []).reduce((acc, a) => ({ ...acc, [a]: false }), {});
        }

        const results = {};
        const missingActions = [];
        const ongoingPromises = [];

        actionNames.forEach(actionName => {
            const cacheKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;
            if (actionPermissionsCache[cacheKey] !== undefined) {
                results[actionName] = actionPermissionsCache[cacheKey];
            } else if (ongoingActionRequests.has(cacheKey)) {
                const waitPromise = new Promise((resolve) => {
                    const interval = setInterval(() => {
                        if (!ongoingActionRequests.has(cacheKey)) {
                            clearInterval(interval);
                            resolve({ actionName, result: actionPermissionsCache[cacheKey] || false });
                        }
                    }, 100);
                });
                ongoingPromises.push(waitPromise);
            } else {
                missingActions.push(actionName);
            }
        });

        if (missingActions.length > 0) {
            const missingKeys = missingActions.map(a => `${featureName}_${a}_${companyId || defaultCompanyId || 'default'}`);
            missingKeys.forEach(k => ongoingActionRequests.add(k));

            try {
                const checks = missingActions.map(action_name => ({
                    feature_name: featureName,
                    action_name,
                }));

                const requestBody = { user_name: userId, checks };
                let response = await fetchWithTimeout(`${API_BASE_URL}/api/service_permission/permission-check/bulk-check/`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${accessToken}`,
                    },
                    body: JSON.stringify(requestBody),
                });

                if (response.status === 401) {
                    const refreshed = await refreshAccessToken();
                    if (refreshed) {
                        accessToken = authManager.getAccessToken();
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
                    const updates = {};

                    missingActions.forEach(actionName => {
                        const cacheKey = `${featureName}_${actionName}_${companyId || defaultCompanyId || 'default'}`;
                        const match = bulkResults.find(
                            r => (r.feature === featureName || r.feature_name === featureName) &&
                                 (r.action === actionName || r.action_name === actionName)
                        );
                        const hasPerm = match ? match.has_permission : false;
                        results[actionName] = hasPerm;
                        updates[cacheKey] = hasPerm;
                    });

                    Object.assign(actionPermissionsCache, updates);
                    setActionPermissions(prev => ({ ...prev, ...updates }));
                } else {
                    missingActions.forEach(a => { results[a] = false; });
                }
            } catch {
                missingActions.forEach(a => { results[a] = false; });
            } finally {
                missingKeys.forEach(k => ongoingActionRequests.delete(k));
            }
        }

        if (ongoingPromises.length > 0) {
            const waited = await Promise.all(ongoingPromises);
            waited.forEach(({ actionName, result }) => {
                results[actionName] = result;
            });
        }

        return results;
    }, [getUserId]);

    // Check single action permission
    const checkPermission = useCallback(async (featureName, actionName = 'view', companyId = null) => {
        const res = await checkMultiplePermissions(featureName, [actionName], companyId);
        return res[actionName] || false;
    }, [checkMultiplePermissions]);

    // Check bulk permissions across multiple features
    const checkBulkPermissions = useCallback(async (featuresConfig, companyId = null) => {
        if (typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser()) {
            const superMap = {};
            Object.entries(featuresConfig || {}).forEach(([feat, acts]) => {
                superMap[feat] = {};
                (acts || []).forEach(a => { superMap[feat][a] = true; });
            });
            return superMap;
        }

        const entries = Object.entries(featuresConfig || {});
        const results = {};
        await Promise.all(
            entries.map(async ([feat, acts]) => {
                results[feat] = await checkMultiplePermissions(feat, acts, companyId);
            })
        );
        return results;
    }, [checkMultiplePermissions]);

    // Refresh permissions
    const refreshAccess = useCallback(() => {
        setInitialized(false);
        loadAccessData();
    }, [loadAccessData]);

    // Resolve breadcrumbs for a given pathname
    const getBreadcrumbs = useCallback((pathname) => {
        const item = findMenuItemByUrl(MENU_ITEMS, pathname);
        if (item && item.breadcrumbs) return item.breadcrumbs;
        return [];
    }, []);

    const featureKeys = useMemo(() => Object.keys(menuPermissions || {}), [menuPermissions]);

    const value = useMemo(() => ({
        loading,
        error,
        initialized,
        isSuperUser: isSuper,
        menuPermissions,
        features: FEATURE_NAMES,
        featureKeys,
        viewPermissionsMap,
        filteredMenuItems,
        searchableItems,
        hasMenuPermission,
        canAccess: canAccessItem,
        checkPermission,
        checkMultiplePermissions,
        checkBulkPermissions,
        refreshMenuPermissions: refreshAccess,
        refreshAccess,
        getBreadcrumbs,
        isPublicMenuItem,
    }), [
        loading,
        error,
        initialized,
        isSuper,
        menuPermissions,
        featureKeys,
        viewPermissionsMap,
        filteredMenuItems,
        searchableItems,
        hasMenuPermission,
        canAccessItem,
        checkPermission,
        checkMultiplePermissions,
        checkBulkPermissions,
        refreshAccess,
        getBreadcrumbs,
        isPublicMenuItem,
    ]);

    return (
        <MenuAPIInitializer onError={() => {}}>
            <MenuPermissionContext.Provider value={value}>
                {children}
            </MenuPermissionContext.Provider>
        </MenuAPIInitializer>
    );
};

export const useAppAccess = () => {
    const context = useContext(MenuPermissionContext);
    if (!context) {
        throw new Error('useAppAccess must be used within a MenuPermissionProvider / AppAccessProvider');
    }
    return context;
};

export const useMenuPermissionContext = useAppAccess;
export { FEATURE_NAMES, FEATURES };

export default MenuPermissionContext;