'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { MENU_ITEMS } from '@/assets/data/menu-items';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager, authManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

// Define public menu items that everyone can access (no permission check needed)
const PUBLIC_MENU_ITEMS = [
    'analytics', // Dashboard analytics is public
    'settings',  // Settings page is also public
    'accounting-reports', //Remove 'accounting-reports' from PUBLIC_MENU_ITEMS in useMenuPermissions.js. in production
    // TEMP: Planning & Forecasting slugs are not yet seeded in the permission registry.
    // Expose the module's menu entries publicly for now so it is accessible during build-out.
    // TODO: remove these once the planning slugs are registered in service_permission.
    'pf-dashboard',         // Portfolio Cockpit
    'planning-program',     // Projects Explorer
    'planning-portfolio',   // Portfolios & Programs (structure)
    'planning-calendar',    // Calendars
    'resource-planning',    // Resource Pool
    'pf-reports',           // Dashboards & Reports
    'construction-contract',// Construction & WIP
];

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
    const isPublicMenuItem = useCallback((menuKey) => {
        return PUBLIC_MENU_ITEMS.includes(menuKey);
    }, []);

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
            const accessToken = secureTokenManager.getToken('access_token');

            if (!userId || !accessToken) {
                throw new Error('Missing user credentials');
            }

            // console.log(`🌐 Calling feature-permissions API for regular user: ${userId}`);

            const response = await fetch(`${API_BASE_URL}/api/service_permission/permission-check/feature-permissions/?user_id=${userId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`,
                },
            });

            if (!response.ok) {
                throw new Error(`Feature permissions API failed: ${response.status}`);
            }

            const data = await response.json();
            const featurePermissions = data.feature_permissions || {};

            // console.log('📊 Feature permissions response:', featurePermissions);

            // Parse the hierarchical response into a flat permission map
            const apiPermissionMap = parseFeaturePermissions(featurePermissions);

            // Merge with base permissions (public items take precedence)
            const finalPermissionMap = { ...basePermissions, ...apiPermissionMap };

            // console.log('📋 Final permission map (including public items):', finalPermissionMap);

            // Filter menu items based on permissions (including public items)
            const filtered = filterMenuItemsHierarchical(MENU_ITEMS, finalPermissionMap);

            setMenuPermissions(finalPermissionMap);
            setFilteredMenuItems(filtered);
            setInitialized(true);

        } catch (error) {
            // console.error('❌ Failed to load menu permissions:', error);
            setError(error.message);

            // Fallback: show only public menu items on error (safer approach)
            const fallbackPermissions = createBasePermissionMap();
            const fallbackFiltered = filterMenuItemsHierarchical(MENU_ITEMS, fallbackPermissions);

            setFilteredMenuItems(fallbackFiltered);
            setMenuPermissions(fallbackPermissions);
            setInitialized(true);

        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, [getUserId, parseFeaturePermissions, filterMenuItemsHierarchical, createBasePermissionMap, initialized]);

    // ✅ LOAD ONLY ONCE ON MOUNT
    useEffect(() => {
        if (!initialized && !loadingRef.current) {
            loadMenuPermissions();
        }
    }, [initialized, loadMenuPermissions]);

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