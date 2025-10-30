/**
 * Secure Token Manager
 * Provides encrypted token storage with browser fingerprinting
 * Uses custom encryption/decryption methods
 */

// Check if we're in browser environment
const isBrowser = typeof window !== 'undefined';

/**
 * Generate a unique browser fingerprint for additional security
 */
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

/**
 * Generate encryption key from browser fingerprint
 */
const generateKey = () => {
    const fingerprint = getBrowserFingerprint();
    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
        const char = fingerprint.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
};

/**
 * Custom XOR cipher encryption
 * @param {string} text - Text to encrypt
 * @param {number} key - Encryption key
 * @returns {string} - Encrypted text in hex format
 */
const xorEncrypt = (text, key) => {
    let result = '';
    for (let i = 0; i < text.length; i++) {
        const charCode = text.charCodeAt(i) ^ (key % 255);
        result += charCode.toString(16).padStart(2, '0');
    }
    return result;
};

/**
 * Custom XOR cipher decryption
 * @param {string} encrypted - Encrypted text in hex format
 * @param {number} key - Decryption key
 * @returns {string} - Decrypted text
 */
const xorDecrypt = (encrypted, key) => {
    let result = '';
    for (let i = 0; i < encrypted.length; i += 2) {
        const hexChar = encrypted.substr(i, 2);
        const charCode = parseInt(hexChar, 16) ^ (key % 255);
        result += String.fromCharCode(charCode);
    }
    return result;
};

/**
 * Advanced custom encryption using multiple layers
 * @param {string} data - Data to encrypt
 * @returns {string|null} - Encrypted data
 */
const encryptData = (data) => {
    if (!data) return null;

    try {
        const fingerprint = getBrowserFingerprint();
        const timestamp = Date.now();

        const package1 = JSON.stringify({
            data,
            fp: fingerprint,
            ts: timestamp
        });

        const layer1 = btoa(encodeURIComponent(package1));
        const key = generateKey();
        const layer2 = xorEncrypt(layer1, key);
        const layer3 = layer2.split('').reverse().join('');
        const salt = Math.random().toString(36).substring(2, 10);
        const finalPackage = JSON.stringify({
            d: layer3,
            s: salt,
            v: 1
        });

        return btoa(finalPackage);

    } catch (e) {
        return null;
    }
};

/**
 * Advanced custom decryption (reverse of encryption)
 * @param {string} encryptedData - Encrypted data
 * @returns {string|null} - Decrypted data or null if invalid
 */
const decryptData = (encryptedData) => {
    if (!encryptedData) return null;

    try {
        const finalPackage = JSON.parse(atob(encryptedData));

        if (finalPackage.v !== 1) {
            return null;
        }

        const layer3 = finalPackage.d;
        const layer2 = layer3.split('').reverse().join('');
        const key = generateKey();
        const layer1 = xorDecrypt(layer2, key);
        const package1 = JSON.parse(decodeURIComponent(atob(layer1)));

        const currentFingerprint = getBrowserFingerprint();
        if (package1.fp !== currentFingerprint) {
            console.warn('⚠️ Fingerprint mismatch - possible security issue');
            return null;
        }

        return package1.data;

    } catch (e) {
        console.error('❌ Decryption error:', e);
        return null;
    }
};

/**
 * Parse JWT token to extract payload
 */
const parseJWT = (token) => {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split('')
                .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
};

/**
 * Check if JWT token is expired
 */
const isTokenExpired = (token) => {
    if (!token) return true;

    const payload = parseJWT(token);
    if (!payload || !payload.exp) return true;

    const expiryTime = payload.exp * 1000;
    const currentTime = Date.now();
    const buffer = 60000; // 60 seconds buffer

    return currentTime >= (expiryTime - buffer);
};

/**
 * Get API Base URL dynamically
 */
const getApiBaseUrl = async () => {
    try {
        const BaseURLModule = await import('@/components/BaseURL');
        return BaseURLModule.default || process.env.NEXT_PUBLIC_API_URL || '';
    } catch (error) {
        return process.env.NEXT_PUBLIC_API_URL || '';
    }
};

/**
 * Secure Token Storage Manager
 */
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
            console.error('❌ Token storage error:', e);
            return false;
        }
    },

    getToken: (key) => {
        if (!isBrowser) return null;

        try {
            const encrypted = sessionStorage.getItem(`sec_${key}`);
            if (!encrypted) return null;

            const decrypted = decryptData(encrypted);
            return decrypted;
        } catch (e) {
            console.error('❌ Token retrieval error:', e);
            return null;
        }
    },

    removeToken: (key) => {
        if (!isBrowser) return;

        try {
            sessionStorage.removeItem(`sec_${key}`);
            sessionStorage.removeItem(`sec_${key}_time`);
        } catch (e) {
            console.error('❌ Token removal error:', e);
        }
    },

    hasValidToken: (key) => {
        const token = secureTokenManager.getToken(key);
        if (!token) return false;

        const expired = isTokenExpired(token);
        return !expired;
    },

    clearAll: () => {
        if (!isBrowser) return;

        try {
            sessionStorage.removeItem('sec_access_token');
            sessionStorage.removeItem('sec_access_token_time');
            sessionStorage.removeItem('sec_refresh_token');
            sessionStorage.removeItem('sec_refresh_token_time');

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
            console.error('❌ Clear all error:', e);
        }
    },

    getTokenAge: (key) => {
        if (!isBrowser) return null;

        const timestamp = sessionStorage.getItem(`sec_${key}_time`);
        if (!timestamp) return null;

        return Date.now() - parseInt(timestamp, 10);
    }
};

/**
 * Refresh access token using refresh token
 */
const refreshAccessToken = async () => {
    const refreshToken = authManager.getRefreshToken();

    if (!refreshToken) {
        console.error('❌ No refresh token available');
        return false;
    }

    if (isTokenExpired(refreshToken)) {
        console.error('❌ Refresh token is expired');
        authManager.logout();
        return false;
    }

    try {
        const API_BASE_URL = await getApiBaseUrl();

        if (!API_BASE_URL) {
            console.error('❌ API Base URL not configured');
            return false;
        }

        console.log('🔄 Attempting to refresh access token...');

        const response = await fetch(`${API_BASE_URL}/api/auth/token/refresh/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refresh: refreshToken })
        });

        if (response.ok) {
            const data = await response.json();

            const accessStored = secureTokenManager.setToken('access_token', data.access);

            if (data.refresh) {
                secureTokenManager.setToken('refresh_token', data.refresh);
            }

            if (accessStored) {
                console.log('✅ Token refreshed successfully');
                return true;
            } else {
                console.error('❌ Failed to store refreshed token');
                return false;
            }
        } else {
            const errorText = await response.text();
            console.error('❌ Token refresh failed:', response.status, errorText);
            authManager.logout();
            return false;
        }

    } catch (error) {
        console.error('❌ Token refresh error:', error);
        return false;
    }
};

/**
 * Authentication Manager
 */
export const authManager = {
    isAuthenticated: () => {
        return secureTokenManager.hasValidToken('access_token');
    },

    getAccessToken: () => {
        return secureTokenManager.getToken('access_token');
    },

    getRefreshToken: () => {
        return secureTokenManager.getToken('refresh_token');
    },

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
            console.error('❌ Error parsing user data:', e);
            return null;
        }
    },

    getUserField: (field) => {
        if (!isBrowser) return null;
        return localStorage.getItem(field);
    },

    isSuperUser: () => {
        if (!isBrowser) return false;
        return localStorage.getItem('super_user') === 'true';
    },

    getTokenPayload: (token = null) => {
        const tokenToUse = token || authManager.getAccessToken();
        return parseJWT(tokenToUse);
    },

    logout: () => {
        console.log('🚪 Logging out user...');
        secureTokenManager.clearAll();
        if (isBrowser) {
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

        if (!status.hasAccessToken && !status.hasRefreshToken) {
            console.error('❌ No authentication tokens found');
            return false;
        }

        if (!status.accessTokenExpired) {
            return true;
        }

        if (status.accessTokenExpired && !status.refreshTokenExpired) {
            console.log('🔄 Access token expired, refreshing...');
            const refreshed = await refreshAccessToken();
            return refreshed;
        }

        if (status.refreshTokenExpired) {
            console.error('❌ Session expired - both tokens invalid');
            authManager.logout();
            return false;
        }

        return false;
    }
};

/**
 * Authenticated fetch wrapper with automatic token refresh
 */
export const authenticatedFetch = async (url, options = {}) => {
    if (!isBrowser) throw new Error('authenticatedFetch can only be used in browser');

    const sessionValid = await authManager.ensureValidSession();

    if (!sessionValid) {
        console.error('❌ No valid session, redirecting to login');
        authManager.logout();
        throw new Error('No valid authentication token');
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
            console.warn('⚠️ 401 received, attempting token refresh...');

            const refreshed = await refreshAccessToken();

            if (refreshed) {
                const newToken = authManager.getAccessToken();
                headers['Authorization'] = `Bearer ${newToken}`;
                console.log('🔄 Retrying request with new token...');
                return fetch(url, { ...options, headers });
            } else {
                console.error('❌ Token refresh failed, logging out');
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