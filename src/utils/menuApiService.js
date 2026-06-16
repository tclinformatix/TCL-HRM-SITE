import { MENU_ITEMS } from '@/assets/data/menu-items';
import BaseURL from '@/components/BaseURL';

const TEMP_API_URL = BaseURL;

// Define public menu items that everyone can access (no permission check needed)
const PUBLIC_MENU_ITEMS = [
    'analytics', // Dashboard analytics is public
    'settings'   // Settings page is also mentioned as public
];

// Cache to prevent duplicate calls
let menuApiCache = {
    isInitialized: false,
    lastInitTime: null,
    result: null
};

// Cache duration (5 minutes)
const CACHE_DURATION = 5 * 60 * 1000;

/**
 * Check if a menu item is public (accessible to everyone)
 */
export const isPublicMenuItem = (menuKey) => {
    return PUBLIC_MENU_ITEMS.includes(menuKey);
};

/**
 * Extract menu structure as parent-children key and label mapping
 * Excludes public items from permission checks
 */
const extractMenuKeys = (menuItems, result = {}) => {
    menuItems.forEach((item) => {
        if (item.isTitle) return;

        if (item.children && item.children.length > 0) {
            // Filter out public items from children that need permission checks
            const childrenNeedingPermissions = item.children
                .filter(child => !child.isTitle && !isPublicMenuItem(child.key))
                .map(child => ({
                    key: child.key,
                    label: child.label
                }));

            // Only add parent if it has children that need permission checks
            if (childrenNeedingPermissions.length > 0) {
                result[item.key] = {
                    label: item.label,
                    children: childrenNeedingPermissions
                };
            }

            extractMenuKeys(item.children, result);
        }
    });

    return result;
};

/**
 * Get menu structure as a simple parent-children dictionary
 * Excludes public items from permission system
 */
const getMenuDictionary = () => {
    const menuStructure = extractMenuKeys(MENU_ITEMS);
    return menuStructure;
};

/**
 * Secure API call with better error handling and caching
 */
const makeSecureApiCall = async (url, data) => {
    try {
        // Add timestamp to prevent caching
        const timestamp = Date.now();
        const fullUrl = `${url}?t=${timestamp}`;

        const response = await fetch(fullUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        return { success: true, data: result };

    } catch (error) {
        // console.error('API call failed:', error);
        return { success: false, error: error.message };
    }
};

/**
 * Post menu dictionary to API endpoint with caching
 */
const postMenuDictionary = async () => {
    try {
        // Check cache first
        const now = Date.now();
        if (menuApiCache.isInitialized &&
            menuApiCache.lastInitTime &&
            (now - menuApiCache.lastInitTime) < CACHE_DURATION) {

            // console.log('🔄 Using cached menu API result');
            return menuApiCache.result;
        }

        const menuDictionary = getMenuDictionary();

        // Only log in development
        if (process.env.NODE_ENV === 'development') {
            // console.log('📤 Posting menu dictionary to API (excluding public items)');
        }

        const result = await makeSecureApiCall(
            `${TEMP_API_URL}/api/service_permission/feature/bulk-create/`,
            menuDictionary
        );

        if (result.success) {
            // Cache the successful result
            menuApiCache = {
                isInitialized: true,
                lastInitTime: now,
                result: {
                    success: true,
                    data: result.data,
                    message: 'Menu dictionary posted successfully'
                }
            };

            // console.log('✅ Menu dictionary posted successfully');
            return menuApiCache.result;
        } else {
            throw new Error(result.error || 'Failed to post menu dictionary');
        }

    } catch (error) {
        // console.error('❌ Error posting menu dictionary:', error);

        const errorResult = {
            success: false,
            error: error.message,
            message: 'Failed to post menu dictionary'
        };

        // Don't cache errors
        return errorResult;
    }
};

/**
 * Initialize menu API with improved error handling
 */
export const initializeMenuAPI = async () => {
    try {
        // Check if already initialized recently
        if (menuApiCache.isInitialized && menuApiCache.result?.success) {
            // console.log('🔄 Menu API already initialized');
            return menuApiCache.result;
        }

        // console.log('🚀 Initializing Menu API...');

        const result = await postMenuDictionary();

        if (result.success) {
            // console.log('✅ Menu API initialized successfully');
        } else {
            // console.warn('⚠️ Menu API initialization failed, but continuing...');
        }

        return result;

    } catch (error) {
        // console.error('❌ Menu API initialization failed:', error);

        return {
            success: false,
            error: error.message,
            message: 'Menu API initialization failed'
        };
    }
};

/**
 * Reset cache (useful for testing or forced refresh)
 */
export const resetMenuApiCache = () => {
    menuApiCache = {
        isInitialized: false,
        lastInitTime: null,
        result: null
    };
    // console.log('🔄 Menu API cache reset');
};

/**
 * Get cache status (for debugging)
 */
export const getMenuApiCacheStatus = () => {
    return {
        ...menuApiCache,
        cacheAge: menuApiCache.lastInitTime ? Date.now() - menuApiCache.lastInitTime : null,
        isExpired: menuApiCache.lastInitTime ?
            (Date.now() - menuApiCache.lastInitTime) > CACHE_DURATION : true
    };
};

// Updated functions to handle public items
export const getAllMenuKeys = () => {
    const keys = [];
    const extractKeys = (items) => {
        items.forEach(item => {
            if (!item.isTitle) {
                keys.push(item.key);
                if (item.children && item.children.length > 0) {
                    extractKeys(item.children);
                }
            }
        });
    };
    extractKeys(MENU_ITEMS);
    return keys;
};

export const getLeafMenuKeys = () => {
    const keys = [];
    const extractLeafKeys = (items) => {
        items.forEach(item => {
            if (!item.isTitle) {
                if (item.children && item.children.length > 0) {
                    extractLeafKeys(item.children);
                } else {
                    keys.push(item.key);
                }
            }
        });
    };
    extractLeafKeys(MENU_ITEMS);
    return keys;
};

/**
 * Get only leaf menu keys that need permission checks (excludes public items)
 */
export const getLeafMenuKeysForPermissions = () => {
    const keys = [];
    const extractLeafKeys = (items) => {
        items.forEach(item => {
            if (!item.isTitle) {
                if (item.children && item.children.length > 0) {
                    extractLeafKeys(item.children);
                } else {
                    // Only include if not a public item
                    if (!isPublicMenuItem(item.key)) {
                        keys.push(item.key);
                    }
                }
            }
        });
    };
    extractLeafKeys(MENU_ITEMS);
    return keys;
};

export const getParentMenuKeys = () => {
    const keys = [];
    const extractParentKeys = (items) => {
        items.forEach(item => {
            if (!item.isTitle && item.children && item.children.length > 0) {
                keys.push(item.key);
                extractParentKeys(item.children);
            }
        });
    };
    extractParentKeys(MENU_ITEMS);
    return keys;
};

/**
 * Enhanced filtering that always shows public items
 */
export const getFilteredMenuItems = (menuItems, permissionMap) => {
    const filteredItems = [];
    for (const item of menuItems) {
        // Skip hidden items
        if (item.hideInMenu === true) {
            continue;
        }

        if (item.isTitle) {
            filteredItems.push(item);
            continue;
        }

        if (item.children && item.children.length > 0) {
            const filteredChildren = getFilteredMenuItems(item.children, permissionMap);
            if (filteredChildren.length > 0) {
                filteredItems.push({
                    ...item,
                    children: filteredChildren
                });
            }
        } else {
            // Show item if it's public OR user has permission
            if (isPublicMenuItem(item.key) || permissionMap[item.key] === true) {
                filteredItems.push(item);
            }
        }
    }
    return filteredItems;
};

/**
 * Enhanced visibility check that considers public items
 */
export const isMenuItemVisible = (menuItem, permissionMap) => {
    if (menuItem.hideInMenu === true) return false;
    if (menuItem.isTitle) return true;

    // Public items are always visible
    if (isPublicMenuItem(menuItem.key)) return true;

    if (menuItem.children && menuItem.children.length > 0) {
        return menuItem.children.some(child => isMenuItemVisible(child, permissionMap));
    }

    return permissionMap[menuItem.key] || false;
};

/**
 * Get statistics excluding public items from permission calculations
 */
export const getMenuStatistics = (permissionMap) => {
    const allKeys = getLeafMenuKeys();
    const publicKeys = allKeys.filter(key => isPublicMenuItem(key));
    const protectedKeys = allKeys.filter(key => !isPublicMenuItem(key));
    const allowedProtectedKeys = protectedKeys.filter(key => permissionMap[key]);
    const deniedProtectedKeys = protectedKeys.filter(key => !permissionMap[key]);

    return {
        total: allKeys.length,
        public: publicKeys.length,
        protected: protectedKeys.length,
        allowed: allowedProtectedKeys.length,
        denied: deniedProtectedKeys.length,
        publicKeys,
        allowedKeys: [...publicKeys, ...allowedProtectedKeys], // Include public items in allowed
        deniedKeys: deniedProtectedKeys,
        permissionRate: protectedKeys.length > 0 ?
            Math.round((allowedProtectedKeys.length / protectedKeys.length) * 100) : 100
    };
};

export const getMenuFeatures = () => {
    const features = [];
    const extractFeatures = (items, parentKey = null) => {
        items.forEach(item => {
            if (!item.isTitle) {
                features.push({
                    key: item.key,
                    label: item.label,
                    parent: parentKey,
                    hasChildren: item.children && item.children.length > 0,
                    isLeaf: !item.children || item.children.length === 0,
                    isPublic: isPublicMenuItem(item.key),
                    url: item.url || null
                });
                if (item.children && item.children.length > 0) {
                    extractFeatures(item.children, item.key);
                }
            }
        });
    };
    extractFeatures(MENU_ITEMS);
    return features;
};

export const getMenuItemPath = (menuKey) => {
    const path = [];
    const findPath = (items, targetKey, currentPath = []) => {
        for (const item of items) {
            if (!item.isTitle) {
                const newPath = [...currentPath, { key: item.key, label: item.label }];
                if (item.key === targetKey) {
                    path.push(...newPath);
                    return true;
                }
                if (item.children && item.children.length > 0) {
                    if (findPath(item.children, targetKey, newPath)) {
                        return true;
                    }
                }
            }
        }
        return false;
    };
    findPath(MENU_ITEMS, menuKey);
    return path;
};

/**
 * Prepare bulk menu checks excluding public items
 */
export const prepareBulkMenuChecks = () => {
    const leafKeys = getLeafMenuKeysForPermissions(); // Use the filtered version
    return leafKeys.map(key => ({
        featureName: key,
        actionName: 'view'
    }));
};

export const debugMenuStructure = () => {
    const allKeys = getAllMenuKeys();
    const leafKeys = getLeafMenuKeys();
    const leafKeysForPermissions = getLeafMenuKeysForPermissions();
    const parentKeys = getParentMenuKeys();
    const publicKeys = allKeys.filter(key => isPublicMenuItem(key));

    // console.log('📊 Menu Structure Analysis:');
    // console.log('  All keys:', allKeys);
    // console.log('  Leaf keys (all features):', leafKeys);
    // console.log('  Leaf keys (need permissions):', leafKeysForPermissions);
    // console.log('  Public keys (no permissions needed):', publicKeys);
    // console.log('  Parent keys:', parentKeys);
    // console.log('  Total items:', allKeys.length);
    // console.log('  Features to check permissions:', leafKeysForPermissions.length);
    // console.log('  Public features:', publicKeys.length);
    // console.log('  Container items:', parentKeys.length);

    return {
        allKeys,
        leafKeys,
        leafKeysForPermissions,
        publicKeys,
        parentKeys,
        totalItems: allKeys.length,
        featuresToCheck: leafKeysForPermissions.length,
        publicFeatures: publicKeys.length,
        containerItems: parentKeys.length
    };
};