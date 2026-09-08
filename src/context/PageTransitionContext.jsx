'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Spinner } from 'react-bootstrap';

const PageTransitionContext = createContext({
  isTransitioning: false,
  targetTitle: '',
  startTransition: () => {},
  endTransition: () => {},
});

export const PageTransitionProvider = ({ children }) => {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [targetTitle, setTargetTitle] = useState('');
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const startTimeRef = useRef(0);
  const minDurationTimerRef = useRef(null);
  const maxTimeoutRef = useRef(null);
  const prevRouteRef = useRef(`${pathname}?${searchParams?.toString() || ''}`);

  const startTransition = useCallback((title = '') => {
    if (minDurationTimerRef.current) clearTimeout(minDurationTimerRef.current);
    if (maxTimeoutRef.current) clearTimeout(maxTimeoutRef.current);

    startTimeRef.current = Date.now();
    setTargetTitle(title);
    setIsTransitioning(true);

    // Fallback timeout to guarantee it dismisses even if navigation is aborted or fails
    maxTimeoutRef.current = setTimeout(() => {
      setIsTransitioning(false);
      setTargetTitle('');
    }, 5000);
  }, []);

  const endTransition = useCallback(() => {
    const elapsed = Date.now() - startTimeRef.current;
    const minDisplayTime = 900; // Guaranteed minimum 900ms visibility so user sees the spinner
    const remainingTime = Math.max(0, minDisplayTime - elapsed);

    if (minDurationTimerRef.current) clearTimeout(minDurationTimerRef.current);
    minDurationTimerRef.current = setTimeout(() => {
      setIsTransitioning(false);
      setTargetTitle('');
    }, remainingTime);
  }, []);

  // Listen for route changes
  useEffect(() => {
    const currentRoute = `${pathname}?${searchParams?.toString() || ''}`;
    if (prevRouteRef.current !== currentRoute) {
      prevRouteRef.current = currentRoute;
      if (isTransitioning) {
        endTransition();
      }
    }
  }, [pathname, searchParams, isTransitioning, endTransition]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (minDurationTimerRef.current) clearTimeout(minDurationTimerRef.current);
      if (maxTimeoutRef.current) clearTimeout(maxTimeoutRef.current);
    };
  }, []);

  return (
    <PageTransitionContext.Provider value={{ isTransitioning, targetTitle, startTransition, endTransition }}>
      {children}
      {isTransitioning && (
        <div className="global-page-loader-overlay">
          <div className="global-page-loader-card">
            <div className="loader-spinner-wrapper mb-3">
              <Spinner
                animation="border"
                variant="primary"
                style={{ width: '3.2rem', height: '3.2rem', borderWidth: '3.5px' }}
              />
            </div>
            <h5 className="fw-bold mb-1">
              {targetTitle ? `Loading ${targetTitle}...` : 'Loading page...'}
            </h5>
            <p className="text-muted fs-13 mb-0">Preparing page &amp; data, please wait...</p>
          </div>
        </div>
      )}
    </PageTransitionContext.Provider>
  );
};

export const usePageTransition = () => useContext(PageTransitionContext);
export default PageTransitionContext;

