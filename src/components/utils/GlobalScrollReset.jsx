'use client';

import { useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function GlobalScrollResetInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    const scrollToTop = () => {
      if (typeof window === 'undefined') return;

      if (window.location.hash) {
        const id = window.location.hash.replace('#', '');
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView();
          return;
        }
      }

      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'instant'
      });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;

      const pageContent = document.querySelector('.page-content');
      if (pageContent) {
        pageContent.scrollTop = 0;
      }
    };

    scrollToTop();

    const rafId = requestAnimationFrame(() => {
      scrollToTop();
    });

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [pathname, searchParams]);

  return null;
}

export default function GlobalScrollReset() {
  return (
    <Suspense fallback={null}>
      <GlobalScrollResetInner />
    </Suspense>
  );
}
