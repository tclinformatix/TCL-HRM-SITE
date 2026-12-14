'use client';

import { useEffect, useRef, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useReportWebVitals } from 'next/web-vitals';
import { perfMonitor } from '@/utils/perfMonitor';

function RoutePerfTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hasRecordedInitialRef = useRef(false);
  const lastPathnameRef = useRef(null);

  useReportWebVitals((metric) => {
    perfMonitor.recordWebVital(metric);
  });

  useEffect(() => {
    perfMonitor.attachToWindow();

    // Capture clicks on internal <a> links so timing starts BEFORE Next.js compiles/fetches the route
    const handleLinkClick = (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = event.target?.closest?.('a[href]');
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return;
      }

      try {
        const parsed = new URL(href, window.location.origin);
        if (parsed.origin !== window.location.origin) return;
        perfMonitor.markNavigationStart(`${parsed.pathname}${parsed.search}`, 'link-click');
      } catch {
        // Ignore malformed hrefs
      }
    };

    document.addEventListener('click', handleLinkClick, true);

    // Observe main-thread stalls (> 50ms)
    let longTaskObserver = null;
    if (typeof PerformanceObserver !== 'undefined') {
      try {
        const supported = PerformanceObserver.supportedEntryTypes || [];
        if (supported.includes('longtask')) {
          longTaskObserver = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              perfMonitor.recordLongTask(entry.duration);
            }
          });
          longTaskObserver.observe({ entryTypes: ['longtask'] });
        }
      } catch {
        // LongTask observer not supported in all browsers
      }
    }

    return () => {
      document.removeEventListener('click', handleLinkClick, true);
      longTaskObserver?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!pathname) return;

    const search = searchParams?.toString() || '';

    if (!hasRecordedInitialRef.current) {
      hasRecordedInitialRef.current = true;
      lastPathnameRef.current = pathname;
      perfMonitor.recordRouteCommit(pathname, search, { isInitial: true });
      return;
    }

    // Record a new page load whenever the route pathname changes
    // (query-param-only changes such as pagination/filtering stay on the same page)
    if (lastPathnameRef.current !== pathname) {
      lastPathnameRef.current = pathname;
      perfMonitor.recordRouteCommit(pathname, search, { isInitial: false });
    }
  }, [pathname, searchParams]);

  return null;
}

export default function PagePerfMonitor() {
  return (
    <Suspense fallback={null}>
      <RoutePerfTracker />
    </Suspense>
  );
}
