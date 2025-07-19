import { MENU_ITEMS } from '@/assets/data/menu-items';
import BaseURL from '@/components/BaseURL';

const TEMP_API_URL = BaseURL;

// Cache to prevent duplicate calls
let menuApiCache = {
    isInitialized: false,
    lastInitTime: null,
    result: null
};

// Cache duration (5 minutes)
const CACHE_DURATION = 5 * 60 * 1000;

/**
 * Extract menu structure as parent-children key and label mapping
 */
const extractMenuKeys = (menuItems, result = {}) => {
    menuItems.forEach((item) => {
        if (item.isTitle) return;

        if (item.children && item.children.length > 0) {
            result[item.key] = {
                label: item.label,
                children: item.children
                    .filter(child => !child.isTitle)
                    .map(child => ({
                        key: child.key,
                        label: child.label
                    }))
            };
            extractMenuKeys(item.children, result);
        }
    });

    return result;
};

/**
 * Get menu structure as a simple parent-children dictionary
 */
export const getMenuDictionary = () => {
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
export const postMenuDictionary = async () => {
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
            // console.log('📤 Posting menu dictionary to API');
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

// All other existing functions remain the same...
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

export const getFilteredMenuItems = (menuItems, permissionMap) => {
    const filteredItems = [];
    for (const item of menuItems) {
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
            if (permissionMap[item.key] === true) {
                filteredItems.push(item);
            }
        }
    }
    return filteredItems;
};

export const isMenuItemVisible = (menuItem, permissionMap) => {
    if (menuItem.isTitle) return true;
    if (menuItem.children && menuItem.children.length > 0) {
        return menuItem.children.some(child => isMenuItemVisible(child, permissionMap));
    }
    return permissionMap[menuItem.key] || false;
};

export const getMenuStatistics = (permissionMap) => {
    const allKeys = getLeafMenuKeys();
    const allowedKeys = allKeys.filter(key => permissionMap[key]);
    const deniedKeys = allKeys.filter(key => !permissionMap[key]);
    return {
        total: allKeys.length,
        allowed: allowedKeys.length,
        denied: deniedKeys.length,
        allowedKeys,
        deniedKeys,
        permissionRate: Math.round((allowedKeys.length / allKeys.length) * 100)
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

export const prepareBulkMenuChecks = () => {
    const leafKeys = getLeafMenuKeys();
    return leafKeys.map(key => ({
        featureName: key,
        actionName: 'view'
    }));
};

export const debugMenuStructure = () => {
    const allKeys = getAllMenuKeys();
    const leafKeys = getLeafMenuKeys();
    const parentKeys = getParentMenuKeys();
    // console.log('📊 Menu Structure Analysis:');
    // console.log('  All keys:', allKeys);
    // console.log('  Leaf keys (features):', leafKeys);
    // console.log('  Parent keys:', parentKeys);
    // console.log('  Total items:', allKeys.length);
    // console.log('  Features to check:', leafKeys.length);
    // console.log('  Container items:', parentKeys.length);
    return {
        allKeys,
        leafKeys,
        parentKeys,
        totalItems: allKeys.length,
        featuresToCheck: leafKeys.length,
        containerItems: parentKeys.length
    };
};