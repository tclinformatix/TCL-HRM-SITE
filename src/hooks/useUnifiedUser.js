// hooks/useUnifiedUser.js
import { useState, useEffect, useCallback, useContext } from 'react';
import { UnifiedUserContext } from '@/context/UnifiedUserContext';
import unifiedUserAPI from '@/utils/unifiedUserApi';

export const useUnifiedUser = (options = {}) => {
    const {
        autoFetch = true,
        updateBranding = true,
        onError = null
    } = options;

    // Try to use context first if available
    const contextValue = useContext(UnifiedUserContext);

    // Local state for when context is not available
    const [localData, setLocalData] = useState(null);
    const [localLoading, setLocalLoading] = useState(true);
    const [localError, setLocalError] = useState(null);

    const fetchUserData = useCallback(async (forceRefresh = false) => {
        try {
            if (contextValue) {
                // Use context's fetch method if available
                return await contextValue.fetchUserData(forceRefresh);
            }

            // Fallback to local state management
            setLocalLoading(true);
            setLocalError(null);

            const unifiedData = await unifiedUserAPI.getUserWithCompanyDetails(forceRefresh);
            setLocalData(unifiedData);

            // Update page branding if enabled
            if (updateBranding) {
                unifiedUserAPI.updatePageBranding(unifiedData);
            }

            return unifiedData;
        } catch (err) {
            // console.error('Error fetching unified user data:', err);
            const errorMessage = err.message || 'Failed to fetch user data';

            if (!contextValue) {
                setLocalError(errorMessage);
            }

            if (onError) {
                onError(err);
            }

            throw err;
        } finally {
            if (!contextValue) {
                setLocalLoading(false);
            }
        }
    }, [updateBranding, onError, contextValue]);

    const refreshData = useCallback(() => {
        if (contextValue) {
            return contextValue.refresh();
        }
        return fetchUserData(true);
    }, [fetchUserData, contextValue]);

    const clearCache = useCallback(() => {
        if (contextValue) {
            return contextValue.clearCache();
        }
        unifiedUserAPI.clearCache();
        setLocalData(null);
    }, [contextValue]);

    // Get cached data on mount (only if not using context)
    useEffect(() => {
        if (!contextValue) {
            const cachedData = unifiedUserAPI.getCachedData();
            if (cachedData) {
                setLocalData(cachedData);
                setLocalLoading(false);

                if (updateBranding) {
                    unifiedUserAPI.updatePageBranding(cachedData);
                }
            }
        }
    }, [updateBranding, contextValue]);

    // Auto-fetch if enabled (only if not using context)
    useEffect(() => {
        if (autoFetch && !contextValue && !localData) {
            fetchUserData();
        }
    }, [autoFetch, localData, fetchUserData, contextValue]);

    // Determine which values to return based on context availability
    const data = contextValue ? contextValue.data : localData;
    const loading = contextValue ? contextValue.loading : localLoading;
    const error = contextValue ? contextValue.error : localError;

    // Computed values for easy access
    const computed = data?.computed || {};

    return {
        // Data
        data,
        user: data,
        company: data?.employee_company_details,
        computed,

        // Status
        loading,
        error,
        isAuthenticated: !!data,
        hasCompany: computed.has_company || false,

        // Actions
        refresh: refreshData,
        clearCache,
        fetchUserData,

        // Quick access to common values
        displayName: computed.display_name || 'User',
        companyName: computed.company_name || 'HRM System',
        logoUrl: computed.logo_url,
        profileImageUrl: computed.profile_image_url,
        designationTitle: computed.designation_title,
        faviconUrl: computed.favicon_url,

        // Context info
        usingContext: !!contextValue
    };
};