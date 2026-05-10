// components/DynamicFaviconLoader.jsx
'use client';

import { useEffect } from 'react';
import { useBranding } from '@/context/BrandingContext';

const DynamicFaviconLoader = () => {
    const { company, isAuthenticated } = useBranding();

    useEffect(() => {
        if (!isAuthenticated || !company) return;

        const updateFaviconLink = (rel, href) => {
            const existingLink = document.querySelector(`link[rel="${rel}"]`);
            if (existingLink) {
                existingLink.href = href;
            } else {
                const link = document.createElement('link');
                link.rel = rel;
                link.href = href;
                document.head.appendChild(link);
            }
        };

        const updateFavicon = (faviconUrl) => {
            updateFaviconLink('icon', faviconUrl);
            updateFaviconLink('shortcut icon', faviconUrl);
            updateFaviconLink('apple-touch-icon', faviconUrl);

            const existingFavicons = document.querySelectorAll('link[rel*="icon"]');
            existingFavicons.forEach(link => {
                if (link.getAttribute('rel').includes('icon')) {
                    link.href = faviconUrl;
                }
            });
        };

        // Update favicon - try favicon first, then logo as fallback
        const faviconToUse = company.favicon || company.logo;
        if (faviconToUse) {
            updateFavicon(faviconToUse);
        }
    }, [company, isAuthenticated]);

    return null;
};

export default DynamicFaviconLoader;