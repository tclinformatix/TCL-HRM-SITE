'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import NProgress from 'nprogress';

export default function GlobalNavigationLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Complete progress bar whenever the route or search parameters change
  useEffect(() => {
    NProgress.done();
  }, [pathname, searchParams]);

  useEffect(() => {
    // Intercept pushState & replaceState so router.push / router.replace triggers NProgress
    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    window.history.pushState = function (...args) {
      const url = args[2];
      // Only start progress bar if navigating to a different URL
      if (url && url !== window.location.href && url !== window.location.pathname + window.location.search) {
        NProgress.start();
      }
      return originalPushState.apply(this, args);
    };

    window.history.replaceState = function (...args) {
      const url = args[2];
      if (url && url !== window.location.href && url !== window.location.pathname + window.location.search) {
        NProgress.start();
      }
      return originalReplaceState.apply(this, args);
    };

    return () => {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
    };
  }, []);

  return null;
}
