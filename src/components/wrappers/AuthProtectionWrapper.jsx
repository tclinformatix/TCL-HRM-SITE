'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useState, Suspense } from 'react';
import { authUtils } from '@/utils/api';
import FallbackLoading from '@/components/ui/FallbackLoading';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const AuthProtectionWrapper = ({ children }) => {
  const { push } = useRouter();
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Use layout effect so a valid cached session renders before first paint (no FallbackLoading flash)
  // while keeping initial SSR & first client hydration identical.
  useIsomorphicLayoutEffect(() => {
    let mounted = true;

    if (authUtils.isAuthenticated()) {
      setIsAuthenticated(true);
      setIsLoading(false);
      return () => {
        mounted = false;
      };
    }

    const checkAuthentication = async () => {
      try {
        // ✅ Check and auto-refresh if needed
        const sessionValid = await authUtils.ensureValidSession();

        if (!mounted) return;

        if (!sessionValid) {
          // Not authenticated - redirect to sign-in with full path and query params
          const fullPath = typeof window !== 'undefined' ? (window.location.pathname + window.location.search) : pathname;
          push(`/auth/sign-in?redirectTo=${encodeURIComponent(fullPath)}`);
          setIsAuthenticated(false);
        } else {
          setIsAuthenticated(true);
        }

        setIsLoading(false);
      } catch (error) {
        console.error('❌ Authentication check error:', error);
        if (mounted) {
          const fullPath = typeof window !== 'undefined' ? (window.location.pathname + window.location.search) : pathname;
          push(`/auth/sign-in?redirectTo=${encodeURIComponent(fullPath)}`);
          setIsLoading(false);
        }
      }
    };

    checkAuthentication();

    return () => {
      mounted = false;
    };
  }, [push, pathname]);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return <FallbackLoading />;
  }

  // If not authenticated, show loading (redirect is in progress)
  if (!isAuthenticated) {
    return <FallbackLoading />;
  }

  // User is authenticated, render children
  return <Suspense fallback={<FallbackLoading />}>{children}</Suspense>;
};

export default AuthProtectionWrapper;