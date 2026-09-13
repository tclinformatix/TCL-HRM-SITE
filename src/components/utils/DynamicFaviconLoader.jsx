// components/DynamicFaviconLoader.jsx
'use client';

import { useEffect } from 'react';
import { useBranding } from '@/context/BrandingContext';
import BaseURL from '@/components/utils/BaseURL';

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
        let faviconToUse = company.favicon || company.logo;
        if (faviconToUse) {
            if (typeof faviconToUse === 'string' && !faviconToUse.startsWith('http://') && !faviconToUse.startsWith('https://') && !faviconToUse.startsWith('data:')) {
                const baseUrlClean = BaseURL.endsWith('/') ? BaseURL.slice(0, -1) : BaseURL;
                const pathClean = faviconToUse.startsWith('/') ? faviconToUse : '/' + faviconToUse;
                faviconToUse = `${baseUrlClean}${pathClean}`;
            }

            // Verify if the image exists and is valid before applying it
            const img = new window.Image();
            img.onload = () => {
                updateFavicon(faviconToUse);
            };
            img.onerror = () => {
                updateFavicon('/favicon.ico');
            };
            img.src = faviconToUse;
        } else {
            updateFavicon('/favicon.ico');
        }
    }, [company, isAuthenticated]);

    return null;
};

export default DynamicFaviconLoader;