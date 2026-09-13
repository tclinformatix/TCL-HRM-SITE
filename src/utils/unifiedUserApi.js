// utils/unifiedUserApi.js
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

class UnifiedUserAPI {
    constructor() {
        this.cachedData = null;
        this.cacheTimestamp = null;
        this.cacheExpiry = 5 * 60 * 1000; // 5 minutes
    }

    /**
     * Get default/fallback data structure for unauthenticated users
     */
    getDefaultData() {
        return {
            computed: {
                // Company branding defaults
                company_name: 'NEXORA',
                company_short_name: 'NEXORA',

                // Logo URLs with fallbacks
                logo_url: null,
                big_logo_url: null,
                small_logo_url: null,
                favicon_url: null,

                // User display information
                display_name: 'Guest User',
                profile_image_url: null,
                designation_title: null,

                // Page title
                page_title: 'NEXORA',

                // Company status
                has_company: false,
                company_status: 'Unknown'
            },
            is_authenticated: false
        };
    }

    /**
     * Get unified user and company data
     * @param {boolean} forceRefresh - Force refresh cache
     * @returns {Promise<Object>} Combined user and company data
     */
    async getUserWithCompanyDetails(forceRefresh = false) {
        // Check cache first
        if (!forceRefresh && this.cachedData && this.isCacheValid()) {
            return this.cachedData;
        }

        try {
            const token = secureTokenManager.getToken('access_token');

            if (!token) {
                // Return default data structure for unauthenticated users
                const defaultData = this.getDefaultData();
                this.cachedData = defaultData;
                this.cacheTimestamp = Date.now();
                return defaultData;
            }

            // Fetch user details
            const userResponse = await fetch(`${BaseURL}/api/auth/get-user-details/`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!userResponse.ok) {
                // If token is invalid, clear it and return default data
                secureTokenManager.removeToken('access_token');
                const defaultData = this.getDefaultData();
                this.cachedData = defaultData;
                this.cacheTimestamp = Date.now();
                return defaultData;
            }

            const userData = await userResponse.json();

            // If user has a company, fetch complete company details
            let companyDetails = null;
            if (userData.employee_company) {
                try {
                    const companyResponse = await fetch(`${BaseURL}/api/business_company/company/${userData.employee_company}/fetch-company/`, {
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    if (companyResponse.ok) {
                        companyDetails = await companyResponse.json();
                    }
                } catch (error) {
                    // console.warn('Failed to fetch company details:', error);
                }
            }

            // Combine and enhance the data
            const unifiedData = {
                ...userData,
                employee_company_details: companyDetails,
                is_authenticated: true,
                computed: {
                    // Company branding
                    company_name: companyDetails?.name || userData.employee_company?.name || 'NEXORA',
                    company_short_name: companyDetails?.short_name || userData.employee_company?.short_name || 'NEXORA',

                    // Logo URLs with fallbacks
                    logo_url: this.getLogoUrl(companyDetails, 'logo'),
                    big_logo_url: this.getLogoUrl(companyDetails, 'big_logo'),
                    small_logo_url: this.getLogoUrl(companyDetails, 'small_logo'),
                    favicon_url: this.getFaviconUrl(companyDetails),

                    // User display information
                    display_name: userData.employee_full_name || userData.employee_first_name + ' ' + userData.employee_last_name || userData.username || 'User',
                    profile_image_url: userData.employee_photo || null,
                    designation_title: userData.employee_designation?.title || null,

                    // Page title
                    page_title: companyDetails?.name ? `${companyDetails.name} - NEXORA` : 'NEXORA',

                    // Company status
                    has_company: !!companyDetails,
                    company_status: companyDetails?.status || 'Unknown'
                }
            };

            // Cache the result
            this.cachedData = unifiedData;
            this.cacheTimestamp = Date.now();

            return unifiedData;

        } catch (error) {
            // console.error('Error fetching unified user data:', error);

            // Return default data structure on error to prevent app crashes
            const defaultData = this.getDefaultData();
            this.cachedData = defaultData;
            this.cacheTimestamp = Date.now();
            return defaultData;
        }
    }

    /**
     * Get logo URL with fallbacks
     */
    getLogoUrl(companyDetails, logoType = 'logo') {
        if (!companyDetails) return null;

        const logoMap = {
            'logo': companyDetails.logo_url,
            'big_logo': companyDetails.big_logo_url,
            'small_logo': companyDetails.small_logo_url
        };

        return logoMap[logoType] || companyDetails.logo_url || null;
    }

    /**
     * Get favicon URL with fallback
     */
    getFaviconUrl(companyDetails) {
        // Use favicon_url first, then fallback to logo_url, then null
        return companyDetails?.favicon_url || companyDetails?.logo_url || null;
    }

    /**
     * Check if cache is still valid
     */
    isCacheValid() {
        if (!this.cacheTimestamp) return false;
        return (Date.now() - this.cacheTimestamp) < this.cacheExpiry;
    }

    /**
     * Clear cache
     */
    clearCache() {
        this.cachedData = null;
        this.cacheTimestamp = null;
    }

    /**
     * Update company branding in DOM
     */
    updatePageBranding(unifiedData) {
        // Guard against null/undefined unifiedData
        if (!unifiedData || !unifiedData.computed) {
            // console.warn('Cannot update page branding: invalid data structure');
            return;
        }

        const computed = unifiedData.computed;

        // Update page title (disabled to allow dynamic page-specific titles)
        // if (computed.page_title) {
        //     document.title = computed.page_title;
        // }

        // Update favicon
        if (computed.favicon_url) {
            this.updateFavicon(computed.favicon_url);
        }
    }

    /**
     * Update favicon
     */
    updateFavicon(faviconUrl) {
        // Update various favicon formats
        this.updateFaviconLink('icon', faviconUrl);
        this.updateFaviconLink('shortcut icon', faviconUrl);
        this.updateFaviconLink('apple-touch-icon', faviconUrl);

        // Update any existing favicon links
        const existingFavicons = document.querySelectorAll('link[rel*="icon"]');
        existingFavicons.forEach(link => {
            if (link.getAttribute('rel').includes('icon')) {
                link.href = faviconUrl;
            }
        });
    }

    /**
     * Update specific favicon link
     */
    updateFaviconLink(rel, href) {
        const existingLink = document.querySelector(`link[rel="${rel}"]`);
        if (existingLink) {
            existingLink.href = href;
        } else {
            const link = document.createElement('link');
            link.rel = rel;
            link.href = href;
            document.head.appendChild(link);
        }
    }

    /**
     * Get cached data if available
     */
    getCachedData() {
        if (this.isCacheValid()) {
            return this.cachedData;
        }
        return null;
    }
}

// Create singleton instance
const unifiedUserAPI = new UnifiedUserAPI();

export default unifiedUserAPI;