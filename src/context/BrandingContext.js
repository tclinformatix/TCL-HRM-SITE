'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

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
            const response = await fetch(`${BaseURL}/api/system_manager/common-properties/common-properties/`, {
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

    const value = {
        user: data?.user || {},
        company: data?.company || {},
        loading,
        error,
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
