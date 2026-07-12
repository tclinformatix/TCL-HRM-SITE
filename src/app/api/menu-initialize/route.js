// app/api/menu-initialize/route.js
import { MENU_ITEMS } from '@/assets/data/menu-items';
import { NextResponse } from 'next/server';
import BaseURL from '@/components/utils/BaseURL';

// Define public menu items that everyone can access (no permission check needed)
const PUBLIC_MENU_ITEMS = [
    'analytics', // Dashboard analytics is public
    'settings'   // Settings page is also public
];

// Cache on server-side
let serverCache = {
    isInitialized: false,
    lastInitTime: null,
    result: null
};

const API_BASE_URL = BaseURL;

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Check if a menu item is public (accessible to everyone)
 */
const isPublicMenuItem = (menuKey) => {
    return PUBLIC_MENU_ITEMS.includes(menuKey);
};

/**
 * Extract menu structure excluding public items from permission checks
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
                    label: child.label,
                    // Include children of children in the same object, don't make them top-level
                    ...(child.children && child.children.length > 0 ? {
                        children: child.children
                            .filter(grandchild => !grandchild.isTitle && !isPublicMenuItem(grandchild.key))
                            .map(grandchild => ({
                                key: grandchild.key,
                                label: grandchild.label
                            }))
                    } : {})
                }));

            // Only add parent if it has children that need permission checks
            if (childrenNeedingPermissions.length > 0) {
                result[item.key] = {
                    label: item.label,
                    children: childrenNeedingPermissions
                };
            }
        }
    });

    return result;
};

const postMenuToExternalAPI = async (menuDictionary) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/service_permission/feature/bulk-create/`, {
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
        return {
 success: true,
data: result 
};

    } catch (error) {
        // console.error('External API call failed:', error);
        return {
 success: false,
error: error.message 
};
    }
};

export async function POST(request) {
    try {
        // Check cache first
        const now = Date.now();
        if (serverCache.isInitialized &&
            serverCache.lastInitTime &&
            (now - serverCache.lastInitTime) < CACHE_DURATION) {

            // console.log('🔄 Using cached server menu API result');
            return NextResponse.json(serverCache.result);
        }

        // Extract menu structure (excluding public items)
        const menuDictionary = extractMenuKeys(MENU_ITEMS);

        // Only proceed with API call if there are items that need permission checks
        if (Object.keys(menuDictionary).length === 0) {
            // All items are public, no need to call external API
            const result = {
                success: true,
                data: { message: 'All menu items are public, no permission checks needed' },
                message: 'Menu dictionary processed successfully (all public items)'
            };

            serverCache = {
                isInitialized: true,
                lastInitTime: now,
                result: result
            };

            // console.log('✅ All menu items are public, no API call needed');
            return NextResponse.json(result);
        }

        // Call external API for items that need permission checks
        const result = await postMenuToExternalAPI(menuDictionary);

        if (result.success) {
            // Cache the successful result
            serverCache = {
                isInitialized: true,
                lastInitTime: now,
                result: {
                    success: true,
                    data: result.data,
                    message: 'Menu dictionary posted successfully (excluding public items)',
                    publicItems: PUBLIC_MENU_ITEMS,
                    permissionItemsCount: Object.keys(menuDictionary).length
                }
            };

            // console.log('✅ Menu dictionary posted successfully from server (excluding public items)');
            return NextResponse.json(serverCache.result);
        } else {
            throw new Error(result.error || 'Failed to post menu dictionary');
        }

    } catch (error) {
        // console.error('❌ Server-side menu API error:', error);

        return NextResponse.json({
            success: false,
            error: error.message,
            message: 'Failed to initialize menu API'
        }, { status: 500 });
    }
}

export async function GET(request) {
    // Return cache status for debugging
    return NextResponse.json({
        cacheStatus: {
            ...serverCache,
            cacheAge: serverCache.lastInitTime ? Date.now() - serverCache.lastInitTime : null,
            isExpired: serverCache.lastInitTime ?
                (Date.now() - serverCache.lastInitTime) > CACHE_DURATION : true,
            publicItems: PUBLIC_MENU_ITEMS,
            publicItemsCount: PUBLIC_MENU_ITEMS.length
        }
    });
}