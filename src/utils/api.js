// utils/api.js
import BaseURL from '@/components/BaseURL';
import { secureTokenManager, authManager, authenticatedFetch } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

export const apiEndpoints = {
    auth: {
        signup: `${API_BASE_URL}/api/auth/signup/`,
        login: `${API_BASE_URL}/api/auth/login/`,
        logout: `${API_BASE_URL}/api/auth/logout/`,
        verifyEmail: `${API_BASE_URL}/api/auth/verify-email/`,
        resendVerification: `${API_BASE_URL}/api/auth/resend-verification/`,
        passwordResetRequest: `${API_BASE_URL}/api/auth/password-reset/request/`,
        passwordResetConfirm: `${API_BASE_URL}/api/auth/password-reset/confirm/`,
        tokenRefresh: `${API_BASE_URL}/api/auth/token/refresh/`,
    }
};

/**
 * Improved API call utility with automatic token refresh
 */
export const apiCall = async (url, options = {}) => {
    // For auth endpoints, make direct calls without token
    if (url.includes('/auth/login') ||
        url.includes('/auth/signup') ||
        url.includes('/auth/verify-email') ||
        url.includes('/auth/password-reset/')) {

        try {
            const response = await fetch(url, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers,
                }
            });
            return response;
        } catch (error) {
            console.error('API call error:', error);
            throw error;
        }
    }

    // For protected endpoints, use authenticatedFetch which handles token refresh
    try {
        return await authenticatedFetch(url, options);
    } catch (error) {
        console.error('Authenticated API call error:', error);
        throw error;
    }
};

// Authentication utilities
export const authUtils = {
    /**
     * Check if user is authenticated with valid token
     */
    isAuthenticated: () => {
        return authManager.isAuthenticated();
    },

    /**
     * Get user data from token
     */
    getUserFromToken: () => {
        const token = authManager.getAccessToken();
        if (!token) return null;

        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload;
        } catch {
            return null;
        }
    },

    /**
     * Get user data from localStorage
     */
    getUserData: () => {
        return authManager.getUserData();
    },

    /**
     * Check current session status
     */
    getSessionStatus: () => {
        return authManager.checkSessionStatus();
    },

    /**
     * Ensure valid session (refresh if needed)
     */
    ensureValidSession: async () => {
        return await authManager.ensureValidSession();
    },

    /**
     * Logout user and clear all data
     */
    logout: async () => {
        const accessToken = authManager.getAccessToken();
        const refreshToken = authManager.getRefreshToken();

        // Call logout API if refresh token exists
        if (refreshToken) {
            try {
                await Promise.race([
                    fetch(apiEndpoints.auth.logout, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${accessToken}`
                        },
                        body: JSON.stringify({
                            refresh: refreshToken
                        }),
                    }),
                    // Timeout after 3 seconds
                    new Promise((_, reject) =>
                        setTimeout(() => reject(new Error('Logout API timeout')), 3000)
                    )
                ]);
            } catch (error) {
                console.warn('Logout API call failed (proceeding with local logout):', error);
            }
        }

        // ✅ CRITICAL: Clear all data BEFORE redirect
        secureTokenManager.clearAll();

        // ✅ Small delay to ensure localStorage operations complete
        await new Promise(resolve => setTimeout(resolve, 100));

        // ✅ Force redirect
        if (typeof window !== 'undefined') {
            window.location.href = '/auth/sign-in';
        }
    },

    /**
     * Clear all authentication data
     */
    clearAuthData: () => {
        secureTokenManager.clearAll();
    },

    /**
     * Check if user is super user
     */
    isSuperUser: () => {
        return authManager.isSuperUser();
    },

    /**
     * Get specific user field from localStorage
     */
    getUserField: (field) => {
        return authManager.getUserField(field);
    }
};