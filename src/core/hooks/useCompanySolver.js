'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import useUrlFilter from './useUrlFilter';
import { normalizeCompanies } from '../utils/normalizeErpData';

/**
 * Resolves the active company ID from an explicit prop, URL params, or a company list.
 */
function resolveCompanyIdFromList(
  list,
  currentId,
  { propCompanyId, urlId, autoSelectSingle, autoSelectFirst }
) {
  if (propCompanyId !== undefined && propCompanyId !== null && propCompanyId !== '') {
    return String(propCompanyId);
  }

  if (!Array.isArray(list) || list.length === 0) {
    return currentId || (urlId ? String(urlId) : '');
  }

  const hasInList = (candidate) =>
    Boolean(candidate) && list.some((c) => String(c.id) === String(candidate));

  if (hasInList(currentId)) {
    return String(currentId);
  }

  if (hasInList(urlId)) {
    return String(urlId);
  }

  if (autoSelectFirst && list[0]?.id !== undefined && list[0]?.id !== null) {
    return String(list[0].id);
  }

  if (
    autoSelectSingle &&
    list.length === 1 &&
    list[0]?.id !== undefined &&
    list[0]?.id !== null
  ) {
    return String(list[0].id);
  }

  return '';
}

/**
 * useCompanySolver
 *
 * Universal enterprise hook to resolve and auto-select company context across
 * listing pages, settings pages, create/edit modals, and details views.
 *
 * Provides a single source of truth:
 * - Reads company from props, URL search parameters (`company` or `company_id`), or utils API.
 * - Auto-selects when only 1 company exists (`autoSelectSingle`) or the first company (`autoSelectFirst`).
 * - Optionally syncs resolved & user-selected company IDs to the URL (`syncUrl`).
 * - Enforces string type for company ID (zero numeric typecasting).
 * - Seamlessly syncs with React Hook Form's `setValue` if provided.
 *
 * @param {Function|object} arg1 - `utilsApi` function OR options object
 * @param {object} [arg2={}] - Options object if first argument was `utilsApi`
 * @param {Function} [options.utilsApi] - API utils function (e.g. `api.getUtils`)
 * @param {Array} [options.companies] - Pre-supplied company list (skips internal fetch)
 * @param {string|number} [options.companyId] - Preselected or prop company ID
 * @param {Function} [options.setValue] - Optional React Hook Form `setValue` function
 * @param {string} [options.name='company'] - React Hook Form field name
 * @param {string} [options.urlKey='company'] - URL query param key to inspect & sync
 * @param {boolean} [options.autoSelectSingle=true] - Auto-select if only 1 company exists
 * @param {boolean} [options.autoSelectFirst=false] - Auto-select first company when URL has no valid company
 * @param {boolean} [options.syncUrl=false] - Sync resolved & changed company ID to URL search params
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
    autoSelectFirst = false,
    syncUrl = false,
    enabled = true,
    onCompanySelected,
  } = options;

  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const userChangedRef = useRef(false);
  const utilsApiRef = useRef(utilsApi);
  utilsApiRef.current = utilsApi;
  const hasUtilsApi = typeof utilsApi === 'function';
  const hasPropCompanies = Array.isArray(propCompanies);
  const hasFetchedRef = useRef(false);

  const readUrlId = useCallback(
    () => searchParams?.get?.(urlKey) || searchParams?.get?.('company_id') || '',
    [searchParams, urlKey]
  );

  const syncCompanyToUrl = useCallback(
    (resolvedId) => {
      if (!syncUrl) return;
      const legacyKeys = urlKey === 'company' ? ['company_id'] : [];
      patchUrl({ [urlKey]: resolvedId || '' }, legacyKeys);
    },
    [syncUrl, urlKey, patchUrl]
  );

  // 1. Local state
  const [companies, setCompanies] = useState(() =>
    propCompanies ? normalizeCompanies(propCompanies) : []
  );
  const [companyId, setCompanyId] = useState(() =>
    resolveCompanyIdFromList(propCompanies ? normalizeCompanies(propCompanies) : [], '', {
      propCompanyId,
      urlId: searchParams?.get?.(urlKey) || searchParams?.get?.('company_id') || '',
      autoSelectSingle,
      autoSelectFirst,
    })
  );
  const [loading, setLoading] = useState(false);
  const companyIdRef = useRef(companyId);
  companyIdRef.current = companyId;

  // Sync prop companies if provided externally
  useEffect(() => {
    if (Array.isArray(propCompanies)) {
      setCompanies(normalizeCompanies(propCompanies));
    }
  }, [propCompanies]);

  // Sync prop companyId if passed or changed
  useEffect(() => {
    if (propCompanyId !== undefined && propCompanyId !== null && propCompanyId !== '') {
      setCompanyId(String(propCompanyId));
    }
  }, [propCompanyId]);

  // 2. Resolve from propCompanies OR autonomously fetch from utilsApi once per enabled cycle.
  // Keeping `utilsApi` in a ref prevents inline arrow callers (`utilsApi: () => api.getUtils()`)
  // from triggering an infinite refetch loop on every render.
  const applyResolvedFromList = useCallback(
    (list) => {
      if (list.length === 0 || userChangedRef.current) return;

      const urlId = readUrlId();
      const nextId = resolveCompanyIdFromList(list, companyIdRef.current, {
        propCompanyId,
        urlId,
        autoSelectSingle,
        autoSelectFirst,
      });

      if (nextId !== companyIdRef.current) {
        setCompanyId(nextId);
      }

      if (
        syncUrl &&
        nextId &&
        (nextId !== String(urlId || '') ||
          (urlKey === 'company' && Boolean(searchParams?.get?.('company_id'))))
      ) {
        syncCompanyToUrl(nextId);
      }
    },
    [
      readUrlId,
      propCompanyId,
      autoSelectSingle,
      autoSelectFirst,
      syncUrl,
      urlKey,
      searchParams,
      syncCompanyToUrl,
    ]
  );

  // A. Re-apply resolution when pre-supplied companies or URL/prop constraints change
  useEffect(() => {
    if (!enabled) return;
    if (hasPropCompanies) {
      applyResolvedFromList(normalizeCompanies(propCompanies));
      return;
    }
    if (companies.length > 0) {
      applyResolvedFromList(companies);
    }
  }, [enabled, hasPropCompanies, propCompanies, companies, applyResolvedFromList]);

  // B. Autonomous fetch from utilsApi (runs once per enabled cycle, even for inline arrows)
  useEffect(() => {
    if (!enabled || hasPropCompanies || !hasUtilsApi) {
      hasFetchedRef.current = false;
      return undefined;
    }
    if (hasFetchedRef.current) return undefined;
    hasFetchedRef.current = true;

    let cancelled = false;
    setLoading(true);

    Promise.resolve(utilsApiRef.current({ static: 'true' }))
      .then((res) => {
        if (cancelled) return;
        const list = normalizeCompanies(res);
        setCompanies(list);
        applyResolvedFromList(list);
      })
      .catch((err) => {
        if (!cancelled) {
          hasFetchedRef.current = false;
          console.error('[useCompanySolver] Failed to fetch company utils:', err);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      // Allow re-fetch if StrictMode double-invokes cleanup before settling
      if (companies.length === 0) hasFetchedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, hasPropCompanies, hasUtilsApi]);

  // 3. React Hook Form synchronization & callback
  const prevSyncedId = useRef(null);
  useEffect(() => {
    if (companyId && companyId !== prevSyncedId.current) {
      prevSyncedId.current = companyId;
      if (typeof setValue === 'function') {
        setValue(name, companyId, { shouldValidate: false, shouldDirty: false });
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

      userChangedRef.current = true;
      prevSyncedId.current = resolved || null;
      setCompanyId(resolved);

      if (typeof setValue === 'function') {
        setValue(name, resolved, { shouldValidate: true, shouldDirty: true });
      }
      syncCompanyToUrl(resolved);
      onCompanySelected?.(resolved);
    },
    [setValue, name, syncCompanyToUrl, onCompanySelected]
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
