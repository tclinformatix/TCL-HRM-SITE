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

// Permission changes are pushed over the notifications WebSocket (on connect
// and on every change — see AppNotificationContext). This poll is only the
// safety net for a socket that is down. Polling every minute and on every focus,
// from every tab behind one office IP, was a steady load the host's abuse
// filter noticed.
const PERMISSION_VERSION_POLL_MS = 15 * 60 * 1000;

const MENU_PERMISSIONS_CACHE_KEY = 'menu_permissions_cache';

const readCachedPermissionMap = (userKey) => {
    if (typeof window === 'undefined' || !userKey) return null;
    try {
        const raw = window.sessionStorage.getItem(MENU_PERMISSIONS_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.userKey === userKey && parsed.map && typeof parsed.map === 'object') {
            return parsed.map;
        }
    } catch {
        // Ignore storage read/parse errors
    }
    return null;
};

const writeCachedPermissionMap = (userKey, map) => {
    if (typeof window === 'undefined' || !userKey || !map) return;
    try {
        window.sessionStorage.setItem(MENU_PERMISSIONS_CACHE_KEY, JSON.stringify({ userKey, map }));
    } catch {
        // Ignore storage quota errors
    }
};

const clearCachedPermissionMap = () => {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.removeItem(MENU_PERMISSIONS_CACHE_KEY);
    } catch {
        // Ignore storage errors
    }
};

export const useMenuPermissions = () => {
    const [menuPermissions, setMenuPermissions] = useState({});
    const [filteredMenuItems, setFilteredMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [initialized, setInitialized] = useState(false);

    // Use ref to prevent multiple concurrent loads
    const loadingRef = useRef(false);
    // A reload asked for while one was running; run it once that one ends.
    const reloadPendingRef = useRef(false);
    // Set once a menu has been shown. Reloads after that are silent.
    const loadedRef = useRef(false);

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

    // Signature of the map last applied. A reload that returns the same grants
    // changes nothing: a new menu array re-runs AppMenu's path effect, which
    // re-collapses the sidebar and scrolls it back to the active item.
    const appliedSignatureRef = useRef(null);

    const applyPermissionMap = useCallback((permissionMap) => {
        const signature = JSON.stringify(Object.keys(permissionMap).sort().map((key) => [key, permissionMap[key]]));
        if (signature === appliedSignatureRef.current) return;
        appliedSignatureRef.current = signature;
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
        if (loadingRef.current) {
            reloadPendingRef.current = true;
            return;
        }

        const basePermissions = createBasePermissionMap();

        // Sign-in and password pages have no menu, and a password-change token
        // is not allowed to ask.
        if (isAuthRoute()) {
            applyPermissionMap(basePermissions);
            setLoading(false);
            setInitialized(true);
            return;
        }

        const grantEveryMenuItem = () => {
            const allPermissions = { ...basePermissions };
            const addKeys = (items) => {
                items.forEach((item) => {
                    if (item.isTitle) return;
                    allPermissions[item.key] = true;
                    if (item.children?.length) addKeys(item.children);
                });
            };
            addKeys(MENU_ITEMS);
            applyPermissionMap(allPermissions);
            loadedRef.current = true;
            setInitialized(true);
        };

        // Only the first load shows "Loading menu...". Hydrate optimistically from
        // sessionStorage when available so hard reloads show the menu at once
        // while the authoritative fetch still verifies grants in the background.
        const userId = getUserId() || String(authManager.getTokenPayload()?.user_id || '');
        if (!loadedRef.current && !authManager.isSuperUser() && authManager.hasSessionHint()) {
            const cachedApiMap = readCachedPermissionMap(userId);
            if (cachedApiMap) {
                applyPermissionMap({ ...basePermissions, ...cachedApiMap });
                loadedRef.current = true;
                setLoading(false);
                setInitialized(true);
            }
        }

        // Reloads (the permission version moved, or cache hydrated) swap the new menu in
        // when it arrives without blanking the sidebar with a spinner.
        const background = loadedRef.current;

        try {
            loadingRef.current = true;
            if (!background) setLoading(true);
            setError(null);

            // Superusers see every item; the flag comes from the signed token.
            if (authManager.isSuperUser()) {
                grantEveryMenuItem();
                return;
            }

            const accessToken = await authManager.getValidAccessToken();
            if (!accessToken) {
                // getValidAccessToken has already ended the session.
                return;
            }

            // A new tab holds no token until the line above fetches one, so the check
            // before it could not tell. Asking HRM instead would list only the
            // superuser's explicit grants, usually a handful of items.
            if (authManager.isSuperUser()) {
                grantEveryMenuItem();
                return;
            }

            const query = new URLSearchParams({ user_id: getUserId() }).toString();
            const data = await fetchPermissionData(
                `${API_BASE_URL}/api/service_permission/permission-check/feature-permissions/?${query}`,
                { method: 'GET', headers: { 'Content-Type': 'application/json' } },
            );

            const apiPermissionMap = parseFeaturePermissions(data.feature_permissions || {});
            writeCachedPermissionMap(userId, apiPermissionMap);
            applyPermissionMap({ ...basePermissions, ...apiPermissionMap });
            loadedRef.current = true;
            setInitialized(true);
        } catch (error) {
            setError(error.message);
            // A reload that got no answer keeps the menu already shown. Otherwise
            // fetchPermissionData has signed the user out; show only public
            // items until the redirect lands.
            if (!(background && error?.transient)) {
                applyPermissionMap(basePermissions);
            }
            setInitialized(true);
        } finally {
            setLoading(false);
            loadingRef.current = false;
            if (reloadPendingRef.current) {
                reloadPendingRef.current = false;
                loadMenuPermissions();
            }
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

        const unsubscribe = subscribePermissionChanges(() => {
            clearCachedPermissionMap();
            loadMenuPermissions();
        });
        // Baseline before the socket opens; the socket keeps it current after.
        checkPermissionVersion();
        const timer = setInterval(() => {
            if (document.visibilityState === 'hidden') return;
            checkPermissionVersion();
        }, PERMISSION_VERSION_POLL_MS);

        return () => {
            unsubscribe();
            clearInterval(timer);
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