// components/DynamicFaviconLoader.jsx
'use client';

import { useEffect } from 'react';
import { useUnifiedUserSimple } from '@/hooks/useUnifiedUserSimple';

const DynamicFaviconLoader = () => {
    const { data, computed, hasCompany } = useUnifiedUserSimple({
        updateBranding: true, // Enable automatic branding updates
        autoFetch: true
    });

    useEffect(() => {
        const updateFaviconLink = (rel, href) => {
            // Remove existing favicon with this rel
            const existingLink = document.querySelector(`link[rel="${rel}"]`);
            if (existingLink) {
                existingLink.href = href;
            } else {
                // Create new favicon link if it doesn't exist
                const link = document.createElement('link');
                link.rel = rel;
                link.href = href;
                document.head.appendChild(link);
            }
        };

        const updateFavicon = (faviconUrl) => {
            // Update various favicon formats
            updateFaviconLink('icon', faviconUrl);
            updateFaviconLink('shortcut icon', faviconUrl);
            updateFaviconLink('apple-touch-icon', faviconUrl);

            // Update any existing favicon links
            const existingFavicons = document.querySelectorAll('link[rel*="icon"]');
            existingFavicons.forEach(link => {
                if (link.getAttribute('rel').includes('icon')) {
                    link.href = faviconUrl;
                }
            });
        };

        // This effect will run when unified data is available
        if (data && computed) {
            // Update document title
            if (computed.page_title) {
                document.title = computed.page_title;
            }

            // Update favicon - try favicon_url first, then logo_url as fallback
            const faviconToUse = computed.favicon_url || computed.logo_url;
            if (hasCompany && faviconToUse) {
                updateFavicon(faviconToUse);
            }
        }
    }, [data, computed, hasCompany]);

    return null; // This component doesn't render anything
};

export default DynamicFaviconLoader;