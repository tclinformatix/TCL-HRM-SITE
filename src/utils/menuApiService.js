import { MENU_ITEMS } from '@/assets/data/menu-items';

const TEMP_API_URL = 'http://127.0.0.1:8000/api/service_permission/feature/bulk-create/';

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

        const response = await fetch(TEMP_API_URL, {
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
 * Initialize menu API service - call this on app startup
 */
export const initializeMenuAPI = async () => {
    try {
        console.log('Initializing Menu API Service...');

        // Check if we should skip API call (e.g., in development or if already called)
        const hasInitialized = sessionStorage.getItem('menuApiInitialized');

        if (hasInitialized) {
            console.log('Menu API already initialized in this session');
            return { success: true, message: 'Already initialized' };
        }

        // Post menu dictionary to API
        const result = await postMenuDictionary();

        if (result.success) {
            // Mark as initialized for this session
            sessionStorage.setItem('menuApiInitialized', 'true');
            sessionStorage.setItem('menuApiTimestamp', new Date().toISOString());
        }

        return result;

    } catch (error) {
        console.error('Failed to initialize Menu API:', error);
        return {
            success: false,
            error: error.message,
            message: 'Failed to initialize Menu API'
        };
    }
};