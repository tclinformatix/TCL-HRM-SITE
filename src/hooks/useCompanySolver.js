'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';

/**
 * useCompanySolver
 *
 * Universal enterprise hook to resolve and auto-select company context across
 * listing pages, create/edit modals, and details views.
 *
 * Provides a single source of truth:
 * - Reads company from props, URL search parameters (`company` or `company_id`), or utils API.
 * - Auto-selects company if only 1 company is available.
 * - Enforces string type for company ID (zero numeric typecasting).
 * - Seamlessly syncs with React Hook Form's `setValue` if provided.
 *
 * @param {Function|object} arg1 - `utilsApi` function OR options object
 * @param {object} [arg2={}] - Options object if first argument was `utilsApi`
 * @param {Function} [options.utilsApi] - API utils function (e.g. `api.getUtils`)
 * @param {Array} [options.companies] - Pre-supplied company list
 * @param {string|number} [options.companyId] - Preselected or prop company ID
 * @param {Function} [options.setValue] - Optional React Hook Form `setValue` function
 * @param {string} [options.name='company'] - React Hook Form field name
 * @param {string} [options.urlKey='company'] - URL query param key to inspect
 * @param {boolean} [options.autoSelectSingle=true] - Auto-select if only 1 company exists
 * @param {boolean} [options.enabled=true] - Whether solver is active (e.g. pass `show` for modals)
 * @param {Function} [options.onCompanySelected] - Callback when company is selected
 * @returns {{
 *   companies: Array,
 *   companyId: string,
 *   selectedCompany: object|null,
 *   loading: boolean,
 *   setCompanyId: Function,
 *   handleCompanyChange: Function,
 * }}
 */
export function useCompanySolver(arg1, arg2 = {}) {
  const options = typeof arg1 === 'function' ? { utilsApi: arg1, ...arg2 } : (arg1 || {});

  const {
    utilsApi,
    companies: propCompanies,
    companyId: propCompanyId,
    setValue,
    name = 'company',
    urlKey = 'company',
    autoSelectSingle = true,
    enabled = true,
    onCompanySelected,
  } = options;

  const searchParams = useSearchParams();

  // 1. Local state
  const [companies, setCompanies] = useState(() => (Array.isArray(propCompanies) ? propCompanies : []));
  const [companyId, setCompanyId] = useState(() => {
    if (propCompanyId !== undefined && propCompanyId !== null && propCompanyId !== '') {
      return String(propCompanyId);
    }
    const urlId = searchParams?.get(urlKey) || searchParams?.get('company_id');
    if (urlId) return String(urlId);
    if (autoSelectSingle && Array.isArray(propCompanies) && propCompanies.length === 1 && propCompanies[0]?.id) {
      return String(propCompanies[0].id);
    }
    return '';
  });
  const [loading, setLoading] = useState(false);

  // Sync prop companies if provided externally
  useEffect(() => {
    if (Array.isArray(propCompanies)) {
      setCompanies(propCompanies);
    }
  }, [propCompanies]);

  // Sync prop companyId if passed or changed
  useEffect(() => {
    if (propCompanyId !== undefined && propCompanyId !== null && propCompanyId !== '') {
      setCompanyId(String(propCompanyId));
    }
  }, [propCompanyId]);

  // 2. Fetch companies from utilsApi if not provided externally
  useEffect(() => {
    if (!enabled) return;

    // If companies were passed via props, use them
    if (Array.isArray(propCompanies) && propCompanies.length > 0) {
      if (!companyId && autoSelectSingle && propCompanies.length === 1 && propCompanies[0]?.id) {
        const singleId = String(propCompanies[0].id);
        setCompanyId(singleId);
      }
      return;
    }

    // If utilsApi is available, fetch companies
    if (typeof utilsApi === 'function') {
      let cancelled = false;
      setLoading(true);

      Promise.resolve(utilsApi({ static: 'true' }))
        .then((res) => {
          if (cancelled) return;
          const raw = res?.companies || res?.data?.companies || (Array.isArray(res) ? res : []);
          const list = Array.isArray(raw) ? raw : [];
          setCompanies(list);

          // Auto-selection logic
          setCompanyId((currentId) => {
            if (currentId) return currentId;

            const urlId = searchParams?.get(urlKey) || searchParams?.get('company_id');
            const urlMatch = urlId && list.some((c) => String(c.id) === String(urlId));
            if (urlMatch) return String(urlId);

            if (autoSelectSingle && list.length === 1 && list[0]?.id) {
              return String(list[0].id);
            }

            return '';
          });
        })
        .catch((err) => {
          console.error('[useCompanySolver] Failed to fetch company utils:', err);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }
  }, [enabled, utilsApi, propCompanies, searchParams, urlKey, autoSelectSingle]);

  // 3. React Hook Form synchronization & callback
  const prevSyncedId = useRef(null);
  useEffect(() => {
    if (companyId && companyId !== prevSyncedId.current) {
      prevSyncedId.current = companyId;
      if (typeof setValue === 'function') {
        setValue(name, companyId, { shouldValidate: true, shouldDirty: false });
      }
      onCompanySelected?.(companyId);
    }
  }, [companyId, setValue, name, onCompanySelected]);

  // 4. Change handler
  const handleCompanyChange = useCallback(
    (newCompany) => {
      const resolved =
        typeof newCompany === 'object' && newCompany !== null
          ? String(newCompany.target?.value ?? newCompany.value ?? newCompany.id ?? '')
          : newCompany !== undefined && newCompany !== null
          ? String(newCompany)
          : '';

      setCompanyId(resolved);
      if (typeof setValue === 'function') {
        setValue(name, resolved, { shouldValidate: true, shouldDirty: true });
      }
      onCompanySelected?.(resolved);
    },
    [setValue, name, onCompanySelected]
  );

  // 5. Selected company object
  const selectedCompany = useMemo(() => {
    if (!companyId) return null;
    return companies.find((c) => String(c.id) === companyId) || null;
  }, [companies, companyId]);

  return {
    companies,
    companyId,
    selectedCompany,
    loading,
    setCompanyId,
    handleCompanyChange,
  };
}

export default useCompanySolver;
