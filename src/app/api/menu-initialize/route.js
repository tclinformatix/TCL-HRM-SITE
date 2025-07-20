// app/api/menu-initialize/route.js
import { MENU_ITEMS } from '@/assets/data/menu-items';
import { NextResponse } from 'next/server';
import BaseURL from '@/components/BaseURL';


// Cache on server-side
let serverCache = {
    isInitialized: false,
    lastInitTime: null,
    result: null
};

const API_BASE_URL = BaseURL;

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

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
                        label: child.label,
                        // Include children of children in the same object, don't make them top-level
                        ...(child.children && child.children.length > 0 ? {
                            children: child.children
                                .filter(grandchild => !grandchild.isTitle)
                                .map(grandchild => ({
                                    key: grandchild.key,
                                    label: grandchild.label
                                }))
                        } : {})
                    }))
            };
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
        return { success: true, data: result };

    } catch (error) {
        // console.error('External API call failed:', error);
        return { success: false, error: error.message };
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

        // Extract menu structure
        const menuDictionary = extractMenuKeys(MENU_ITEMS);

        // Call external API
        const result = await postMenuToExternalAPI(menuDictionary);

        if (result.success) {
            // Cache the successful result
            serverCache = {
                isInitialized: true,
                lastInitTime: now,
                result: {
                    success: true,
                    data: result.data,
                    message: 'Menu dictionary posted successfully'
                }
            };

            // console.log('✅ Menu dictionary posted successfully from server');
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
                (Date.now() - serverCache.lastInitTime) > CACHE_DURATION : true
        }
    });
}