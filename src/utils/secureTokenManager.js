/**
 * Secure Token Manager
 * Provides encrypted token storage with browser fingerprinting
 * Uses custom encryption/decryption methods
 */

// Check if we're in browser environment
const isBrowser = typeof window !== 'undefined';

/**
 * Sync sessionStorage across tabs using localStorage bridge
 * Only syncs when sessionStorage is empty (new tab scenario)
 */
if (isBrowser) {
    // On page load, if sessionStorage is empty, try to restore from localStorage backup
    if (!sessionStorage.length) {
        try {
            const keys = ['sec_access_token', 'sec_access_token_time', 'sec_refresh_token', 'sec_refresh_token_time'];
            keys.forEach(key => {
                const value = localStorage.getItem(`_backup_${key}`);
                if (value) {
                    sessionStorage.setItem(key, value);
                }
            });
        } catch (e) {
            // Silently fail
        }
    }
}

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

        // Step 1: Create data package with metadata
        const package1 = JSON.stringify({
            data,
            fp: fingerprint,
            ts: timestamp
        });

        // Step 2: First layer - Base64 encode
        const layer1 = btoa(encodeURIComponent(package1));

        // Step 3: Second layer - XOR cipher with fingerprint-based key
        const key = generateKey();
        const layer2 = xorEncrypt(layer1, key);

        // Step 4: Third layer - Reverse and shuffle
        const layer3 = layer2.split('').reverse().join('');

        // Step 5: Fourth layer - Add random salt and encode again
        const salt = Math.random().toString(36).substring(2, 10);
        const finalPackage = JSON.stringify({
            d: layer3,
            s: salt,
            v: 1 // version for future compatibility
        });

        // Step 6: Final encoding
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
        // Step 1: Decode final layer
        const finalPackage = JSON.parse(atob(encryptedData));

        // Check version compatibility
        if (finalPackage.v !== 1) {
            return null;
        }

        // Step 2: Extract data and salt
        const layer3 = finalPackage.d;

        // Step 3: Reverse the shuffle
        const layer2 = layer3.split('').reverse().join('');

        // Step 4: Decrypt XOR cipher
        const key = generateKey();
        const layer1 = xorDecrypt(layer2, key);

        // Step 5: Base64 decode
        const package1 = JSON.parse(decodeURIComponent(atob(layer1)));

        // Step 6: Verify fingerprint
        const currentFingerprint = getBrowserFingerprint();
        if (package1.fp !== currentFingerprint) {
            return null;
        }

        // Step 7: Return decrypted data
        return package1.data;

    } catch (e) {
        console.error('Decryption error:', e);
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
    const buffer = 30000; // 30 seconds

    return currentTime >= (expiryTime - buffer);
};

/**
 * Secure Token Storage Manager
 * All methods automatically handle custom encryption/decryption
 */
export const secureTokenManager = {
    /**
     * Store token securely (AUTOMATICALLY ENCRYPTED with custom method)
     */
    setToken: (key, value) => {
        if (!isBrowser || !value) return false;

        try {
            const encrypted = encryptData(value);
            if (encrypted) {
                sessionStorage.setItem(`sec_${key}`, encrypted);
                sessionStorage.setItem(`sec_${key}_time`, Date.now().toString());

                // Keep a backup in localStorage for new tabs
                localStorage.setItem(`_backup_sec_${key}`, encrypted);
                localStorage.setItem(`_backup_sec_${key}_time`, Date.now().toString());

                return true;
            }
            return false;
        } catch (e) {
            return false;
        }
    },

    /**
     * Get token securely (AUTOMATICALLY DECRYPTED with custom method)
     */
    getToken: (key) => {
        if (!isBrowser) return null;

        try {
            let encrypted = sessionStorage.getItem(`sec_${key}`);

            // If not in sessionStorage, try to restore from localStorage backup
            if (!encrypted) {
                encrypted = localStorage.getItem(`_backup_sec_${key}`);
                if (encrypted) {
                    // Restore to sessionStorage for future use
                    const timestamp = localStorage.getItem(`_backup_sec_${key}_time`);
                    sessionStorage.setItem(`sec_${key}`, encrypted);
                    if (timestamp) {
                        sessionStorage.setItem(`sec_${key}_time`, timestamp);
                    }
                }
            }

            if (!encrypted) return null;

            const decrypted = decryptData(encrypted);

            if (decrypted && isTokenExpired(decrypted)) {
                secureTokenManager.removeToken(key);
                return null;
            }

            return decrypted;
        } catch (e) {
            console.error('Token retrieval error:', e);
            return null;
        }
    },

    /**
     * Remove token from storage
     */
    removeToken: (key) => {
        if (!isBrowser) return;

        try {
            sessionStorage.removeItem(`sec_${key}`);
            sessionStorage.removeItem(`sec_${key}_time`);

            // Also remove from backup
            localStorage.removeItem(`_backup_sec_${key}`);
            localStorage.removeItem(`_backup_sec_${key}_time`);
        } catch (e) {
            console.error('Token removal error:', e);
        }
    },

    /**
     * Check if valid token exists
     */
    hasValidToken: (key) => {
        const token = secureTokenManager.getToken(key);
        return !!token && !isTokenExpired(token);
    },

    /**
     * Clear all authentication tokens and data
     */
    clearAll: () => {
        if (!isBrowser) return;

        try {
            // ✅ Clear sessionStorage
            sessionStorage.removeItem('sec_access_token');
            sessionStorage.removeItem('sec_access_token_time');
            sessionStorage.removeItem('sec_refresh_token');
            sessionStorage.removeItem('sec_refresh_token_time');

            // ✅ Clear localStorage backups
            localStorage.removeItem('_backup_sec_access_token');
            localStorage.removeItem('_backup_sec_access_token_time');
            localStorage.removeItem('_backup_sec_refresh_token');
            localStorage.removeItem('_backup_sec_refresh_token_time');

            // ✅ Clear user data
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

            // ✅ NEW: Clear any other app-specific keys (add your own here)
            localStorage.removeItem('__REBACK_NEXT_CONFIG__'); // Theme settings
            // Add any other keys your app uses

            // ✅ Broadcast logout to other tabs
            localStorage.setItem('auth_logout_signal', Date.now().toString());
            setTimeout(() => localStorage.removeItem('auth_logout_signal'), 1000);

            // console.log('✅ All auth data cleared successfully');
        } catch (e) {
            console.error('❌ Clear all error:', e);

            // ✅ FALLBACK: Nuclear option - clear everything
            try {
                sessionStorage.clear();
                // Selectively clear localStorage (keep non-auth data if needed)
                const keysToRemove = Object.keys(localStorage).filter(key =>
                    key.includes('token') ||
                    key.includes('user') ||
                    key.includes('employee') ||
                    key.includes('company') ||
                    key.includes('_backup_sec_')
                );
                keysToRemove.forEach(key => localStorage.removeItem(key));
                // console.log('✅ Fallback clear completed');
            } catch (fallbackError) {
                console.error('❌ Fallback clear also failed:', fallbackError);
            }
        }
    },

    /**
     * Get token age in milliseconds
     */
    getTokenAge: (key) => {
        if (!isBrowser) return null;

        const timestamp = sessionStorage.getItem(`sec_${key}_time`);
        if (!timestamp) return null;

        return Date.now() - parseInt(timestamp, 10);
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
            console.error('Error parsing user data:', e);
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
        secureTokenManager.clearAll();
        if (isBrowser) {
            window.location.href = '/auth/sign-in';
        }
    },

    /**
     * Check session status - returns detailed status object
     */
    checkSessionStatus: () => {
        const accessToken = authManager.getAccessToken();
        const refreshToken = authManager.getRefreshToken();
        const userData = authManager.getUserData();

        return {
            isAuthenticated: !!accessToken && !isTokenExpired(accessToken),
            hasAccessToken: !!accessToken,
            hasRefreshToken: !!refreshToken,
            accessTokenExpired: accessToken ? isTokenExpired(accessToken) : true,
            refreshTokenExpired: refreshToken ? isTokenExpired(refreshToken) : true,
            hasUserData: !!userData
        };
    },

    /**
     * Ensure valid session - auto-refreshes if needed
     * Returns true if session is valid, false otherwise
     */
    ensureValidSession: async () => {
        const accessToken = authManager.getAccessToken();
        const refreshToken = authManager.getRefreshToken();

        // No tokens at all - not authenticated
        if (!accessToken && !refreshToken) {
            return false;
        }

        // ✅ UPDATED: Check if access token is expired or will expire soon (5 min buffer)
        const payload = parseJWT(accessToken);
        const isExpiringSoon = payload && payload.exp ?
            (payload.exp * 1000 - Date.now()) < (5 * 60 * 1000) : true;

        // Access token is valid and not expiring soon - all good
        if (accessToken && !isExpiringSoon && !isTokenExpired(accessToken)) {
            return true;
        }

        // Access token expired/expiring or we have refresh token - try to refresh
        if (refreshToken && !isTokenExpired(refreshToken)) {
            // console.log('🔄 Auto-refreshing token...');
            const refreshed = await refreshAccessToken();
            return refreshed;
        }

        // Both tokens expired or refresh failed
        console.error('❌ Session expired - both tokens invalid');
        return false;
    },
};

/**
 * Refresh access token using refresh token
 */
const refreshAccessToken = async () => {
    const refreshToken = authManager.getRefreshToken();

    if (!refreshToken) {
        return false;
    }

    try {
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

        const response = await fetch(`${API_BASE_URL}/api/auth/token/refresh/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refresh: refreshToken })
        });

        if (response.ok) {
            const data = await response.json();

            secureTokenManager.setToken('access_token', data.access);

            if (data.refresh) {
                secureTokenManager.setToken('refresh_token', data.refresh);
            }

            return true;
        }

        return false;
    } catch (error) {
        console.error('Token refresh failed:', error);
        return false;
    }
};

/**
 * Proactive token refresh - refresh before expiration
 * Call this periodically to keep tokens fresh
 */
export const proactiveTokenRefresh = async () => {
    const accessToken = authManager.getAccessToken();

    if (!accessToken) return false;

    const payload = parseJWT(accessToken);
    if (!payload || !payload.exp) return false;

    const expiryTime = payload.exp * 1000;
    const currentTime = Date.now();
    const timeUntilExpiry = expiryTime - currentTime;

    // Refresh if less than 5 minutes remaining
    const REFRESH_THRESHOLD = 5 * 60 * 1000; // 5 minutes

    if (timeUntilExpiry < REFRESH_THRESHOLD && timeUntilExpiry > 0) {
        // console.log('🔄 Proactively refreshing token (expires in', Math.floor(timeUntilExpiry / 1000), 'seconds)');
        return await refreshAccessToken();
    }

    return true;
};

/**
 * Setup storage event listener for multi-tab synchronization
 */
if (isBrowser) {
    window.addEventListener('storage', (event) => {
        // Sync token changes across tabs
        if (event.key && event.key.startsWith('_backup_sec_')) {
            const sessionKey = event.key.replace('_backup_', '');

            if (event.newValue) {
                // Token updated in another tab - sync to this tab
                sessionStorage.setItem(sessionKey, event.newValue);
                // console.log('🔄 Synced token from another tab:', sessionKey);
            } else if (event.oldValue && !event.newValue) {
                // Token removed in another tab - remove from this tab
                sessionStorage.removeItem(sessionKey);
                // console.log('🗑️ Token removed in another tab:', sessionKey);
            }
        }

        // Handle logout in other tabs
        if (event.key === 'auth_logout_signal' && event.newValue) {
            // console.log('🚪 Logout detected in another tab');
            secureTokenManager.clearAll();
            window.location.href = '/auth/sign-in';
        }
    });
}

/**
 * Authenticated fetch wrapper
 */
export const authenticatedFetch = async (url, options = {}) => {
    if (!isBrowser) throw new Error('authenticatedFetch can only be used in browser');

    let token = authManager.getAccessToken();

    if (!token) {
        const refreshed = await refreshAccessToken();
        if (!refreshed) {
            authManager.logout();
            throw new Error('No valid authentication token');
        }
        token = authManager.getAccessToken();
    }

    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
        'Authorization': `Bearer ${token}`
    };

    try {
        const response = await fetch(url, { ...options, headers });

        if (response.status === 401) {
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

// Export for backward compatibility
export const authUtils = authManager;