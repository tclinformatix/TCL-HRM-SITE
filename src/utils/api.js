// utils/api.js
import BaseURL from '@/components/BaseURL'; // Adjust the import path as necessary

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

// Utility function for API calls with automatic token handling
export const apiCall = async (url, options = {}) => {
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers,
        },
        ...options,
    };

    // Add authorization header if token exists (except for auth endpoints)
    const token = localStorage.getItem('access_token');
    if (token && !url.includes('/auth/')) {
        defaultOptions.headers.Authorization = `Bearer ${token}`;
    }

    try {
        const response = await fetch(url, defaultOptions);

        // Handle token refresh if 401 and refresh token exists
        if (response.status === 401 && localStorage.getItem('refresh_token')) {
            const refreshResponse = await fetch(apiEndpoints.auth.tokenRefresh, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    refresh: localStorage.getItem('refresh_token')
                }),
            });

            if (refreshResponse.ok) {
                const { access } = await refreshResponse.json();
                localStorage.setItem('access_token', access);

                // Retry original request with new token
                defaultOptions.headers.Authorization = `Bearer ${access}`;
                return fetch(url, defaultOptions);
            } else {
                // Refresh failed, clear tokens and redirect to login
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                window.location.href = '/auth/sign-in';
                return null;
            }
        }

        return response;
    } catch (error) {
        // console.error('API call error:', error);
        throw error;
    }
};

// Authentication utilities
export const authUtils = {
    isAuthenticated: () => {
        const token = localStorage.getItem('access_token');
        if (!token) return false;

        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.exp > Date.now() / 1000;
        } catch {
            return false;
        }
    },

    getUserFromToken: () => {
        const token = localStorage.getItem('access_token');
        if (!token) return null;

        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload;
        } catch {
            return null;
        }
    },

    logout: async () => {
        const refreshToken = localStorage.getItem('refresh_token');

        // Call logout API if refresh token exists
        if (refreshToken) {
            try {
                await fetch(apiEndpoints.auth.logout, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                    },
                    body: JSON.stringify({
                        refresh: refreshToken
                    }),
                });
            } catch (error) {
                // console.error('Logout API call failed:', error);
            }
        }

        // Clear local storage
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('pending_user_id');
        localStorage.removeItem('reset_user_id');
        localStorage.removeItem('super_user');
        localStorage.removeItem('employee_id');
        localStorage.removeItem('company_id');
        localStorage.removeItem('user_id');
        localStorage.removeItem('username');

        // Redirect to login
        window.location.href = '/auth/sign-in';
    },

    clearAuthData: () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('pending_user_id');
        localStorage.removeItem('reset_user_id');
        localStorage.removeItem('super_user');
        localStorage.removeItem('employee_id');
        localStorage.removeItem('company_id');
        localStorage.removeItem('user_id');
        localStorage.removeItem('username');
    }
};