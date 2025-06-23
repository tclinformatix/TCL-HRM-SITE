'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { MENU_ITEMS } from '@/assets/data/menu-items';
// import { getAllMenuKeys } from '@/utils/menuApiService'; // If needed

export const useMenuPermissions = () => {
    const { checkPermission } = usePermissions();
    const [menuPermissions, setMenuPermissions] = useState({});
    const [filteredMenuItems, setFilteredMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Use ref to track if we're already loading to prevent multiple concurrent loads
    const loadingRef = useRef(false);

    // ✅ FIXED: Stable function - no dependencies that change
    const getLeafMenuKeys = useCallback((menuItems) => {
        const keys = [];

        const extractKeys = (items) => {
            items.forEach(item => {
                if (!item.isTitle) {
                    if (item.children && item.children.length > 0) {
                        // If has children, get keys from children (not the parent)
                        extractKeys(item.children);
                    } else {
                        // Leaf node - this is an actual feature
                        keys.push(item.key);
                    }
                }
            });
        };

        extractKeys(menuItems);
        return keys;
    }, []); // No dependencies - this function is pure

    // ✅ FIXED: Stable function - no dependencies that change
    const filterMenuItemsHierarchical = useCallback((menuItems, permissionMap) => {
        const filteredItems = [];

        for (const item of menuItems) {
            // Always include title items
            if (item.isTitle) {
                filteredItems.push(item);
                continue;
            }

            // Handle items with children
            if (item.children && item.children.length > 0) {
                // Recursively filter children
                const filteredChildren = filterMenuItemsHierarchical(item.children, permissionMap);

                // Only include parent if it has accessible children
                if (filteredChildren.length > 0) {
                    filteredItems.push({
                        ...item,
                        children: filteredChildren
                    });
                }
            } else {
                // Leaf item - check if user has view permission
                if (permissionMap[item.key] === true) {
                    filteredItems.push(item);
                }
            }
        }

        return filteredItems;
    }, []); // No dependencies - this function is pure

    // ✅ FIXED: Create stable version that doesn't recreate unnecessarily
    const loadMenuPermissions = useCallback(async () => {
        // Prevent concurrent loading
        if (loadingRef.current) {
            console.log('🔄 Menu permissions already loading, skipping...');
            return;
        }

        try {
            loadingRef.current = true;
            setLoading(true);
            setError(null);

            console.log('🔄 Loading menu permissions...');

            // Get only leaf menu keys (actual features)
            const leafMenuKeys = getLeafMenuKeys(MENU_ITEMS);
            console.log('📋 Menu features to check:', leafMenuKeys);

            // Check "view" permission for each feature
            const permissionMap = {};

            // Process permissions sequentially to avoid overwhelming the API
            for (const key of leafMenuKeys) {
                try {
                    console.log(`🔍 Checking view permission for: ${key}`);
                    const hasPermission = await checkPermission(key, 'view');
                    permissionMap[key] = hasPermission;
                    console.log(`${hasPermission ? '✅' : '❌'} ${key}: ${hasPermission ? 'ALLOWED' : 'DENIED'}`);
                } catch (error) {
                    console.warn(`⚠️ Failed to check permission for ${key}:`, error);
                    permissionMap[key] = false;
                }
            }

            // Filter menu items based on permissions
            const filtered = filterMenuItemsHierarchical(MENU_ITEMS, permissionMap);

            // Log results
            const allowedCount = Object.values(permissionMap).filter(Boolean).length;
            console.log('✅ Menu permissions loaded:', {
                totalFeatures: leafMenuKeys.length,
                allowedFeatures: allowedCount,
                deniedFeatures: leafMenuKeys.length - allowedCount,
                filteredMenuItems: filtered.length
            });

            console.log('📊 Permission breakdown:');
            leafMenuKeys.forEach(key => {
                console.log(`  ${permissionMap[key] ? '✅' : '❌'} ${key}`);
            });

            setMenuPermissions(permissionMap);
            setFilteredMenuItems(filtered);

        } catch (error) {
            console.error('❌ Failed to load menu permissions:', error);
            setError(error.message);
            // Fallback: show all menu items if permission check fails
            setFilteredMenuItems(MENU_ITEMS);
            setMenuPermissions({});
        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, []); // ✅ Empty dependencies - checkPermission is stable, other functions are pure

    const hasMenuPermission = useCallback((menuKey) => {
        return menuPermissions[menuKey] || false;
    }, [menuPermissions]);

    const getFilteredMenuItems = useCallback(() => {
        return filteredMenuItems;
    }, [filteredMenuItems]);

    const refreshMenuPermissions = useCallback(() => {
        console.log('🔄 Refreshing menu permissions...');
        loadMenuPermissions();
    }, [loadMenuPermissions]);

    // Get menu statistics for debugging
    const getMenuStats = useCallback(() => {
        const leafKeys = getLeafMenuKeys(MENU_ITEMS);
        const allowedKeys = leafKeys.filter(key => menuPermissions[key]);
        const deniedKeys = leafKeys.filter(key => !menuPermissions[key]);

        return {
            totalFeatures: leafKeys.length,
            allowedFeatures: allowedKeys.length,
            deniedFeatures: deniedKeys.length,
            allowedKeys,
            deniedKeys,
            permissionRate: Math.round((allowedKeys.length / leafKeys.length) * 100)
        };
    }, [menuPermissions]);

    // ✅ FIXED: Load permissions on mount only, no dependency on functions
    useEffect(() => {
        let mounted = true;

        const initializeMenuPermissions = async () => {
            if (mounted) {
                await loadMenuPermissions();
            }
        };

        initializeMenuPermissions();

        return () => {
            mounted = false;
            loadingRef.current = false;
        };
    }, []); // ✅ Empty dependency array - only run once on mount

    return {
        loading,
        error,
        menuPermissions,
        filteredMenuItems,
        hasMenuPermission,
        getFilteredMenuItems,
        refreshMenuPermissions,
        getMenuStats
    };
};