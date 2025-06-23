'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { MENU_ITEMS } from '@/assets/data/menu-items';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';

export const useMenuPermissions = () => {
    const [menuPermissions, setMenuPermissions] = useState({});
    const [filteredMenuItems, setFilteredMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [initialized, setInitialized] = useState(false);

    // Use ref to prevent multiple concurrent loads
    const loadingRef = useRef(false);

    // ✅ STABLE: Pure function - no dependencies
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
                const filteredChildren = filterMenuItemsHierarchical(item.children, permissionMap);

                if (filteredChildren.length > 0) {
                    filteredItems.push({
                        ...item,
                        children: filteredChildren
                    });
                }
            } else {
                // Leaf item - check if user has permission
                if (permissionMap[item.key] === true) {
                    filteredItems.push(item);
                }
            }
        }

        return filteredItems;
    }, []);

    // ✅ Get user ID based on superuser status
    const getUserId = useCallback(() => {
        try {
            const isSuperUser = localStorage.getItem('super_user') === 'true';

            if (isSuperUser) {
                // For superuser, use username
                return localStorage.getItem('username') || 'admin';
            } else {
                // For regular user, use employee_id
                return localStorage.getItem('employee_id');
            }
        } catch (error) {
            console.error('Error getting user ID:', error);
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

    // ✅ LOAD MENU PERMISSIONS ONLY ONCE using feature-permissions API
    const loadMenuPermissions = useCallback(async () => {
        // Prevent multiple concurrent loads
        if (loadingRef.current || initialized) {
            console.log('🔄 Menu permissions already loaded/loading, skipping...');
            return;
        }

        try {
            loadingRef.current = true;
            setLoading(true);
            setError(null);

            console.log('📋 INITIAL LOAD: Menu permissions using feature-permissions API...');

            // ✅ IMMEDIATE SUPERUSER CHECK - No API calls needed
            const isSuperUser = localStorage.getItem('super_user') === 'true';
            console.log(`👤 Menu permissions - User type: ${isSuperUser ? 'SUPERUSER' : 'REGULAR'}`);

            if (isSuperUser) {
                console.log('👑 SUPERUSER: Auto-granting ALL menu permissions (NO API CALLS)');

                // Create permission map for all menu items
                const allPermissions = {};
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
                console.log('📊 SUPERUSER menu permissions:', Object.keys(allPermissions).length, 'features granted');

                setMenuPermissions(allPermissions);
                setFilteredMenuItems(MENU_ITEMS); // Show all menu items for superuser
                setInitialized(true);
                return;
            }

            // ✅ REGULAR USER - Call feature-permissions API
            console.log('📡 REGULAR USER: Calling feature-permissions API...');

            // Get user ID based on user type
            const userId = getUserId();
            const accessToken = localStorage.getItem('access_token');

            if (!userId || !accessToken) {
                throw new Error('Missing user credentials');
            }

            console.log(`🌐 Calling feature-permissions API for regular user: ${userId}`);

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

            console.log('📊 Feature permissions response:', featurePermissions);

            // Parse the hierarchical response into a flat permission map
            const permissionMap = parseFeaturePermissions(featurePermissions);

            console.log('📋 Parsed permission map:', permissionMap);

            // Filter menu items based on permissions
            const filtered = filterMenuItemsHierarchical(MENU_ITEMS, permissionMap);

            // Log results
            const allowedCount = Object.values(permissionMap).filter(Boolean).length;
            const totalCount = Object.keys(permissionMap).length;

            console.log('✅ Menu permissions loaded:', {
                totalFeatures: totalCount,
                allowedFeatures: allowedCount,
                deniedFeatures: totalCount - allowedCount,
                filteredMenuItems: filtered.length
            });

            setMenuPermissions(permissionMap);
            setFilteredMenuItems(filtered);
            setInitialized(true);

        } catch (error) {
            console.error('❌ Failed to load menu permissions:', error);
            setError(error.message);

            // Fallback: show no menu items on error (safer approach)
            setFilteredMenuItems([]);
            setMenuPermissions({});
            setInitialized(true);

        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, [getUserId, parseFeaturePermissions, filterMenuItemsHierarchical]);

    // ✅ LOAD ONLY ONCE ON MOUNT
    useEffect(() => {
        if (!initialized && !loadingRef.current) {
            loadMenuPermissions();
        }
    }, []); // ✅ Empty dependency array - only run once

    const hasMenuPermission = useCallback((menuKey) => {
        return menuPermissions[menuKey] || false;
    }, [menuPermissions]);

    const refreshMenuPermissions = useCallback(() => {
        console.log('🔄 Refreshing menu permissions...');
        setInitialized(false);
        loadMenuPermissions();
    }, [loadMenuPermissions]);

    const getMenuStats = useCallback(() => {
        const totalFeatures = Object.keys(menuPermissions).length;
        const allowedFeatures = Object.values(menuPermissions).filter(Boolean).length;
        const deniedFeatures = totalFeatures - allowedFeatures;

        return {
            totalFeatures,
            allowedFeatures,
            deniedFeatures,
            permissionRate: totalFeatures > 0 ? Math.round((allowedFeatures / totalFeatures) * 100) : 0
        };
    }, [menuPermissions]);

    return {
        loading,
        error,
        menuPermissions,
        filteredMenuItems,
        hasMenuPermission,
        refreshMenuPermissions,
        getMenuStats,
        initialized
    };
};