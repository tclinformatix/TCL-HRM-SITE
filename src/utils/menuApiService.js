import { MENU_ITEMS } from '@/assets/data/menu-items';
import BaseURL from '@/components/BaseURL';

// Temporary API URL - replace with your actual endpoint
const TEMP_API_URL = BaseURL; // Replace with your actual API

/**
 * Extract menu structure as parent-children key and label mapping
 * @param {Array} menuItems - Array of menu items
 * @param {Object} result - Accumulator object for the structure
 * @returns {Object} Dictionary with parent info and children arrays containing key and label
 */
const extractMenuKeys = (menuItems, result = {}) => {
    menuItems.forEach((item) => {
        // Skip title items
        if (item.isTitle) return;

        // If item has children, add it to result with children keys and labels
        if (item.children && item.children.length > 0) {
            result[item.key] = {
                label: item.label,
                children: item.children
                    .filter(child => !child.isTitle) // Filter out title items
                    .map(child => ({
                        key: child.key,
                        label: child.label
                    }))
            };

            // Recursively process children that might have their own children
            extractMenuKeys(item.children, result);
        }
    });

    return result;
};

/**
 * Get menu structure as a simple parent-children dictionary
 * @returns {Object} Simple dictionary containing parent keys with children arrays
 */
export const getMenuDictionary = () => {
    const menuStructure = extractMenuKeys(MENU_ITEMS);

    return menuStructure;
};

/**
 * Post menu dictionary to API endpoint
 * @returns {Promise} API response promise
 */
export const postMenuDictionary = async () => {
    try {
        const menuDictionary = getMenuDictionary();

        console.log('Posting menu dictionary to API:', menuDictionary);

        const response = await fetch(`${TEMP_API_URL}/api/service_permission/feature/bulk-create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify(menuDictionary)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        console.log('Menu dictionary posted successfully:', result);

        return {
            success: true,
            data: result,
            message: 'Menu dictionary posted successfully'
        };

    } catch (error) {
        console.error('Error posting menu dictionary:', error);

        return {
            success: false,
            error: error.message,
            message: 'Failed to post menu dictionary'
        };
    }
};

/**
 * Initialize menu API
 */
export const initializeMenuAPI = async () => {
    try {
        console.log('🚀 Menu API initialized successfully');
        // Post menu dictionary to API
        const result = await postMenuDictionary();
        return result;
    } catch (error) {
        console.error('❌ Menu API initialization failed:', error);
        return false;
    }
};

/**
 * Get all menu keys from menu items (includes all levels)
 */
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

/**
 * Get only leaf menu keys (actual features that need permission checking)
 * These are the items without children - the actual functional pages
 */
export const getLeafMenuKeys = () => {
    const keys = [];

    const extractLeafKeys = (items) => {
        items.forEach(item => {
            if (!item.isTitle) {
                if (item.children && item.children.length > 0) {
                    // Has children, so check children for leaf nodes
                    extractLeafKeys(item.children);
                } else {
                    // No children, this is a leaf node (actual feature)
                    keys.push(item.key);
                }
            }
        });
    };

    extractLeafKeys(MENU_ITEMS);
    return keys;
};

/**
 * Get parent menu keys (items that have children)
 */
export const getParentMenuKeys = () => {
    const keys = [];

    const extractParentKeys = (items) => {
        items.forEach(item => {
            if (!item.isTitle && item.children && item.children.length > 0) {
                keys.push(item.key);
                // Also check nested parents
                extractParentKeys(item.children);
            }
        });
    };

    extractParentKeys(MENU_ITEMS);
    return keys;
};

/**
 * Filter menu items based on permissions (hierarchical)
 * Only shows parent items if they have accessible children
 */
export const getFilteredMenuItems = (menuItems, permissionMap) => {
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
            const filteredChildren = getFilteredMenuItems(item.children, permissionMap);

            // Only include parent if it has accessible children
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
};

/**
 * Check if a menu item should be visible based on permissions
 */
export const isMenuItemVisible = (menuItem, permissionMap) => {
    if (menuItem.isTitle) return true;

    if (menuItem.children && menuItem.children.length > 0) {
        // Parent item - check if any children are visible
        return menuItem.children.some(child => isMenuItemVisible(child, permissionMap));
    }

    // Leaf item - check direct permission
    return permissionMap[menuItem.key] || false;
};

/**
 * Get menu statistics for debugging
 */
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

/**
 * Extract features that need to be checked for permissions
 */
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

/**
 * Get the path to a menu item (breadcrumb)
 */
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
 * Prepare bulk permission checks for leaf menu items only
 */
export const prepareBulkMenuChecks = () => {
    const leafKeys = getLeafMenuKeys();
    return leafKeys.map(key => ({
        featureName: key,
        actionName: 'view'
    }));
};

/**
 * Debug function to log menu structure
 */
export const debugMenuStructure = () => {
    const allKeys = getAllMenuKeys();
    const leafKeys = getLeafMenuKeys();
    const parentKeys = getParentMenuKeys();

    console.log('📊 Menu Structure Analysis:');
    console.log('  All keys:', allKeys);
    console.log('  Leaf keys (features):', leafKeys);
    console.log('  Parent keys:', parentKeys);
    console.log('  Total items:', allKeys.length);
    console.log('  Features to check:', leafKeys.length);
    console.log('  Container items:', parentKeys.length);

    return {
        allKeys,
        leafKeys,
        parentKeys,
        totalItems: allKeys.length,
        featuresToCheck: leafKeys.length,
        containerItems: parentKeys.length
    };
};