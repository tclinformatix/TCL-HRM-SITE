'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { MENU_ITEMS } from '@/assets/data/menu-items';

const findMenuItemByUrl = (items, pathname) => {
  if (!items) return null;
  for (const item of items) {
    if (item.url === pathname) {
      return item;
    }
    if (item.children) {
      const found = findMenuItemByUrl(item.children, pathname);
      if (found) return found;
    }
  }
  return null;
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

    const enforceTitle = () => {
      let expected = 'NEXORA';
      
      if (window.__customTitle) {
        expected = window.__customTitle;
      } else if (pathname) {
        const matchedItem = findMenuItemByUrl(MENU_ITEMS, pathname);
        let titleStr = '';
        if (matchedItem) {
          titleStr = matchedItem.label;
        } else {
          titleStr = getTitleFromPathname(pathname);
        }
        expected = titleStr ? `NEXORA | ${titleStr}` : 'NEXORA';
      }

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

    // Initial check
    enforceTitle();

    return () => {
      observer.disconnect();
    };
  }, [pathname]);

  return null;
};

export default DynamicTitleLoader;
