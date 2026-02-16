'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authManager, proactiveTokenRefresh } from '@/utils/secureTokenManager';

// Inactivity timeout: 24 hours
const INACTIVITY_TIMEOUT = 24 * 60 * 60 * 1000;

// Token refresh interval: Check every 2 minutes
const TOKEN_REFRESH_INTERVAL = 2 * 60 * 1000;

/**
 * SessionChecker Component
 * - Monitors authentication state
 * - Automatically refreshes tokens when user is active
 * - Logs out after 24 hours of inactivity
 * - Syncs across multiple tabs
 */
const SessionChecker = () => {
    const router = useRouter();
    const pathname = usePathname();

    const lastActivityRef = useRef(Date.now());
    const tokenRefreshIntervalRef = useRef(null);
    const inactivityTimeoutRef = useRef(null);
    const isRefreshingRef = useRef(false);

    // Public routes that don't require authentication
    const publicRoutes = [
        '/auth/sign-in',
        '/auth/sign-up',
        '/auth/verify-email',
        '/auth/forgot-password',
        '/auth/reset-password'
    ];

    const isPublicRoute = publicRoutes.some(route => pathname?.startsWith(route));

    /**
     * Handle user activity - reset inactivity timer
     */
    const handleUserActivity = useCallback(() => {
        if (isPublicRoute) return;

        lastActivityRef.current = Date.now();

        // Clear existing timeout
        if (inactivityTimeoutRef.current) {
            clearTimeout(inactivityTimeoutRef.current);
        }

        // Set new timeout for inactivity logout
        inactivityTimeoutRef.current = setTimeout(() => {
            console.warn('⏰ User inactive for 24 hours - logging out');
            authManager.logout();
        }, INACTIVITY_TIMEOUT);
    }, [isPublicRoute]);

    /**
     * Proactive token refresh - keeps tokens fresh while user is active
     */
    const refreshTokenIfNeeded = useCallback(async () => {
        console.log('🔍 Token check:', {
            timestamp: new Date().toISOString(),
            lastActivity: new Date(lastActivityRef.current).toISOString(),
            timeSinceActivity: Date.now() - lastActivityRef.current,
            isPublicRoute: pathname
        });
        if (isPublicRoute || isRefreshingRef.current) return;

        try {
            isRefreshingRef.current = true;

            const sessionValid = await authManager.ensureValidSession();

            if (!sessionValid) {
                console.error('❌ Session invalid - redirecting to login');
                authManager.logout();
                return;
            }

            // Additional proactive refresh check
            await proactiveTokenRefresh();

        } catch (error) {
            console.error('❌ Token refresh error:', error);
            if (error?.response?.status === 401 || error?.response?.status === 403) {
                authManager.logout();
            }
        } finally {
            isRefreshingRef.current = false;
        }
    }, [isPublicRoute]);

    /**
     * Setup periodic token refresh
     */
    useEffect(() => {
        if (isPublicRoute) return;

        // Initial check
        refreshTokenIfNeeded();

        // Setup interval to refresh tokens periodically
        tokenRefreshIntervalRef.current = setInterval(() => {
            refreshTokenIfNeeded();
        }, TOKEN_REFRESH_INTERVAL);

        return () => {
            if (tokenRefreshIntervalRef.current) {
                clearInterval(tokenRefreshIntervalRef.current);
            }
        };
    }, [isPublicRoute, refreshTokenIfNeeded]);

    /**
     * Setup activity listeners
     */
    // useEffect(() => {
    //     if (isPublicRoute) return;

    //     const activityEvents = [
    //         'mousedown',
    //         'mousemove',
    //         'keypress',
    //         'scroll',
    //         'touchstart',
    //         'click'
    //     ];

    //     // Throttle activity handler
    //     let activityTimeout;
    //     const throttledActivityHandler = () => {
    //         if (!activityTimeout) {
    //             activityTimeout = setTimeout(() => {
    //                 //handleUserActivity();
    //                 activityTimeout = null;
    //             }, 1000);
    //         }
    //     };

    //     // Add event listeners
    //     activityEvents.forEach(event => {
    //         document.addEventListener(event, throttledActivityHandler, { passive: true });
    //     });

    //     // Initialize activity timer
    //     //handleUserActivity();

    //     return () => {
    //         activityEvents.forEach(event => {
    //             document.removeEventListener(event, throttledActivityHandler);
    //         });
    //         if (inactivityTimeoutRef.current) {
    //             clearTimeout(inactivityTimeoutRef.current);
    //         }
    //         if (activityTimeout) {
    //             clearTimeout(activityTimeout);
    //         }
    //     };
    // }, [isPublicRoute, //handleUserActivity
    // ]);

    /**
     * Handle visibility change - refresh when tab becomes visible
     */
    useEffect(() => {
        if (isPublicRoute) return;

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                // console.log('👁️ Tab visible - checking session');
                refreshTokenIfNeeded();
                //handleUserActivity();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [isPublicRoute, refreshTokenIfNeeded, //handleUserActivity
        ]);

    /**
     * Handle window focus - refresh when window gains focus
     */
    useEffect(() => {
        if (isPublicRoute) return;

        const handleFocus = () => {
            // console.log('🎯 Window focused - checking session');
            refreshTokenIfNeeded();
            //handleUserActivity();
        };

        window.addEventListener('focus', handleFocus);

        return () => {
            window.removeEventListener('focus', handleFocus);
        };
    }, [isPublicRoute, refreshTokenIfNeeded, //handleUserActivity
        ]);

    /**
     * Check session on route change
     */
    useEffect(() => {
        if (!isPublicRoute) {
            refreshTokenIfNeeded();
            //handleUserActivity();
        }
    }, [pathname, isPublicRoute, refreshTokenIfNeeded, //handleUserActivity
        ]);

    return null;
};

export default SessionChecker;