// utils/secureMenuApiService.js
import { MENU_ITEMS } from '@/assets/data/menu-items';

// Define public menu items that everyone can access (no permission check needed)
const PUBLIC_MENU_ITEMS = [
    'analytics', // Dashboard analytics is public
    'settings'   // Settings page is also public
];

// Client-side cache
let clientCache = {
    isInitialized: false,
    lastInitTime: null,
    result: null
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Check if a menu item is public (accessible to everyone)
 */
export const isPublicMenuItem = (menuKey) => {
    return PUBLIC_MENU_ITEMS.includes(menuKey);
};

/**
 * Initialize menu API through server-side endpoint (secure)
 */
export const initializeMenuAPI = async () => {
    try {
        // Check cache first
        const now = Date.now();
        if (clientCache.isInitialized &&
            clientCache.lastInitTime &&
            (now - clientCache.lastInitTime) < CACHE_DURATION) {

            // console.log('🔄 Using cached client menu API result');
            return clientCache.result;
        }

        // console.log('🚀 Initializing Menu API through server...');

        const response = await fetch('/api/menu-initialize', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            // No body needed - server handles everything
        });

        if (!response.ok) {
            throw new Error(`Server error! status: ${response.status}`);
        }

        const result = await response.json();

        if (result.success) {
            // Cache the successful result
            clientCache = {
                isInitialized: true,
                lastInitTime: now,
                result: result
            };

            // console.log('✅ Menu API initialized successfully through server');
            return result;
        } else {
            throw new Error(result.error || 'Server-side initialization failed');
        }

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
 * Get menu API cache status (for debugging)
 */
export const getMenuApiCacheStatus = async () => {
    try {
        const response = await fetch('/api/menu-initialize', {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            },
        });

        if (response.ok) {
            const serverStatus = await response.json();
            return {
                client: {
                    ...clientCache,
                    cacheAge: clientCache.lastInitTime ? Date.now() - clientCache.lastInitTime : null,
                    isExpired: clientCache.lastInitTime ?
                        (Date.now() - clientCache.lastInitTime) > CACHE_DURATION : true
                },
                server: serverStatus.cacheStatus
            };
        } else {
            throw new Error('Failed to get server cache status');
        }
    } catch (error) {
        // console.error('Error getting cache status:', error);
        return {
            client: {
                ...clientCache,
                cacheAge: clientCache.lastInitTime ? Date.now() - clientCache.lastInitTime : null,
                isExpired: clientCache.lastInitTime ?
                    (Date.now() - clientCache.lastInitTime) > CACHE_DURATION : true
            },
            server: { error: error.message }
        };
    }
};

/**
 * Reset client cache (useful for testing or forced refresh)
 */
export const resetMenuApiCache = () => {
    clientCache = {
        isInitialized: false,
        lastInitTime: null,
        result: null
    };
    // console.log('🔄 Client menu API cache reset');
};

/**
 * Force refresh menu API (bypasses cache)
 */
export const forceRefreshMenuAPI = async () => {
    resetMenuApiCache();
    return await initializeMenuAPI();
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