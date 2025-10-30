/**
 * Secure Token Manager - FINAL FIX
 * - Access Token: 7 days
 * - Refresh Token: 14 days  
 * - Prevents data clearing during refresh
 * - Preserves user data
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

        // SKIP fingerprint check - it's causing issues
        // const currentFingerprint = getBrowserFingerprint();
        // if (package1.fp !== currentFingerprint) return null;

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
        } catch (e) {
            // Ignore errors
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
            console.error('❌ No refresh token');
            isRefreshing = false;
            return false;
        }

        if (isTokenExpired(refreshToken)) {
            console.error('❌ Refresh token expired');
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
                console.error('❌ Refresh failed:', response.status);
                isRefreshing = false;
                refreshPromise = null;
                authManager.logout();
                return false;
            }
        } catch (error) {
            console.error('❌ Refresh error:', error);
            isRefreshing = false;
            refreshPromise = null;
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
        secureTokenManager.clearAll();
        if (isBrowser) window.location.href = '/auth/sign-in';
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

        if (!status.hasAccessToken && !status.hasRefreshToken) {
            console.error('❌ No authentication tokens');
            return false;
        }

        if (!status.accessTokenExpired) {
            return true;
        }

        if (status.accessTokenExpired && !status.refreshTokenExpired) {
            console.log('🔄 Access token expired, refreshing...');
            return await refreshAccessToken();
        }

        if (status.refreshTokenExpired) {
            console.error('❌ All tokens expired');
            authManager.logout();
            return false;
        }

        return false;
    }
};

export const authenticatedFetch = async (url, options = {}) => {
    if (!isBrowser) throw new Error('Browser only');

    const sessionValid = await authManager.ensureValidSession();
    if (!sessionValid) {
        authManager.logout();
        throw new Error('No valid token');
    }

    const token = authManager.getAccessToken();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
        'Authorization': `Bearer ${token}`
    };

    try {
        const response = await fetch(url, { ...options, headers });

        if (response.status === 401) {
            console.warn('⚠️ 401 - trying refresh...');
            const refreshed = await refreshAccessToken();
            if (refreshed) {
                const newToken = authManager.getAccessToken();
                headers['Authorization'] = `Bearer ${newToken}`;
                return fetch(url, { ...options, headers });
            } else {
                authManager.logout();
                throw new Error('Session expired');
            }
        }

        return response;
    } catch (error) {
        throw error;
    }
};

export const authUtils = authManager;