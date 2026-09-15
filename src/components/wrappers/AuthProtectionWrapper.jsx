'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { authUtils } from '@/utils/api';
import FallbackLoading from '@/components/ui/FallbackLoading';

const AuthProtectionWrapper = ({ children }) => {
  const { push } = useRouter();
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    let mounted = true;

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