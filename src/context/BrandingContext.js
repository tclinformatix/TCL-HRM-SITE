'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { fetchWithTimeout } from '@/utils/fetchWithTimeout';

const BrandingContext = createContext();

export const BrandingProvider = ({ children }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchBranding = useCallback(async () => {
        const token = secureTokenManager.getToken('access_token');
        if (!token) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const response = await fetchWithTimeout(`${BaseURL}/api/system_manager/common-properties/common-properties/`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error('Failed to fetch branding details');
            }

            const result = await response.json();
            setData(result);
            setError(null);
        } catch (err) {
            console.error('[BrandingProvider] Error:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBranding();
    }, [fetchBranding]);

    useEffect(() => {
        const handleProfileUpdated = () => {
            fetchBranding();
        };
        if (typeof window !== 'undefined') {
            window.addEventListener('profile-updated', handleProfileUpdated);
            return () => {
                window.removeEventListener('profile-updated', handleProfileUpdated);
            };
        }
    }, [fetchBranding]);

    const value = {
        user: data?.user || {},
        company: data?.company || {},
        loading,
        error,
        // `user` is an empty object both before the fetch and after it fails, so consumers
        // cannot tell "still loading" from "we never got a profile" without this.
        loaded: !loading && !!data,
        failed: !loading && !data && !!error,
        refresh: fetchBranding,
        isAuthenticated: !!data?.user?.id
    };

    return (
        <BrandingContext.Provider value={value}>
            {children}
        </BrandingContext.Provider>
    );
};

export const useBranding = () => {
    const context = useContext(BrandingContext);
    if (!context) {
        return {
            user: {},
            company: {},
            loading: false,
            error: null,
            refresh: () => {},
            isAuthenticated: false
        };
    }
    return context;
};
