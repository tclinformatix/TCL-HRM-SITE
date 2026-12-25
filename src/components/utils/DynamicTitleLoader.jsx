'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

let menuHelpersPromise = null;
const loadMenuHelpers = () => {
  if (!menuHelpersPromise) {
    menuHelpersPromise = Promise.all([
      import('@/assets/data/menu-items'),
      import('@/helpers/Menu'),
    ]).then(([menuMod, helpersMod]) => ({
      menuItems: menuMod.MENU_ITEMS,
      findByExactUrl: helpersMod.findMenuItemByExactURL,
    }));
  }
  return menuHelpersPromise;
};

const getTitleFromPathname = (pathname) => {
  if (!pathname || pathname === '/') return '';
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return '';
  
  const lastSegment = segments[segments.length - 1];
  let displaySegment = lastSegment;
  if (/^\d+$/.test(lastSegment) || /^[a-f0-9-]{36}$/i.test(lastSegment)) {
    if (segments.length > 1) {
      displaySegment = segments[segments.length - 2];
    }
  }
  
  return displaySegment
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const DynamicTitleLoader = () => {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const targetEl = document.head || document.querySelector('head');
    if (!targetEl) return;

    let cancelled = false;
    let resolvedMenuTitle = null;

    const computeExpectedTitle = () => {
      if (window.__customTitle) {
        return window.__customTitle;
      }
      if (!pathname) return 'NEXORA';
      const titleStr = resolvedMenuTitle ?? getTitleFromPathname(pathname);
      return titleStr ? `NEXORA | ${titleStr}` : 'NEXORA';
    };

    const enforceTitle = () => {
      const expected = computeExpectedTitle();

      const titleEls = document.querySelectorAll('head title');
      let needsEnforce = false;
      if (titleEls.length !== 1 || titleEls[0].textContent !== expected) {
        needsEnforce = true;
      }

      if (needsEnforce) {
        observer.disconnect();
        if (titleEls.length > 0) {
          titleEls[0].textContent = expected;
          for (let i = 1; i < titleEls.length; i++) {
            titleEls[i].remove();
          }
        } else {
          const newTitle = document.createElement('title');
          newTitle.textContent = expected;
          document.head.appendChild(newTitle);
        }
        observer.observe(targetEl, { childList: true, characterData: true, subtree: true });
      }
    };

    const observer = new MutationObserver(enforceTitle);
    observer.observe(targetEl, { childList: true, characterData: true, subtree: true });

    // Initial synchronous title enforcement before menu catalog finishes loading.
    enforceTitle();

    if (pathname && !pathname.startsWith('/auth/') && !window.__customTitle) {
      loadMenuHelpers()
        .then(({ menuItems, findByExactUrl }) => {
          if (cancelled) return;
          const matchedItem = findByExactUrl(menuItems, pathname);
          if (matchedItem?.label) {
            resolvedMenuTitle = matchedItem.label;
            enforceTitle();
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [pathname]);

  return null;
};

export default DynamicTitleLoader;
