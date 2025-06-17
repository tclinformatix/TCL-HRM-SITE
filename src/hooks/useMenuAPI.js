'use client';

import { useEffect, useState } from 'react';
import { initializeMenuAPI, getMenuDictionary } from '@/utils/menuApiService';

/**
 * Custom hook to handle menu API initialization
 * @param {Object} options - Configuration options
 * @returns {Object} Hook state and methods
 */
export const useMenuAPI = (options = {}) => {
    const {
        enableAutoInit = true,
        enableDevMode = process.env.NODE_ENV === 'development',
        onSuccess = null,
        onError = null
    } = options;

    const [state, setState] = useState({
        isLoading: false,
        isInitialized: false,
        error: null,
        lastInitialized: null,
        menuData: null
    });

    /**
     * Initialize the menu API
     */
    const initialize = async () => {
        setState(prev => ({
            ...prev,
            isLoading: true,
            error: null
        }));

        try {
            const result = await initializeMenuAPI();

            setState(prev => ({
                ...prev,
                isLoading: false,
                isInitialized: result.success,
                error: result.success ? null : result.error,
                lastInitialized: result.success ? new Date().toISOString() : prev.lastInitialized,
                menuData: result.success ? getMenuDictionary() : prev.menuData
            }));

            if (result.success && onSuccess) {
                onSuccess(result);
            } else if (!result.success && onError) {
                onError(result.error);
            }

            return result;

        } catch (error) {
            setState(prev => ({
                ...prev,
                isLoading: false,
                error: error.message
            }));

            if (onError) {
                onError(error.message);
            }

            return { success: false, error: error.message };
        }
    };

    /**
     * Get current menu dictionary without API call
     */
    const getMenuData = () => {
        return getMenuDictionary();
    };

    /**
     * Reset the initialization state
     */
    const reset = () => {
        sessionStorage.removeItem('menuApiInitialized');
        sessionStorage.removeItem('menuApiTimestamp');

        setState({
            isLoading: false,
            isInitialized: false,
            error: null,
            lastInitialized: null,
            menuData: null
        });
    };

    // Auto-initialize on mount if enabled
    useEffect(() => {
        if (enableAutoInit) {
            initialize();
        }
    }, [enableAutoInit]);

    // Log menu data in development mode
    useEffect(() => {
        if (enableDevMode && state.menuData) {
            console.group('🍔 Menu API Data');
            console.log('Menu Dictionary:', state.menuData);
            console.log('Parent Menu Items:', Object.keys(state.menuData));
            console.log('Total Parent Items:', Object.keys(state.menuData).length);
            console.groupEnd();
        }
    }, [state.menuData, enableDevMode]);

    return {
        // State
        ...state,

        // Methods
        initialize,
        getMenuData,
        reset,

        // Computed values
        hasError: !!state.error,
        canRetry: !state.isLoading && !state.isInitialized,
    };
};