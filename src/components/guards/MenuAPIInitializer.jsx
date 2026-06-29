'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { initializeMenuAPI } from '@/utils/secureMenuApiService';

// Global flag to prevent multiple simultaneous calls
let isInitializing = false;
let initializationPromise = null;

const MenuAPIInitializer = ({ children, onError = null }) => {
    const [initialized, setInitialized] = useState(false);
    const [error, setError] = useState(null);
    const hasInitialized = useRef(false);

    const initialize = useCallback(async () => {
        // Prevent multiple simultaneous calls
        if (isInitializing) {
            return initializationPromise;
        }

        // Check if already initialized successfully
        if (hasInitialized.current) {
            return true;
        }

        // Check if menu API initialization is enabled
        if (process.env.NEXT_PUBLIC_ENABLE_MENU_API_INIT === 'false') {
            setInitialized(true);
            hasInitialized.current = true;
            return true;
        }

        isInitializing = true;

        try {
            // Create promise for this initialization
            initializationPromise = initializeMenuAPI();
            const result = await initializationPromise;

            if (result && result.success) {
                setInitialized(true);
                setError(null);
                hasInitialized.current = true;
                return true;
            } else {
                throw new Error(result?.message || 'Secure Menu API initialization failed');
            }
        } catch (error) {
            setError(error.message);
            hasInitialized.current = false;

            // Call error callback if provided
            if (onError) {
                onError(error);
            }

            return false;
        } finally {
            isInitializing = false;
            initializationPromise = null;
        }
    }, [onError]); // Added onError as dependency

    useEffect(() => {
        // Only initialize once
        if (!hasInitialized.current && !isInitializing) {
            initialize();
        }
    }, [initialize]); // Added initialize as dependency

    // Don't block the app - always render children
    if (error) {
        // console.warn('⚠️ Secure Menu API initialization failed, proceeding anyway...', error);
    }

    return children;
};

export default MenuAPIInitializer;