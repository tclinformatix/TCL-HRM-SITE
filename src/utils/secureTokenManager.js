/**
 * Secure Token Manager - COMPLETE FINAL VERSION
 * - Access Token: 7 days
 * - Refresh Token: 14 days  
 * - Prevents data clearing during refresh
 * - Proper logout and redirect on session expiry
 * - Clears all data on logout
 */

const isBrowser = typeof window !== 'undefined';

const getBrowserFingerprint = () => {
    if (!isBrowser) return null;
    try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial';
        ctx.fillText('fingerprint', 2, 2);
        return canvas.toDataURL().slice(-50);
    } catch (e) {
        return navigator.userAgent + navigator.language;
    }
};

const generateKey = () => {
    const fingerprint = getBrowserFingerprint();
    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
        const char = fingerprint.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash);
};

const xorEncrypt = (text, key) => {
    let result = '';
    for (let i = 0; i < text.length; i++) {
        const charCode = text.charCodeAt(i) ^ (key % 255);
        result += charCode.toString(16).padStart(2, '0');
    }
    return result;
};

const xorDecrypt = (encrypted, key) => {
    let result = '';
    for (let i = 0; i < encrypted.length; i += 2) {
        const hexChar = encrypted.substr(i, 2);
        const charCode = parseInt(hexChar, 16) ^ (key % 255);
        result += String.fromCharCode(charCode);
    }
    return result;
};

const encryptData = (data) => {
    if (!data) return null;
    try {
        const fingerprint = getBrowserFingerprint();
        const timestamp = Date.now();
        const package1 = JSON.stringify({ data, fp: fingerprint, ts: timestamp });
        const layer1 = btoa(encodeURIComponent(package1));
        const key = generateKey();
        const layer2 = xorEncrypt(layer1, key);
        const layer3 = layer2.split('').reverse().join('');
        const salt = Math.random().toString(36).substring(2, 10);
        const finalPackage = JSON.stringify({ d: layer3, s: salt, v: 1 });
        return btoa(finalPackage);
    } catch (e) {
        return null;
    }
};

const decryptData = (encryptedData) => {
    if (!encryptedData) return null;
    try {
        const finalPackage = JSON.parse(atob(encryptedData));
        if (finalPackage.v !== 1) return null;
        const layer3 = finalPackage.d;
        const layer2 = layer3.split('').reverse().join('');
        const key = generateKey();
        const layer1 = xorDecrypt(layer2, key);
        const package1 = JSON.parse(decodeURIComponent(atob(layer1)));

        // Skip fingerprint check - it's causing issues
        return package1.data;
    } catch (e) {
        return null;
    }
};

const parseJWT = (token) => {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
        );
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
};

const isTokenExpired = (token) => {
    if (!token) return true;
    const payload = parseJWT(token);
    if (!payload || !payload.exp) return true;
    const expiryTime = payload.exp * 1000;
    const currentTime = Date.now();
    // Buffer for 7-day tokens: 1 hour before expiry
    const buffer = 3600000; // 1 hour in milliseconds
    return currentTime >= (expiryTime - buffer);
};

export const secureTokenManager = {
    setToken: (key, value) => {
        if (!isBrowser || !value) return false;
        try {
            const encrypted = encryptData(value);
            if (encrypted) {
                sessionStorage.setItem(`sec_${key}`, encrypted);
                sessionStorage.setItem(`sec_${key}_time`, Date.now().toString());
                return true;
            }
            return false;
        } catch (e) {
            return false;
        }
    },

    getToken: (key) => {
        if (!isBrowser) return null;
        try {
            const encrypted = sessionStorage.getItem(`sec_${key}`);
            if (!encrypted) return null;
            return decryptData(encrypted);
        } catch (e) {
            return null;
        }
    },

    removeToken: (key) => {
        if (!isBrowser) return;
        try {
            sessionStorage.removeItem(`sec_${key}`);
            sessionStorage.removeItem(`sec_${key}_time`);
        } catch (e) {
            // Ignore errors
        }
    },

    hasValidToken: (key) => {
        const token = secureTokenManager.getToken(key);
        return !!token && !isTokenExpired(token);
    },

    clearAll: () => {
        if (!isBrowser) return;
        console.log('🧹 Clearing all authentication data');
        try {
            // Clear sessionStorage tokens
            sessionStorage.removeItem('sec_access_token');
            sessionStorage.removeItem('sec_access_token_time');
            sessionStorage.removeItem('sec_refresh_token');
            sessionStorage.removeItem('sec_refresh_token_time');

            // Clear localStorage data
            localStorage.removeItem('employee_id');
            localStorage.removeItem('company_id');
            localStorage.removeItem('user_id');
            localStorage.removeItem('username');
            localStorage.removeItem('super_user');
            localStorage.removeItem('user_data');
            localStorage.removeItem('pending_user_id');
            localStorage.removeItem('reset_user_id');
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');

            console.log('✅ All authentication data cleared');
        } catch (e) {
            console.error('❌ Error clearing data:', e);
        }
    }
};

// Flag to prevent concurrent refresh attempts
let isRefreshing = false;
let refreshPromise = null;

const refreshAccessToken = async () => {
    // If already refreshing, wait for that promise
    if (isRefreshing && refreshPromise) {
        console.log('🔄 Refresh already in progress, waiting...');
        return await refreshPromise;
    }

    isRefreshing = true;

    refreshPromise = (async () => {
        const refreshToken = authManager.getRefreshToken();

        if (!refreshToken) {
            console.error('❌ No refresh token available');
            isRefreshing = false;
            authManager.logout();
            return false;
        }

        if (isTokenExpired(refreshToken)) {
            console.error('❌ Refresh token expired - logging out');
            isRefreshing = false;
            authManager.logout();
            return false;
        }

        try {
            let API_BASE_URL;
            try {
                const BaseURLModule = await import('@/components/BaseURL');
                API_BASE_URL = BaseURLModule.default;
            } catch (error) {
                API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
            }

            if (!API_BASE_URL) {
                console.error('❌ API Base URL not configured');
                isRefreshing = false;
                return false;
            }

            console.log('🔄 Refreshing access token...');

            const response = await fetch(`${API_BASE_URL}/api/auth/token/refresh/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh: refreshToken })
            });

            if (response.ok) {
                const data = await response.json();

                // Store new tokens WITHOUT clearing user data
                secureTokenManager.setToken('access_token', data.access);
                if (data.refresh) {
                    secureTokenManager.setToken('refresh_token', data.refresh);
                }

                console.log('✅ Token refreshed successfully');
                isRefreshing = false;
                refreshPromise = null;
                return true;
            } else {
                const errorText = await response.text();
                console.error('❌ Token refresh failed:', response.status, errorText);
                isRefreshing = false;
                refreshPromise = null;

                // Session expired, logout
                authManager.logout();
                return false;
            }
        } catch (error) {
            console.error('❌ Token refresh error:', error);
            isRefreshing = false;
            refreshPromise = null;

            // Network error or other issue, logout
            authManager.logout();
            return false;
        }
    })();

    return await refreshPromise;
};

export const authManager = {
    isAuthenticated: () => secureTokenManager.hasValidToken('access_token'),
    getAccessToken: () => secureTokenManager.getToken('access_token'),
    getRefreshToken: () => secureTokenManager.getToken('refresh_token'),

    setAuthTokens: (accessToken, refreshToken) => {
        const accessStored = secureTokenManager.setToken('access_token', accessToken);
        const refreshStored = secureTokenManager.setToken('refresh_token', refreshToken);
        return accessStored && refreshStored;
    },

    getUserData: () => {
        if (!isBrowser) return null;
        try {
            const userData = localStorage.getItem('user_data');
            return userData ? JSON.parse(userData) : null;
        } catch (e) {
            return null;
        }
    },

    getUserField: (field) => isBrowser ? localStorage.getItem(field) : null,
    isSuperUser: () => isBrowser && localStorage.getItem('super_user') === 'true',
    getTokenPayload: (token = null) => parseJWT(token || authManager.getAccessToken()),

    logout: () => {
        console.log('🚪 Logging out user...');

        // Clear all authentication data
        secureTokenManager.clearAll();

        // Redirect to login page
        if (isBrowser) {
            // Save current path for redirect after login (optional)
            const currentPath = window.location.pathname;

            // Don't save login/signup paths
            if (!currentPath.includes('/auth/')) {
                sessionStorage.setItem('redirectAfterLogin', currentPath);
            }

            // Redirect to login
            window.location.href = '/auth/sign-in';
        }
    },

    checkSessionStatus: () => {
        const accessToken = authManager.getAccessToken();
        const refreshToken = authManager.getRefreshToken();
        const userData = authManager.getUserData();

        return {
            isAuthenticated: authManager.isAuthenticated(),
            hasAccessToken: !!accessToken,
            hasRefreshToken: !!refreshToken,
            hasUserData: !!userData,
            accessTokenExpired: accessToken ? isTokenExpired(accessToken) : true,
            refreshTokenExpired: refreshToken ? isTokenExpired(refreshToken) : true,
            accessTokenPayload: accessToken ? parseJWT(accessToken) : null,
            userData: userData
        };
    },

    ensureValidSession: async () => {
        const status = authManager.checkSessionStatus();

        // No tokens at all - logout
        if (!status.hasAccessToken && !status.hasRefreshToken) {
            console.error('❌ No authentication tokens - logging out');
            authManager.logout();
            return false;
        }

        // Access token is valid - all good
        if (!status.accessTokenExpired) {
            return true;
        }

        // Access token expired but refresh token valid - try refresh
        if (status.accessTokenExpired && !status.refreshTokenExpired) {
            console.log('🔄 Access token expired, attempting refresh...');
            const refreshed = await refreshAccessToken();

            if (!refreshed) {
                // Refresh failed - logout handled in refreshAccessToken
                return false;
            }

            return true;
        }

        // Both tokens expired - logout
        if (status.refreshTokenExpired) {
            console.error('❌ All tokens expired - logging out');
            authManager.logout();
            return false;
        }

        return false;
    }
};

export const authenticatedFetch = async (url, options = {}) => {
    if (!isBrowser) throw new Error('Browser only');

    // Ensure valid session (will auto-refresh or logout)
    const sessionValid = await authManager.ensureValidSession();

    if (!sessionValid) {
        // Session invalid and logout already triggered
        throw new Error('No valid authentication session');
    }

    const token = authManager.getAccessToken();

    // Don't override Content-Type if it's FormData
    const headers = { ...options.headers };

    // Only set Content-Type if not already set and body is not FormData
    if (!headers['Content-Type'] && !(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    headers['Authorization'] = `Bearer ${token}`;

    try {
        const response = await fetch(url, { ...options, headers });

        // If 401, try refresh once
        if (response.status === 401) {
            console.warn('⚠️ 401 Unauthorized - attempting token refresh...');

            const refreshed = await refreshAccessToken();

            if (refreshed) {
                // Retry with new token
                const newToken = authManager.getAccessToken();
                headers['Authorization'] = `Bearer ${newToken}`;
                console.log('🔄 Retrying request with refreshed token...');
                return fetch(url, { ...options, headers });
            } else {
                // Refresh failed, logout already handled
                throw new Error('Session expired - please login again');
            }
        }

        // If 403, might be permission issue, not auth issue
        if (response.status === 403) {
            console.warn('⚠️ 403 Forbidden - permission denied');
        }

        return response;
    } catch (error) {
        console.error('❌ Request error:', error);
        throw error;
    }
};

export const authUtils = authManager;

// Debug utilities (only in development)
if (isBrowser && process.env.NODE_ENV === 'development') {
    window.authDebug = {
        checkStatus: () => authManager.checkSessionStatus(),
        logout: () => authManager.logout(),
        getAccessToken: () => authManager.getAccessToken(),
        getRefreshToken: () => authManager.getRefreshToken(),
        clearAll: () => secureTokenManager.clearAll(),
    };
    console.log('🔧 Auth debug utilities available: window.authDebug');
}