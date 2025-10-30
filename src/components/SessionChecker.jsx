'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authManager } from '@/utils/secureTokenManager';

/**
 * SessionChecker Component
 * Monitors authentication state and automatically refreshes tokens
 * Place this in your root layout or app wrapper
 */
const SessionChecker = () => {
    const router = useRouter();
    const pathname = usePathname();
    const [isChecking, setIsChecking] = useState(true);
    const checkIntervalRef = useRef(null);
    const lastCheckRef = useRef(Date.now());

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
     * Check session status and refresh if needed
     */
    const checkAndRefreshSession = useCallback(async () => {
        // Skip if on public route
        if (isPublicRoute) {
            setIsChecking(false);
            return;
        }

        try {
            const status = authManager.checkSessionStatus();

            console.log('Session Status:', {
                isAuthenticated: status.isAuthenticated,
                hasAccessToken: status.hasAccessToken,
                hasRefreshToken: status.hasRefreshToken,
                accessTokenExpired: status.accessTokenExpired,
                refreshTokenExpired: status.refreshTokenExpired,
                hasUserData: status.hasUserData
            });

            // If no tokens at all, redirect to login
            if (!status.hasAccessToken && !status.hasRefreshToken) {
                console.warn('No authentication tokens found, redirecting to login');
                authManager.clearAll();
                router.push(`/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
                return;
            }

            // If both tokens expired, logout
            if (status.refreshTokenExpired) {
                console.error('Refresh token expired, logging out');
                authManager.logout();
                return;
            }

            // If access token expired but refresh token valid, refresh it
            if (status.accessTokenExpired && !status.refreshTokenExpired) {
                console.log('Access token expired, attempting refresh...');
                const refreshed = await authManager.ensureValidSession();

                if (!refreshed) {
                    console.error('Token refresh failed, logging out');
                    authManager.logout();
                    return;
                }

                console.log('Token refreshed successfully');
            }

            // Check if user data exists in localStorage
            if (!status.hasUserData && status.isAuthenticated) {
                console.warn('User data missing from localStorage');
            }

            setIsChecking(false);

        } catch (error) {
            console.error('Session check error:', error);
            setIsChecking(false);
        }
    }, [isPublicRoute, pathname, router]);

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
                console.log('Performing periodic session check...');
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
                console.log('Page visible after long period, checking session...');
                lastCheckRef.current = now;
                await checkAndRefreshSession();
            }
        }
    }, [isPublicRoute, checkAndRefreshSession]);

    /**
     * Check session on focus
     */
    const handleFocus = useCallback(async () => {
        if (!isPublicRoute) {
            const now = Date.now();
            const timeSinceLastCheck = now - lastCheckRef.current;

            // If more than 2 minutes since last check, check session
            if (timeSinceLastCheck >= 120000) {
                console.log('Window focused, checking session...');
                lastCheckRef.current = now;
                await checkAndRefreshSession();
            }
        }
    }, [isPublicRoute, checkAndRefreshSession]);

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
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleFocus);
        };
    }, [checkAndRefreshSession, startPeriodicCheck, handleVisibilityChange, handleFocus]);

    // Update check when pathname changes
    useEffect(() => {
        if (!isPublicRoute) {
            checkAndRefreshSession();
        }
    }, [pathname, isPublicRoute, checkAndRefreshSession]);

    // Don't render anything - this is a background checker
    return null;
};

export default SessionChecker;