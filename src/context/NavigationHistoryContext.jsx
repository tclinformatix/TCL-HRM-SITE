'use client';

import React, { createContext, useContext, useEffect, useRef, Suspense } from 'react';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';

const NavigationHistoryContext = createContext(null);

const MAX_STACK_SIZE = 50;
const IGNORED_PATHS = ['/login', '/logout', '/unauthorized'];

const getStack = () => {
  if (typeof window === 'undefined') return [];
  try {
    const stored = sessionStorage.getItem('nav_history_stack');
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    return [];
  }
};

const setStack = (stack) => {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem('nav_history_stack', JSON.stringify(stack));
  } catch (e) {
    // Ignore storage quota errors or private browsing restrictions
  }
};

const NavigationHistoryInner = ({ children }) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const currentUrlRef = useRef('');
  const isBackNavigatingRef = useRef(false);

  // Setup listener for popstate (browser back/forward button)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      isBackNavigatingRef.current = true;
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(searchParams?.toString());
    params.delete('from');
    const searchStr = params.toString();
    const fullUrl = pathname + (searchStr ? `?${searchStr}` : '');

    // Skip if path is in ignored list
    const isIgnored = IGNORED_PATHS.some(path => pathname.endsWith(path) || pathname.includes(path));
    if (isIgnored) {
      currentUrlRef.current = fullUrl;
      return;
    }

    let stack = getStack();

    if (isBackNavigatingRef.current) {
      // Programmatic or browser back/forward navigation has happened.
      // If the new URL matches the top of the stack, it was a back navigation.
      if (stack.length > 0 && stack[stack.length - 1] === fullUrl) {
        stack.pop();
        setStack(stack);
      }
      currentUrlRef.current = fullUrl;
      isBackNavigatingRef.current = false;
      return;
    }

    // Normal forward navigation.
    if (currentUrlRef.current && currentUrlRef.current !== fullUrl) {
      // Avoid consecutive duplicate entries
      if (stack.length === 0 || stack[stack.length - 1] !== currentUrlRef.current) {
        // Double check that we don't push an ignored previous URL
        const prevPathname = currentUrlRef.current.split('?')[0];
        const isPrevIgnored = IGNORED_PATHS.some(path => prevPathname.endsWith(path) || prevPathname.includes(path));
        
        if (!isPrevIgnored) {
          stack.push(currentUrlRef.current);
          if (stack.length > MAX_STACK_SIZE) {
            stack.shift();
          }
          setStack(stack);
        }
      }
    }

    currentUrlRef.current = fullUrl;
  }, [pathname, searchParams]);

  const goBack = (fallbackUrl = '/') => {
    let stack = getStack();

    if (stack.length > 0) {
      const prevUrl = stack.pop();
      setStack(stack);
      isBackNavigatingRef.current = true;
      router.push(prevUrl);
    } else if (fallbackUrl) {
      isBackNavigatingRef.current = true;
      router.push(fallbackUrl);
    }
  };

  const getPreviousUrl = () => {
    const stack = getStack();
    return stack.length > 0 ? stack[stack.length - 1] : null;
  };

  const canGoBack = () => {
    return getStack().length > 0;
  };

  const clearHistory = () => {
    setStack([]);
  };

  return (
    <NavigationHistoryContext.Provider value={{ goBack, getPreviousUrl, canGoBack, clearHistory }}>
      {children}
    </NavigationHistoryContext.Provider>
  );
};

export const NavigationHistoryProvider = ({ children }) => {
  return (
    <Suspense fallback={null}>
      <NavigationHistoryInner>{children}</NavigationHistoryInner>
    </Suspense>
  );
};

export const useNavigationHistory = () => {
  const context = useContext(NavigationHistoryContext);
  if (!context) {
    throw new Error('useNavigationHistory must be used within a NavigationHistoryProvider');
  }
  return context;
};
