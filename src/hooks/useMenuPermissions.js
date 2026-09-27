'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { MENU_ITEMS } from '@/assets/data/menu-items';
import { PUBLIC_FEATURES, isPublicFeature } from '@/assets/data/publicFeatures';
import BaseURL from '@/components/utils/BaseURL';
import { authManager } from '@/utils/secureTokenManager';
import {
    checkPermissionVersion,
    fetchPermissionData,
    isAuthRoute,
    subscribePermissionChanges,
} from '@/utils/permissionSession';

const API_BASE_URL = BaseURL;

// Public menu items everyone can access (no permission check needed). Shared with the
// permission hooks and the menu export so all three layers agree on what is public.
const PUBLIC_MENU_ITEMS = PUBLIC_FEATURES;

// How often an open tab asks whether anyone's permissions changed. A change is
// also picked up when the tab regains focus.
const PERMISSION_VERSION_POLL_MS = 60 * 1000;

export const useMenuPermissions = () => {
    const [menuPermissions, setMenuPermissions] = useState({});
    const [filteredMenuItems, setFilteredMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [initialized, setInitialized] = useState(false);

    // Use ref to prevent multiple concurrent loads
    const loadingRef = useRef(false);

    /**
     * Check if a menu item is public (accessible to everyone)
     */
    const isPublicMenuItem = useCallback((menuKey) => isPublicFeature(menuKey), []);

    // ✅ STABLE: Enhanced filter function that handles public items
    const filterMenuItemsHierarchical = useCallback((menuItems, permissionMap) => {
        const filteredItems = [];

        for (const item of menuItems) {
            // Skip hidden items
            if (item.hideInMenu === true) {
                continue;
            }

            // Always include title items
            if (item.isTitle) {
                filteredItems.push(item);
                continue;
            }

            // Handle items with children
            if (item.children && item.children.length > 0) {
                const filteredChildren = filterMenuItemsHierarchical(item.children, permissionMap);

                if (filteredChildren.length > 0) {
                    filteredItems.push({
                        ...item,
                        children: filteredChildren
                    });
                }
            } else {
                // Leaf item - check if it's public OR user has permission
                if (isPublicMenuItem(item.key) || permissionMap[item.key] === true) {
                    filteredItems.push(item);
                }
            }
        }

        return filteredItems;
    }, [isPublicMenuItem]);

    // Sent for older HRM builds only: HRM now answers for the logged-in user
    // whatever this says (it used to trust it, so anyone could read anyone's menu).
    const getUserId = useCallback(() => {
        try {
            return localStorage.getItem('employee_id') || localStorage.getItem('username') || '';
        } catch (error) {
            return '';
        }
    }, []);

    // ✅ Parse feature permissions response into permission map
    const parseFeaturePermissions = useCallback((featurePermissions) => {
        const permissionMap = {};

        // Helper function to extract permissions from hierarchy
        const extractPermissions = (item) => {
            // Check parent permission
            if (item.name && item.has_permission !== undefined) {
                permissionMap[item.name] = item.has_permission;
            }

            // Check children permissions
            if (item.children && Array.isArray(item.children)) {
                item.children.forEach(child => {
                    if (child.name && child.has_permission !== undefined) {
                        permissionMap[child.name] = child.has_permission;
                    }
                });
            }
        };

        // Parse each feature in the response
        Object.values(featurePermissions).forEach(feature => {
            extractPermissions(feature);
        });

        return permissionMap;
    }, []);

    // ✅ Create base permission map with public items always granted
    const createBasePermissionMap = useCallback(() => {
        const baseMap = {};

        // Grant permission to all public items by default
        PUBLIC_MENU_ITEMS.forEach(publicKey => {
            baseMap[publicKey] = true;
        });

        return baseMap;
    }, []);

    const applyPermissionMap = useCallback((permissionMap) => {
        setMenuPermissions(permissionMap);
        setFilteredMenuItems(filterMenuItemsHierarchical(MENU_ITEMS, permissionMap));
    }, [filterMenuItemsHierarchical]);

    /**
     * Load the menu permissions. Runs on mount and again whenever HRM's
     * permission version changes, so an edit to the user's grants shows up
     * without a page reload.
     *
     * If they cannot be loaded, the session ends (fetchPermissionData signs the
     * user out): the menu and page guards cannot work without them.
     */
    const loadMenuPermissions = useCallback(async () => {
        if (loadingRef.current) return;

        const basePermissions = createBasePermissionMap();

        // Sign-in and password pages have no menu, and a password-change token
        // is not allowed to ask.
        if (isAuthRoute()) {
            applyPermissionMap(basePermissions);
            setLoading(false);
            setInitialized(true);
            return;
        }

        try {
            loadingRef.current = true;
            setLoading(true);
            setError(null);

            // Superusers see every item; the flag comes from the signed token.
            if (authManager.isSuperUser()) {
                const allPermissions = { ...basePermissions };
                const extractAllKeys = (items) => {
                    items.forEach(item => {
                        if (!item.isTitle) {
                            allPermissions[item.key] = true;
                            if (item.children && item.children.length > 0) {
                                extractAllKeys(item.children);
                            }
                        }
                    });
                };
                extractAllKeys(MENU_ITEMS);
                applyPermissionMap(allPermissions);
                setInitialized(true);
                return;
            }

            const accessToken = await authManager.getValidAccessToken();
            if (!accessToken) {
                // getValidAccessToken has already ended the session.
                return;
            }

            const query = new URLSearchParams({ user_id: getUserId() }).toString();
            const data = await fetchPermissionData(
                `${API_BASE_URL}/api/service_permission/permission-check/feature-permissions/?${query}`,
                { method: 'GET', headers: { 'Content-Type': 'application/json' } },
            );

            const apiPermissionMap = parseFeaturePermissions(data.feature_permissions || {});
            applyPermissionMap({ ...basePermissions, ...apiPermissionMap });
            setInitialized(true);
        } catch (error) {
            // fetchPermissionData has signed the user out; show only public items
            // until the redirect lands.
            setError(error.message);
            applyPermissionMap(basePermissions);
            setInitialized(true);
        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, [getUserId, parseFeaturePermissions, createBasePermissionMap, applyPermissionMap]);

    // Load on mount.
    useEffect(() => {
        loadMenuPermissions();
    }, [loadMenuPermissions]);

    // Reload when anyone's permissions change: HRM's permission version is
    // checked every minute and whenever the tab comes back into view.
    useEffect(() => {
        if (typeof window === 'undefined' || isAuthRoute()) return undefined;

        const unsubscribe = subscribePermissionChanges(() => loadMenuPermissions());
        checkPermissionVersion();
        const timer = setInterval(checkPermissionVersion, PERMISSION_VERSION_POLL_MS);
        const onVisible = () => {
            if (document.visibilityState === 'visible') checkPermissionVersion();
        };
        window.addEventListener('focus', checkPermissionVersion);
        document.addEventListener('visibilitychange', onVisible);

        return () => {
            unsubscribe();
            clearInterval(timer);
            window.removeEventListener('focus', checkPermissionVersion);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [loadMenuPermissions]);

    // ✅ Enhanced permission check that considers public items
    const hasMenuPermission = useCallback((menuKey) => {
        // Public items are always accessible
        if (isPublicMenuItem(menuKey)) {
            return true;
        }
        return menuPermissions[menuKey] || false;
    }, [menuPermissions, isPublicMenuItem]);

    const refreshMenuPermissions = useCallback(() => {
        loadMenuPermissions();
    }, [loadMenuPermissions]);

    // ✅ Enhanced stats that separate public and protected items
    const getMenuStats = useCallback(() => {
        const allPermissionKeys = Object.keys(menuPermissions);
        const publicKeys = allPermissionKeys.filter(key => isPublicMenuItem(key));
        const protectedKeys = allPermissionKeys.filter(key => !isPublicMenuItem(key));
        const allowedProtectedKeys = protectedKeys.filter(key => menuPermissions[key]);
        const deniedProtectedKeys = protectedKeys.filter(key => !menuPermissions[key]);

        return {
            totalFeatures: allPermissionKeys.length,
            publicFeatures: publicKeys.length,
            protectedFeatures: protectedKeys.length,
            allowedFeatures: publicKeys.length + allowedProtectedKeys.length, // Public + allowed protected
            deniedFeatures: deniedProtectedKeys.length, // Only denied protected items
            publicKeys,
            allowedProtectedKeys,
            deniedProtectedKeys,
            permissionRate: protectedKeys.length > 0 ?
                Math.round((allowedProtectedKeys.length / protectedKeys.length) * 100) : 100
        };
    }, [menuPermissions, isPublicMenuItem]);

    // ✅ Get public menu items info
    const getPublicMenuInfo = useCallback(() => {
        return {
            publicItems: PUBLIC_MENU_ITEMS,
            count: PUBLIC_MENU_ITEMS.length,
            isPublic: isPublicMenuItem
        };
    }, [isPublicMenuItem]);

    // Memoised: this is the context value for the whole app, and a new object
    // on every render re-rendered every consumer.
    return useMemo(() => ({
        loading,
        error,
        menuPermissions,
        filteredMenuItems,
        hasMenuPermission,
        refreshMenuPermissions,
        getMenuStats,
        getPublicMenuInfo,
        isPublicMenuItem,
        initialized
    }), [loading, error, menuPermissions, filteredMenuItems, hasMenuPermission, refreshMenuPermissions,
        getMenuStats, getPublicMenuInfo, isPublicMenuItem, initialized]);
};