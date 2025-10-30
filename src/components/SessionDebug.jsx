'use client';

import { authManager } from '@/utils/secureTokenManager';

/**
 * Session Debug Utility
 * Add this component temporarily to any page to see session status
 * Or use these functions in browser console
 */

// Make these available in browser console
if (typeof window !== 'undefined') {
    window.checkSession = () => {
        const status = authManager.checkSessionStatus();
        console.log('=== SESSION STATUS ===');
        console.log('Is Authenticated:', status.isAuthenticated);
        console.log('Has Access Token:', status.hasAccessToken);
        console.log('Has Refresh Token:', status.hasRefreshToken);
        console.log('Has User Data:', status.hasUserData);
        console.log('Access Token Expired:', status.accessTokenExpired);
        console.log('Refresh Token Expired:', status.refreshTokenExpired);
        console.log('\n=== TOKEN DETAILS ===');
        if (status.accessTokenPayload) {
            console.log('Access Token Expiry:', new Date(status.accessTokenPayload.exp * 1000));
            console.log('Time Until Expiry:', Math.floor((status.accessTokenPayload.exp * 1000 - Date.now()) / 1000 / 60), 'minutes');
        }
        console.log('\n=== USER DATA ===');
        console.log('User Data:', status.userData);
        console.log('==================');
        return status;
    };

    window.refreshSession = async () => {
        console.log('Attempting to refresh session...');
        const result = await authManager.ensureValidSession();
        console.log('Refresh Result:', result ? 'SUCCESS' : 'FAILED');
        if (result) {
            window.checkSession();
        }
        return result;
    };

    window.clearSession = () => {
        console.log('Clearing session...');
        authManager.clearAll();
        console.log('Session cleared');
    };

    console.log('Session debug utilities loaded:');
    console.log('- checkSession() - Check current session status');
    console.log('- refreshSession() - Manually refresh tokens');
    console.log('- clearSession() - Clear all session data');
}

/**
 * Visual Session Debug Component
 * Import and add to any page: <SessionDebug />
 */
const SessionDebug = () => {
    const [status, setStatus] = React.useState(null);
    const [loading, setLoading] = React.useState(false);

    const checkSession = () => {
        const currentStatus = authManager.checkSessionStatus();
        setStatus(currentStatus);
    };

    const refreshSession = async () => {
        setLoading(true);
        const result = await authManager.ensureValidSession();
        setLoading(false);
        checkSession();
        alert(result ? 'Session refreshed successfully!' : 'Failed to refresh session');
    };

    React.useEffect(() => {
        checkSession();
        const interval = setInterval(checkSession, 10000); // Update every 10 seconds
        return () => clearInterval(interval);
    }, []);

    if (!status) return null;

    return (
        <div style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            padding: '15px',
            background: 'white',
            border: '2px solid #333',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 9999,
            maxWidth: '350px',
            fontSize: '12px',
            fontFamily: 'monospace'
        }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', fontWeight: 'bold' }}>
                🔍 Session Debug
            </h4>

            <div style={{ marginBottom: '10px' }}>
                <div style={{
                    color: status.isAuthenticated ? 'green' : 'red',
                    fontWeight: 'bold',
                    marginBottom: '5px'
                }}>
                    {status.isAuthenticated ? '✅ Authenticated' : '❌ Not Authenticated'}
                </div>

                <div>Access Token: {status.hasAccessToken ?
                    (status.accessTokenExpired ? '⚠️ Expired' : '✅ Valid') :
                    '❌ Missing'
                }</div>

                <div>Refresh Token: {status.hasRefreshToken ?
                    (status.refreshTokenExpired ? '⚠️ Expired' : '✅ Valid') :
                    '❌ Missing'
                }</div>

                <div>User Data: {status.hasUserData ? '✅ Present' : '❌ Missing'}</div>

                {status.accessTokenPayload?.exp && (
                    <div style={{ marginTop: '5px', color: '#666' }}>
                        Expires: {Math.floor((status.accessTokenPayload.exp * 1000 - Date.now()) / 1000 / 60)}m
                    </div>
                )}
            </div>

            <div style={{ display: 'flex', gap: '5px' }}>
                <button
                    onClick={checkSession}
                    style={{
                        padding: '5px 10px',
                        fontSize: '11px',
                        cursor: 'pointer',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        background: 'white'
                    }}
                >
                    Refresh
                </button>

                <button
                    onClick={refreshSession}
                    disabled={loading}
                    style={{
                        padding: '5px 10px',
                        fontSize: '11px',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        background: loading ? '#f0f0f0' : '#4CAF50',
                        color: 'white'
                    }}
                >
                    {loading ? 'Refreshing...' : 'Refresh Token'}
                </button>
            </div>
        </div>
    );
};

export default SessionDebug;