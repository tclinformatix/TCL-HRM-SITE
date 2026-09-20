'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { MENU_ITEMS } from '@/assets/data/menu-items';
import { PUBLIC_FEATURES, isPublicFeature } from '@/assets/data/publicFeatures';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager, authManager, refreshAccessToken } from '@/utils/secureTokenManager';
import { fetchWithTimeout } from '@/utils/fetchWithTimeout';

const API_BASE_URL = BaseURL;

// Public menu items everyone can access (no permission check needed). Shared with the
// permission hooks and the menu export so all three layers agree on what is public.
const PUBLIC_MENU_ITEMS = PUBLIC_FEATURES;

// Backoff for transient menu-load failures (backend still booting, network blip).
const MENU_RETRY_DELAYS_MS = [1000, 3000, 8000];
const MAX_MENU_RETRIES = MENU_RETRY_DELAYS_MS.length;

export const useMenuPermissions = () => {
    const [menuPermissions, setMenuPermissions] = useState({});
    const [filteredMenuItems, setFilteredMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [initialized, setInitialized] = useState(false);

    // Use ref to prevent multiple concurrent loads
    const loadingRef = useRef(false);

    // Retry bookkeeping for transient failures. MenuPermissionProvider sits at the app root
    // and never remounts, so a failed load has no natural second chance — without this the
    // public-only fallback menu sticks until the user hard-reloads.
    const retryCountRef = useRef(0);
    const retryTimerRef = useRef(null);
    const loadRef = useRef(null);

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

    // ✅ Get user ID based on superuser status
    const getUserId = useCallback(() => {
        try {
            const isSuperUser = authManager.isSuperUser();

            if (isSuperUser) {
                // For superuser, use username
                return localStorage.getItem('username') || 'admin';
            } else {
                // For regular user, use employee_id
                return localStorage.getItem('employee_id');
            }
        } catch (error) {
            // console.error('Error getting user ID:', error);
            return null;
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

    // ✅ LOAD MENU PERMISSIONS ONLY ONCE using feature-permissions API
    const loadMenuPermissions = useCallback(async () => {
        // Prevent multiple concurrent loads
        if (loadingRef.current || initialized) {
            // console.log('🔄 Menu permissions already loaded/loading, skipping...');
            return;
        }

        try {
            loadingRef.current = true;
            setLoading(true);
            setError(null);

            // console.log('📋 INITIAL LOAD: Menu permissions using feature-permissions API...');

            // Start with base permissions (public items)
            const basePermissions = createBasePermissionMap();

            // ✅ IMMEDIATE SUPERUSER CHECK - No API calls needed
            const isSuperUser = authManager.isSuperUser();
            // console.log(`👤 Menu permissions - User type: ${isSuperUser ? 'SUPERUSER' : 'REGULAR'}`);

            if (isSuperUser) {
                // console.log('👑 SUPERUSER: Auto-granting ALL menu permissions (NO API CALLS)');

                // Create permission map for all menu items (including public ones)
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
                // console.log('📊 SUPERUSER menu permissions:', Object.keys(allPermissions).length, 'features granted');
                // console.log('📊 Public items auto-granted:', PUBLIC_MENU_ITEMS);

                setMenuPermissions(allPermissions);
                const filtered = filterMenuItemsHierarchical(MENU_ITEMS, allPermissions);
                setFilteredMenuItems(filtered); // Filter out hideInMenu for superuser too
                setInitialized(true);
                return;
            }

            // ✅ REGULAR USER - Call feature-permissions API
            // console.log('📡 REGULAR USER: Calling feature-permissions API...');
            // console.log('📊 Public items auto-granted:', PUBLIC_MENU_ITEMS);

            // Get user ID based on user type
            const userId = getUserId();
            let accessToken = await authManager.getValidAccessToken();

            if (!userId || !accessToken) {
                authManager.handleSessionExpired(true);
                throw new Error('Missing user credentials');
            }

            // console.log(`🌐 Calling feature-permissions API for regular user: ${userId}`);

            let response = await fetchWithTimeout(`${API_BASE_URL}/api/service_permission/permission-check/feature-permissions/?user_id=${userId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`,
                },
            });

            // Fetch protected view permissions list concurrently
            let protectedPermsMap = {};
            try {
                const viewPermsResponse = await fetch(`${API_BASE_URL}/api/system_manager/common-properties/view-permissions/`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${accessToken}`,
                    },
                });
                if (viewPermsResponse.ok) {
                    protectedPermsMap = await viewPermsResponse.json();
                }
            } catch (err) {
                // non-blocking
            }

            // Auto-refresh token on 401 and retry once
            if (response.status === 401) {
                const refreshed = await refreshAccessToken();
                if (refreshed) {
                    accessToken = authManager.getAccessToken() || authManager.getRawAccessToken();
                    response = await fetchWithTimeout(`${API_BASE_URL}/api/service_permission/permission-check/feature-permissions/?user_id=${userId}`, {
                        method: 'GET',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${accessToken}`,
                        },
                    });
                }
            }

            if (!response.ok) {
                const apiError = new Error(`Feature permissions API failed: ${response.status}`);
                // A 4xx is an answer about this user; a 5xx is the server having a bad time.
                apiError.answered = response.status < 500;
                throw apiError;
            }

            const data = await response.json();
            const featurePermissions = data.feature_permissions || {};

            // console.log('📊 Feature permissions response:', featurePermissions);

            // Parse the hierarchical response into a flat permission map
            const apiPermissionMap = parseFeaturePermissions(featurePermissions);

            // Merge with base permissions (public items take precedence)
            const finalPermissionMap = {
                ...basePermissions,
                ...apiPermissionMap
            };

            // console.log('📋 Final permission map (including public items):', finalPermissionMap);

            // Filter menu items based on permissions (including public items)
            const filtered = filterMenuItemsHierarchical(MENU_ITEMS, finalPermissionMap);

            setMenuPermissions(finalPermissionMap);
            setFilteredMenuItems(filtered);
            setInitialized(true);
            retryCountRef.current = 0;

        } catch (error) {
            // console.error('❌ Failed to load menu permissions:', error);
            setError(error.message);

            // Fallback: only fall back to public menu items if we have never successfully loaded permissions
            setMenuPermissions(prev => {
                if (Object.keys(prev).length > PUBLIC_MENU_ITEMS.length) {
                    return prev;
                }
                const fallbackPermissions = createBasePermissionMap();
                const fallbackFiltered = filterMenuItemsHierarchical(MENU_ITEMS, fallbackPermissions);
                setFilteredMenuItems(fallbackFiltered);
                return fallbackPermissions;
            });

            // Only latch when the API actually answered. Latching on a network error or a
            // timeout pinned the public-only fallback menu for the whole session — the user
            // had to hard-reload to get their menu back after a few seconds of downtime.
            if (error.answered || retryCountRef.current >= MAX_MENU_RETRIES) {
                setInitialized(true);
            } else {
                // Backend is probably still coming up. Back off and try again.
                const delay = MENU_RETRY_DELAYS_MS[retryCountRef.current] ?? 8000;
                retryCountRef.current += 1;
                clearTimeout(retryTimerRef.current);
                retryTimerRef.current = setTimeout(() => loadRef.current?.(), delay);
            }

        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, [getUserId, parseFeaturePermissions, filterMenuItemsHierarchical, createBasePermissionMap, initialized]);

    // Keep the retry timer pointed at the current loader without making it an effect dep
    loadRef.current = loadMenuPermissions;

    // ✅ LOAD ONLY ONCE ON MOUNT
    useEffect(() => {
        if (!initialized && !loadingRef.current) {
            loadMenuPermissions();
        }
    }, [initialized, loadMenuPermissions]);

    useEffect(() => () => clearTimeout(retryTimerRef.current), []);

    // ✅ Enhanced permission check that considers public items
    const hasMenuPermission = useCallback((menuKey) => {
        // Public items are always accessible
        if (isPublicMenuItem(menuKey)) {
            return true;
        }
        return menuPermissions[menuKey] || false;
    }, [menuPermissions, isPublicMenuItem]);

    const refreshMenuPermissions = useCallback(() => {
        // console.log('🔄 Refreshing menu permissions...');
        setInitialized(false);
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

    return {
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
    };
};