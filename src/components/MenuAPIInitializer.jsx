'use client';

import { useMenuAPI } from '@/hooks/useMenuAPI';
import { useEffect } from 'react';

/**
 * Component to initialize Menu API on app startup
 * This component handles the automatic posting of menu dictionary to the API
 */
const MenuAPIInitializer = () => {
    const {
        isLoading,
        isInitialized,
        error,
        lastInitialized,
        menuData,
        hasError,
        initialize,
        reset
    } = useMenuAPI({
        enableAutoInit: true,
        enableDevMode: process.env.NODE_ENV === 'development',
        onSuccess: (result) => {
            console.log('✅ Menu API initialized successfully:', result);

            // You can add additional success handling here
            // For example, analytics tracking, notifications, etc.
        },
        onError: (error) => {
            console.error('❌ Menu API initialization failed:', error);

            // You can add error handling here
            // For example, error reporting, fallback mechanisms, etc.
        }
    });

    // Optional: Retry logic for failed initializations
    useEffect(() => {
        if (hasError && !isLoading) {
            const retryTimeout = setTimeout(() => {
                console.log('🔄 Retrying menu API initialization...');
                initialize();
            }, 5000); // Retry after 5 seconds

            return () => clearTimeout(retryTimeout);
        }
    }, [hasError, isLoading, initialize]);

    // Optional: Log initialization status changes
    useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            if (isInitialized) {
                console.log('🎉 Menu API Status: Initialized', {
                    timestamp: lastInitialized,
                    parentMenuItems: menuData ? Object.keys(menuData) : [],
                    totalParents: menuData ? Object.keys(menuData).length : 0
                });
            } else if (hasError) {
                console.log('💥 Menu API Status: Failed', { error });
            } else if (isLoading) {
                console.log('⏳ Menu API Status: Loading...');
            }
        }
    }, [isInitialized, hasError, isLoading, lastInitialized, menuData, error]);

    // This component doesn't render anything visible
    // It's purely for side effects (API initialization)
    return null;
};

export default MenuAPIInitializer;