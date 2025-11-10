'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authManager } from '@/utils/secureTokenManager';

// Inactivity timeout: 20 minutes (in milliseconds)
// Defined outside component to avoid dependency issues
const INACTIVITY_TIMEOUT = 24 * 60 * 60 * 1000; // 1 day (24 hours)

/**
 * SessionChecker Component
 * Monitors authentication state, automatically refreshes tokens,
 * and logs out after 20 minutes of inactivity
 * Place this in your root layout or app wrapper
 */
const SessionChecker = () => {
    const router = useRouter();
    const pathname = usePathname();
    const [isChecking, setIsChecking] = useState(true);
    const checkIntervalRef = useRef(null);
    const lastCheckRef = useRef(Date.now());
    const lastActivityRef = useRef(Date.now());
    const inactivityTimeoutRef = useRef(null);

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
            console.warn('User inactive for 1 day - logging out');
            // Clear all session data and redirect to sign-in
            authManager.logout(); // This already redirects to /auth/sign-in
        }, INACTIVITY_TIMEOUT);
    }, [isPublicRoute]); // INACTIVITY_TIMEOUT is now a constant, router not needed here

    /**
     * Check session status and refresh if needed
     */
    const checkAndRefreshSession = useCallback(async () => {
        // Skip if on public route
        if (isPublicRoute) {
            setIsChecking(false);
            return;
        }

        try {
            // First, ensure we have a valid session (this will auto-refresh if needed)
            const sessionValid = await authManager.ensureValidSession();

            if (!sessionValid) {
                // console.error('❌ Session validation failed - redirecting to login');
                // Clear all session data and redirect to sign-in
                authManager.logout(); // This already redirects to /auth/sign-in
                return;
            }

            // Now check the status for logging purposes
            const status = authManager.checkSessionStatus();

            // console.log('✅ Session validated:', {
            //     isAuthenticated: status.isAuthenticated,
            //     hasAccessToken: status.hasAccessToken,
            //     hasRefreshToken: status.hasRefreshToken,
            //     accessTokenExpired: status.accessTokenExpired,
            //     refreshTokenExpired: status.refreshTokenExpired,
            //     hasUserData: status.hasUserData
            // });

            // Check if user data exists in localStorage
            if (!status.hasUserData && status.isAuthenticated) {
                // console.warn('⚠️ User data missing from localStorage');
            }

            setIsChecking(false);

        } catch (error) {
            // console.error('❌ Session check error:', error);
            setIsChecking(false);

            // On error, logout to be safe (clears all data and redirects)
            authManager.logout(); // This already redirects to /auth/sign-in
        }
    }, [isPublicRoute]); // pathname and router not needed - logout handles redirect

    /**
     * Periodic session check
     */
    const startPeriodicCheck = useCallback(() => {
        // Clear any existing interval
        if (checkIntervalRef.current) {
            clearInterval(checkIntervalRef.current);
        }

        // Check session every 2 minutes
        checkIntervalRef.current = setInterval(async () => {
            const now = Date.now();
            const timeSinceLastCheck = now - lastCheckRef.current;

            // Only check if it's been at least 1 minute since last check
            if (timeSinceLastCheck >= 60000) {
                // console.log('🔄 Performing periodic session check...');
                lastCheckRef.current = now;
                await checkAndRefreshSession();
            }
        }, 120000); // Every 2 minutes
    }, [checkAndRefreshSession]);

    /**
     * Check session on visibility change
     */
    const handleVisibilityChange = useCallback(async () => {
        if (document.visibilityState === 'visible' && !isPublicRoute) {
            const now = Date.now();
            const timeSinceLastCheck = now - lastCheckRef.current;

            // If page was hidden for more than 5 minutes, check session
            if (timeSinceLastCheck >= 300000) {
                // console.log('👁️ Page visible after long period, checking session...');
                lastCheckRef.current = now;
                await checkAndRefreshSession();
            }

            // Reset activity timer when page becomes visible
            handleUserActivity();
        }
    }, [isPublicRoute, checkAndRefreshSession, handleUserActivity]);

    /**
     * Check session on focus
     */
    const handleFocus = useCallback(async () => {
        if (!isPublicRoute) {
            const now = Date.now();
            const timeSinceLastCheck = now - lastCheckRef.current;

            // If more than 2 minutes since last check, check session
            if (timeSinceLastCheck >= 120000) {
                // console.log('🎯 Window focused, checking session...');
                lastCheckRef.current = now;
                await checkAndRefreshSession();
            }

            // Reset activity timer when window gains focus
            handleUserActivity();
        }
    }, [isPublicRoute, checkAndRefreshSession, handleUserActivity]);

    /**
     * Setup activity listeners
     */
    useEffect(() => {
        if (isPublicRoute) return;

        // Activity events to monitor
        const activityEvents = [
            'mousedown',
            'mousemove',
            'keypress',
            'scroll',
            'touchstart',
            'click'
        ];

        // Throttle activity handler to prevent excessive calls
        let activityTimeout;
        const throttledActivityHandler = () => {
            if (!activityTimeout) {
                activityTimeout = setTimeout(() => {
                    handleUserActivity();
                    activityTimeout = null;
                }, 1000); // Throttle to once per second
            }
        };

        // Add event listeners
        activityEvents.forEach(event => {
            document.addEventListener(event, throttledActivityHandler, { passive: true });
        });

        // Initialize activity timer
        handleUserActivity();

        // Cleanup
        return () => {
            activityEvents.forEach(event => {
                document.removeEventListener(event, throttledActivityHandler);
            });
            if (inactivityTimeoutRef.current) {
                clearTimeout(inactivityTimeoutRef.current);
            }
            if (activityTimeout) {
                clearTimeout(activityTimeout);
            }
        };
    }, [isPublicRoute, handleUserActivity]);

    /**
     * Initial setup
     */
    useEffect(() => {
        // Initial check
        checkAndRefreshSession();

        // Start periodic checks
        startPeriodicCheck();

        // Listen for visibility changes
        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Listen for window focus
        window.addEventListener('focus', handleFocus);

        // Cleanup
        return () => {
            if (checkIntervalRef.current) {
                clearInterval(checkIntervalRef.current);
            }
            if (inactivityTimeoutRef.current) {
                clearTimeout(inactivityTimeoutRef.current);
            }
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleFocus);
        };
    }, [checkAndRefreshSession, startPeriodicCheck, handleVisibilityChange, handleFocus]);

    // Update check when pathname changes
    useEffect(() => {
        if (!isPublicRoute) {
            checkAndRefreshSession();
            handleUserActivity(); // Reset inactivity timer on navigation
        }
    }, [pathname, isPublicRoute, checkAndRefreshSession, handleUserActivity]);

    // Don't render anything - this is a background checker
    return null;
};

export default SessionChecker;