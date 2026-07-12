'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

/**
 * useCompanyFilter
 *
 * Encapsulates the URL-driven "get companies → auto-select first → sync URL"
 * pattern that is repeated across every ERP / project page.
 *
 * ─── Parameters ────────────────────────────────────────────────────────────
 * @param {() => Promise<Array>} fetchFn
 *   Async function that resolves to an array of company objects
 *   ({ id, company_name, ... }).  Called once on mount.
 *
 * @param {object}   [options]
 * @param {string}   [options.urlKey='company']
 *   The URL search-param key used to store/read the selected company id.
 * @param {Function} [options.onCompanySelected]
 *   Callback fired whenever a company becomes active (initial load OR user
 *   change).  Receives the resolved company id as a string.
 * @param {Function} [options.onError]
 *   Called with an Error when fetchFn rejects.  Defaults to console.error.
 *
 * ─── Returns ───────────────────────────────────────────────────────────────
 * @returns {{
 *   companies:           Array,        // raw list returned by fetchFn
 *   companyId:           string,       // active company id  ('' if none)
 *   selectedCompany:     object|null,  // full object for companyId
 *   loading:             boolean,      // true while fetchFn is in-flight
 *   handleCompanyChange: Function,     // (id: string) => void
 * }}
 *
 * ─── Example ───────────────────────────────────────────────────────────────
 *  const { companies, companyId, selectedCompany, loading, handleCompanyChange } =
 *    useCompanyFilter(
 *      () => myApi.getUtils().then(r => r.companies),
 *      { onCompanySelected: (id) => fetchPageData(id) }
 *    );
 */
const useCompanyFilter = (fetchFn, options = {}) => {
    const {
        urlKey            = 'company',
        onCompanySelected = null,
        onError           = null,
    } = options;

    const router       = useRouter();
    const pathname     = usePathname();
    const searchParams = useSearchParams();

    const [companies, setCompanies] = useState([]);
    const [companyId, setCompanyId] = useState('');
    const [loading,   setLoading]   = useState(true);

    // ── Bootstrap: fetch list, resolve initial company from URL ──────────────
    useEffect(() => {
        let cancelled = false;

        (async () => {
            setLoading(true);
            try {
                const list = await fetchFn();
                if (cancelled) return;

                const normalised = Array.isArray(list) ? list : [];
                setCompanies(normalised);

                // URL is source of truth; fall back to first company when absent/invalid
                const urlId      = searchParams.get(urlKey) || searchParams.get('company_id');
                const urlIsValid = urlId && normalised.some(c => String(c.id) === String(urlId));
                const resolved   = urlIsValid
                    ? String(urlId)
                    : normalised.length > 0
                        ? String(normalised[0].id)
                        : '';

                if (resolved) {
                    setCompanyId(resolved);

                    // Push the auto-selected id into the URL so it is bookmarkable
                    if (!urlIsValid) {
                        const params = new URLSearchParams(searchParams.toString());
                        params.set(urlKey, resolved);
                        router.replace(`${pathname}?${params.toString()}`);
                    }

                    onCompanySelected?.(resolved);
                }
            } catch (err) {
                if (!cancelled) {
                    onError ? onError(err) : console.error('[useCompanyFilter]', err);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── User-triggered change ────────────────────────────────────────────────
    const handleCompanyChange = useCallback((id) => {
        const resolved = id ? String(id) : '';
        setCompanyId(resolved);

        // Replace URL (clear unrelated params so dependent filters reset cleanly)
        const params = new URLSearchParams();
        if (resolved) params.set(urlKey, resolved);
        router.replace(`${pathname}?${params.toString()}`);

        onCompanySelected?.(resolved);
    }, [urlKey, pathname, router, onCompanySelected]);

    // ── Derived ──────────────────────────────────────────────────────────────
    const selectedCompany = companies.find(c => String(c.id) === companyId) ?? null;

    return {
 companies,
companyId,
selectedCompany,
loading,
handleCompanyChange 
};
};

export default useCompanyFilter;
