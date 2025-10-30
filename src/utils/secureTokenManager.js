/**
 * Secure Token Manager - DEBUG VERSION
 * Extensive logging to diagnose session issues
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
        console.error('❌ [ENCRYPT] Error:', e);
        return null;
    }
};

const decryptData = (encryptedData) => {
    if (!encryptedData) return null;

    try {
        const finalPackage = JSON.parse(atob(encryptedData));

        if (finalPackage.v !== 1) {
            console.error('❌ [DECRYPT] Version mismatch');
            return null;
        }

        const layer3 = finalPackage.d;
        const layer2 = layer3.split('').reverse().join('');
        const key = generateKey();
        const layer1 = xorDecrypt(layer2, key);
        const package1 = JSON.parse(decodeURIComponent(atob(layer1)));

        const currentFingerprint = getBrowserFingerprint();
        if (package1.fp !== currentFingerprint) {
            console.error('❌ [DECRYPT] Fingerprint mismatch');
            return null;
        }

        return package1.data;

    } catch (e) {
        console.error('❌ [DECRYPT] Error:', e);
        return null;
    }
};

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
        console.error('❌ [JWT] Parse error:', e);
        return null;
    }
};

const isTokenExpired = (token) => {
    if (!token) {
        console.log('🔍 [TOKEN] Token is null/undefined');
        return true;
    }

    const payload = parseJWT(token);
    if (!payload || !payload.exp) {
        console.log('🔍 [TOKEN] Invalid payload or no exp');
        return true;
    }

    const expiryTime = payload.exp * 1000;
    const currentTime = Date.now();
    const buffer = 60000;
    const timeLeft = expiryTime - currentTime;
    const expired = currentTime >= (expiryTime - buffer);

    console.log('🔍 [TOKEN] Expiry check:', {
        expiresAt: new Date(expiryTime).toLocaleTimeString(),
        timeLeftMinutes: Math.floor(timeLeft / 60000),
        timeLeftSeconds: Math.floor(timeLeft / 1000),
        expired
    });

    return expired;
};

export const secureTokenManager = {
    setToken: (key, value) => {
        if (!isBrowser || !value) {
            console.error('❌ [SET] Browser check failed or no value');
            return false;
        }

        try {
            const encrypted = encryptData(value);
            if (encrypted) {
                sessionStorage.setItem(`sec_${key}`, encrypted);
                sessionStorage.setItem(`sec_${key}_time`, Date.now().toString());
                console.log(`✅ [SET] Token stored: ${key}`);
                return true;
            }
            console.error(`❌ [SET] Encryption failed for: ${key}`);
            return false;
        } catch (e) {
            console.error(`❌ [SET] Error storing ${key}:`, e);
            return false;
        }
    },

    getToken: (key) => {
        if (!isBrowser) return null;

        try {
            const encrypted = sessionStorage.getItem(`sec_${key}`);
            if (!encrypted) {
                console.log(`⚠️ [GET] No encrypted token found for: ${key}`);
                return null;
            }

            const decrypted = decryptData(encrypted);
            if (decrypted) {
                console.log(`✅ [GET] Token retrieved: ${key}`);
            } else {
                console.error(`❌ [GET] Decryption failed for: ${key}`);
            }
            return decrypted;
        } catch (e) {
            console.error(`❌ [GET] Error retrieving ${key}:`, e);
            return null;
        }
    },

    removeToken: (key) => {
        if (!isBrowser) return;

        try {
            sessionStorage.removeItem(`sec_${key}`);
            sessionStorage.removeItem(`sec_${key}_time`);
            console.log(`🗑️ [REMOVE] Token removed: ${key}`);
        } catch (e) {
            console.error(`❌ [REMOVE] Error removing ${key}:`, e);
        }
    },

    hasValidToken: (key) => {
        console.log(`🔍 [VALID] Checking token: ${key}`);
        const token = secureTokenManager.getToken(key);
        if (!token) {
            console.log(`❌ [VALID] No token found for: ${key}`);
            return false;
        }

        const expired = isTokenExpired(token);
        console.log(`🔍 [VALID] ${key} expired:`, expired);
        return !expired;
    },

    clearAll: () => {
        if (!isBrowser) return;

        console.log('🧹 [CLEAR] Clearing all auth data...');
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
            console.log('✅ [CLEAR] All data cleared');
        } catch (e) {
            console.error('❌ [CLEAR] Error:', e);
        }
    },

    getTokenAge: (key) => {
        if (!isBrowser) return null;

        const timestamp = sessionStorage.getItem(`sec_${key}_time`);
        if (!timestamp) return null;

        const age = Date.now() - parseInt(timestamp, 10);
        console.log(`🔍 [AGE] ${key} age: ${Math.floor(age / 1000)}s`);
        return age;
    }
};

const refreshAccessToken = async () => {
    console.log('🔄 [REFRESH] Starting token refresh...');

    const refreshToken = authManager.getRefreshToken();

    if (!refreshToken) {
        console.error('❌ [REFRESH] No refresh token available');
        return false;
    }

    console.log('✅ [REFRESH] Refresh token found');

    if (isTokenExpired(refreshToken)) {
        console.error('❌ [REFRESH] Refresh token is expired');
        authManager.logout();
        return false;
    }

    try {
        // Try to get BaseURL
        let API_BASE_URL;
        try {
            console.log('🔍 [REFRESH] Attempting to import BaseURL...');
            const BaseURLModule = await import('@/components/BaseURL');
            API_BASE_URL = BaseURLModule.default;
            console.log('✅ [REFRESH] BaseURL imported:', API_BASE_URL);
        } catch (error) {
            console.warn('⚠️ [REFRESH] BaseURL import failed, using env var');
            API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
            console.log('🔍 [REFRESH] Env URL:', API_BASE_URL);
        }

        if (!API_BASE_URL) {
            console.error('❌ [REFRESH] No API Base URL configured');
            console.log('🔍 [REFRESH] Available env vars:', Object.keys(process.env).filter(k => k.includes('API')));
            return false;
        }

        const refreshUrl = `${API_BASE_URL}/api/auth/token/refresh/`;
        console.log('🔍 [REFRESH] Making request to:', refreshUrl);

        const response = await fetch(refreshUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refresh: refreshToken })
        });

        console.log('🔍 [REFRESH] Response status:', response.status);

        if (response.ok) {
            const data = await response.json();
            console.log('✅ [REFRESH] Response received:', Object.keys(data));

            const accessStored = secureTokenManager.setToken('access_token', data.access);

            if (data.refresh) {
                console.log('🔍 [REFRESH] New refresh token provided');
                secureTokenManager.setToken('refresh_token', data.refresh);
            }

            if (accessStored) {
                console.log('✅ [REFRESH] Token refresh completed successfully');
                return true;
            } else {
                console.error('❌ [REFRESH] Failed to store refreshed token');
                return false;
            }
        } else {
            const errorText = await response.text();
            console.error('❌ [REFRESH] Request failed:', response.status);
            console.error('❌ [REFRESH] Error body:', errorText);
            authManager.logout();
            return false;
        }

    } catch (error) {
        console.error('❌ [REFRESH] Exception:', error);
        console.error('❌ [REFRESH] Stack:', error.stack);
        return false;
    }
};

export const authManager = {
    isAuthenticated: () => {
        console.log('🔍 [AUTH] Checking authentication...');
        const result = secureTokenManager.hasValidToken('access_token');
        console.log('🔍 [AUTH] Is authenticated:', result);
        return result;
    },

    getAccessToken: () => {
        return secureTokenManager.getToken('access_token');
    },

    getRefreshToken: () => {
        return secureTokenManager.getToken('refresh_token');
    },

    setAuthTokens: (accessToken, refreshToken) => {
        console.log('🔐 [AUTH] Setting auth tokens...');
        const accessStored = secureTokenManager.setToken('access_token', accessToken);
        const refreshStored = secureTokenManager.setToken('refresh_token', refreshToken);
        const success = accessStored && refreshStored;
        console.log('🔐 [AUTH] Tokens stored:', success);
        return success;
    },

    getUserData: () => {
        if (!isBrowser) return null;

        try {
            const userData = localStorage.getItem('user_data');
            return userData ? JSON.parse(userData) : null;
        } catch (e) {
            console.error('❌ [AUTH] Error parsing user data:', e);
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
        console.log('🚪 [AUTH] Logging out user...');
        console.trace('[AUTH] Logout called from:');
        secureTokenManager.clearAll();
        if (isBrowser) {
            window.location.href = '/auth/sign-in';
        }
    },

    checkSessionStatus: () => {
        console.log('📊 [SESSION] Checking session status...');
        const accessToken = authManager.getAccessToken();
        const refreshToken = authManager.getRefreshToken();
        const userData = authManager.getUserData();

        const status = {
            isAuthenticated: authManager.isAuthenticated(),
            hasAccessToken: !!accessToken,
            hasRefreshToken: !!refreshToken,
            hasUserData: !!userData,
            accessTokenExpired: accessToken ? isTokenExpired(accessToken) : true,
            refreshTokenExpired: refreshToken ? isTokenExpired(refreshToken) : true,
            accessTokenPayload: accessToken ? parseJWT(accessToken) : null,
            userData: userData
        };

        console.log('📊 [SESSION] Status:', status);
        return status;
    },

    ensureValidSession: async () => {
        console.log('🔒 [SESSION] Ensuring valid session...');
        const status = authManager.checkSessionStatus();

        if (!status.hasAccessToken && !status.hasRefreshToken) {
            console.error('❌ [SESSION] No authentication tokens found');
            return false;
        }

        if (!status.accessTokenExpired) {
            console.log('✅ [SESSION] Access token is valid');
            return true;
        }

        if (status.accessTokenExpired && !status.refreshTokenExpired) {
            console.log('🔄 [SESSION] Access token expired, attempting refresh...');
            const refreshed = await refreshAccessToken();
            console.log('🔄 [SESSION] Refresh result:', refreshed);
            return refreshed;
        }

        if (status.refreshTokenExpired) {
            console.error('❌ [SESSION] Both tokens expired');
            authManager.logout();
            return false;
        }

        return false;
    }
};

export const authenticatedFetch = async (url, options = {}) => {
    if (!isBrowser) throw new Error('authenticatedFetch can only be used in browser');

    console.log('🌐 [FETCH] Making authenticated request to:', url);

    const sessionValid = await authManager.ensureValidSession();

    if (!sessionValid) {
        console.error('❌ [FETCH] No valid session');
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
        console.log('🌐 [FETCH] Response status:', response.status);

        if (response.status === 401) {
            console.warn('⚠️ [FETCH] 401 received, attempting token refresh...');

            const refreshed = await refreshAccessToken();

            if (refreshed) {
                const newToken = authManager.getAccessToken();
                headers['Authorization'] = `Bearer ${newToken}`;
                console.log('🔄 [FETCH] Retrying request with new token...');
                return fetch(url, { ...options, headers });
            } else {
                console.error('❌ [FETCH] Token refresh failed');
                authManager.logout();
                throw new Error('Session expired');
            }
        }

        return response;
    } catch (error) {
        console.error('❌ [FETCH] Error:', error);
        throw error;
    }
};

export const authUtils = authManager;

// Debug utilities
if (isBrowser) {
    window.debugAuth = {
        checkStatus: () => authManager.checkSessionStatus(),
        refreshNow: () => refreshAccessToken(),
        clearAll: () => secureTokenManager.clearAll(),
        getAccessToken: () => authManager.getAccessToken(),
        getRefreshToken: () => authManager.getRefreshToken()
    };
    console.log('🐛 [DEBUG] Auth debug utilities loaded. Use window.debugAuth');
}