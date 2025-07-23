// components/providers/UnifiedUserProvider.jsx
'use client';

import React, { useContext, useEffect, useState } from 'react';
import { UnifiedUserContext } from '@/context/UnifiedUserContext';
import unifiedUserAPI from '@/utils/unifiedUserApi';

export const useUnifiedUserContext = () => {
    const context = useContext(UnifiedUserContext);
    if (!context) {
        throw new Error('useUnifiedUserContext must be used within UnifiedUserProvider');
    }
    return context;
};

export const UnifiedUserProvider = ({ children }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [initialized, setInitialized] = useState(false);

    const fetchUserData = async (forceRefresh = false) => {
        try {
            setLoading(true);
            setError(null);

            const unifiedData = await unifiedUserAPI.getUserWithCompanyDetails(forceRefresh);
            setData(unifiedData);

            // Update page branding
            unifiedUserAPI.updatePageBranding(unifiedData);

            return unifiedData;
        } catch (err) {
            // console.error('Error fetching unified user data:', err);
            setError(err.message || 'Failed to fetch user data');
            throw err;
        } finally {
            setLoading(false);
            setInitialized(true);
        }
    };

    const refreshData = () => {
        return fetchUserData(true);
    };

    const clearCache = () => {
        unifiedUserAPI.clearCache();
        setData(null);
        setError(null);
    };

    // Initialize on mount
    useEffect(() => {
        // Check for cached data first
        const cachedData = unifiedUserAPI.getCachedData();
        if (cachedData) {
            setData(cachedData);
            setLoading(false);
            setInitialized(true);
            unifiedUserAPI.updatePageBranding(cachedData);
        }

        // Always fetch fresh data
        fetchUserData(!cachedData);
    }, []);

    // Computed values for easy access
    const computed = data?.computed || {};

    const contextValue = {
        // Data
        data,
        user: data,
        company: data?.employee_company_details,
        computed,

        // Status
        loading,
        error,
        initialized,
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
        faviconUrl: computed.favicon_url
    };

    return (
        <UnifiedUserContext.Provider value={contextValue}>
            {children}
        </UnifiedUserContext.Provider>
    );
};

export default UnifiedUserProvider;