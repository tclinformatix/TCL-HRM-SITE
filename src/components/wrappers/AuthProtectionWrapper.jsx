'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { authUtils } from '@/utils/api';
import FallbackLoading from '../FallbackLoading';

const AuthProtectionWrapper = ({ children }) => {
  const { push } = useRouter();
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuthentication = () => {
      const authenticated = authUtils.isAuthenticated();

      if (!authenticated) {
        // User is not authenticated, redirect to sign-in with current path
        push(`/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
        setIsAuthenticated(false);
      } else {
        setIsAuthenticated(true);
      }

      setIsLoading(false);
    };

    checkAuthentication();

    // Set up an interval to periodically check token validity
    const checkInterval = setInterval(() => {
      if (!authUtils.isAuthenticated()) {
        // Token has expired, redirect to login
        authUtils.clearAuthData();
        push(`/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
      }
    }, 60000); // Check every minute

    // Cleanup interval on component unmount
    return () => clearInterval(checkInterval);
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