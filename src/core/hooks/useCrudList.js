'use client';

import { useMemo, useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useUrlFilter from './useUrlFilter';
import { useRecordActions } from './useRecordActions';
import { getDropdownConfig } from '../config/dropdownRegistry';
import { showToast, normalizeCompanies, normalizePaginatedResponse } from '../utils';

/**
 * Internal list-scoped company bootstrapper (inlined from retired legacy `useCompanyFilter`).
 * Reads `company` / `company_id` from URL, falls back to first company, and clears
 * dependent query params when the user explicitly switches companies.
 */
function useListCompanyContext(fetchFn, { urlKey = 'company' } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const list = await fetchFn();
        if (cancelled) return;

        const normalised = Array.isArray(list) ? list : [];
        setCompanies(normalised);

        const urlId = searchParams?.get?.(urlKey) || searchParams?.get?.('company_id');
        const urlIsValid = urlId && normalised.some((c) => String(c.id) === String(urlId));
        const resolved = urlIsValid
          ? String(urlId)
          : normalised.length > 0
          ? String(normalised[0].id)
          : '';

        if (resolved) {
          setCompanyId(resolved);
          if (!urlIsValid) {
            const params = new URLSearchParams(searchParams?.toString?.() || '');
            params.set(urlKey, resolved);
            router.replace(`${pathname}?${params.toString()}`);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error('[useCrudList] Failed to resolve company list:', err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCompanyChange = useCallback(
    (id) => {
      const raw = id && typeof id === 'object' ? (id.target?.value ?? id.value ?? id.id ?? '') : id;
      const resolved = raw ? String(raw) : '';
      setCompanyId(resolved);

      const params = new URLSearchParams();
      if (resolved) params.set(urlKey, resolved);
      router.replace(`${pathname}?${params.toString()}`);
    },
    [urlKey, pathname, router]
  );

  return { companies, companyId, loading, handleCompanyChange };
}

/**
 * Universal Hook for CRUD Listing Pages.
 *
 * Eliminates repetitive URL query param parsing, filter extraction, pagination math,
 * modal lifecycle management (delete confirm, record history, model history),
 * and TanStack Query wiring across all ERP listing pages.
 *
 * @param {object} config - Module configuration (e.g. RESIGNATION_CONFIG)
 * @param {object} api - Module API service (e.g. resignationApi)
 * @param {object} [options={}]
 * @param {number} [options.defaultPageSize=20]
 * @param {boolean} [options.requireCompany=true]
 * @param {Function} [options.recordLabel] - Function to extract human-readable record label (for history/delete)
 * @param {Function} [options.onDeleteSuccess] - Callback after successful deletion (defaults to refetch)
 * @param {object} [options.recordActions] - Optional custom recordActions override
 */
export function useCrudList(config, api, options = {}) {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const queryClient = useQueryClient();

  const defaultPageSize = options.defaultPageSize || config?.defaultPageSize || 20;
  const companyParamKey = options.companyParamKey || config?.companyParamKey || 'company_id';
  const rowKey = options.rowKey || config?.rowKey;
  const requireCompany =
    options.requireCompany !== undefined
      ? Boolean(options.requireCompany)
      : config?.requireCompany !== undefined
      ? Boolean(config.requireCompany)
      : true;

  // 0. Declarative Feature Permissions (List Page)
  const listActions = config?.listPermissions || config?.actions;
  const scopedConfig = useMemo(
    () =>
      config && listActions
        ? { ...config, scopedPermissions: listActions, actions: listActions }
        : config,
    [config, listActions]
  );
  const { loading: permissionsLoading, can: contextCan } = useFeaturePermissions(
    scopedConfig,
    listActions
  );
  const can = options.can || contextCan;

  // 1. Automatic Company Filter Context
  const {
    companies,
    companyId: company,
    loading: companyLoading,
    handleCompanyChange,
  } = useListCompanyContext(async () => {
    if (!requireCompany) return [];
    if (typeof api?.getUtils === 'function') {
      const res = await api.getUtils({ static: 'true' }).catch(() => null);
      return normalizeCompanies(res);
    }
    return [];
  });

  // 2. Standard URL State (Pagination & Search)
  const pageNo = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || String(defaultPageSize), 10);
  const searchText = searchParams.get('search') || '';

  // 3. Dynamic Filter Extraction (Auto-mapped from config.filterKeys + optional extraFilterKeys)
  const extraFilterKeys = useMemo(() => options.extraFilterKeys || [], [options.extraFilterKeys]);

  const filterValues = useMemo(() => {
    const filters = {};
    const keys = [...(config.filterKeys || []), ...extraFilterKeys];

    keys.forEach((key) => {
      const reg = getDropdownConfig(key);
      const queryKey = reg?.queryParamKey || key;
      const val = searchParams.get(queryKey) || searchParams.get(key);

      if (val !== undefined && val !== null && val !== '') {
        filters[queryKey] = val;
      }
    });

    return filters;
  }, [config.filterKeys, extraFilterKeys, searchParams]);

  // 4. TanStack Query with zero-flicker cached listing
  const {
    data: listData,
    isLoading: tableLoading,
    error: apiError,
    refetch,
  } = useQuery({
    queryKey: [config.queryKey, 'list', company, pageNo, pageSize, searchText, filterValues],
    queryFn: () => {
      const fetchParams = {
        ...(requireCompany && company ? { [companyParamKey]: company } : {}),
        page: pageNo,
        page_size: pageSize,
        search: searchText,
        ...filterValues,
      };
      return api.get(fetchParams);
    },
    enabled: requireCompany ? (Boolean(company) && !companyLoading) : !companyLoading,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });

  const normalizedPage = normalizePaginatedResponse(listData, { page: pageNo, pageSize });
  const records = normalizedPage.results;
  const totalRecords = normalizedPage.count;
  const totalPages = normalizedPage.totalPages;
  const currentPage = normalizedPage.currentPage;
  const previousPage = normalizedPage.previous;
  const nextPage = normalizedPage.next;

  const pagination = useMemo(
    () => ({
      // ERP Standard camelCase contract (consumed by SmartTableSection & PaginationBar)
      currentPage,
      totalPage: totalPages,
      previousPage,
      nextPage,
      totalRecords,

      // DRF snake_case mirror (for backward compatibility)
      count: totalRecords,
      total_pages: totalPages,
      current_page: currentPage,
      page_size: pageSize,
      previous: previousPage,
      next: nextPage,
      ...(listData?.totals !== undefined ? { totals: listData.totals } : {}),
    }),
    [currentPage, totalPages, previousPage, nextPage, totalRecords, pageSize, listData?.totals]
  );

  // 5. Filter & Pagination Handlers
  const handleFilterChange = useCallback(
    (key, value) => {
      const patch = {
        [key]: value || undefined,
        page: '1',
      };
      // Automatically clear downstream filters that declare optionalDependencies on this filter key
      [...(config.filterKeys || []), ...extraFilterKeys].forEach((fk) => {
        const reg = getDropdownConfig(fk);
        if (!reg?.optionalDependencies) return;
        const dependsOnKey = Object.values(reg.optionalDependencies).includes(key);
        if (dependsOnKey) {
          const childQueryKey = reg.queryParamKey || fk;
          patch[childQueryKey] = undefined;
          patch[fk] = undefined;
        }
      });
      patchUrl(patch);
    },
    [config.filterKeys, extraFilterKeys, patchUrl]
  );

  const handleResetFilters = useCallback(
    (overrides) => {
      const resetObj = {
        search: undefined,
        page: '1',
      };
      [...(config.filterKeys || []), ...extraFilterKeys].forEach((k) => {
        const reg = getDropdownConfig(k);
        const queryKey = reg?.queryParamKey || k;
        resetObj[queryKey] = undefined;
        resetObj[k] = undefined;
      });
      // Ignore DOM/React SyntheticEvents when wired directly to onClick={handleResetFilters}
      const isPlainOverrides =
        overrides &&
        typeof overrides === 'object' &&
        !('nativeEvent' in overrides) &&
        !('currentTarget' in overrides) &&
        !('preventDefault' in overrides);
      if (isPlainOverrides) {
        Object.assign(resetObj, overrides);
      }
      patchUrl(resetObj);
    },
    [config.filterKeys, extraFilterKeys, patchUrl]
  );

  const onPageChange = useCallback(
    (p) => {
      patchUrl({ page: String(p) });
    },
    [patchUrl]
  );

  const onPageSizeChange = useCallback(
    (size) => {
      patchUrl({
        page_size: String(size),
        page: '1',
      });
    },
    [patchUrl]
  );

  const onSearchChange = useCallback(
    (term) => {
      patchUrl({
        search: term || undefined,
        page: '1',
      });
    },
    [patchUrl]
  );

  // 6. Built-in Record Actions (Delete Modal, Record History Modal, Feature Model History Modal, View Nav)
  const defaultRecordActions = useRecordActions({
    modelName: config?.modelName || 'Record',
    basePath: config?.basePath,
    rowKey,
    selectedCompany: requireCompany ? company : undefined,
    urlCompanyKey: companyParamKey,
    deleteApiFn: api?.delete,
    historyApiFn: api?.getHistory,
    modelHistoryApiFn: api?.getModelHistory,
    recordLabel: options.recordLabel !== undefined ? options.recordLabel : config?.recordLabel,
    deleteMessage: options.deleteMessage || config?.deleteMessage,
    successMessage: options.successMessage || config?.successMessage,
    errorMessage: options.errorMessage || config?.errorMessage,
    onDeleteSuccess: (deletedRecord) => {
      const key = config?.queryKey || config?.featureName;
      if (key) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      if (typeof options.onDeleteSuccess === 'function') {
        return options.onDeleteSuccess(deletedRecord);
      }
      return refetch();
    },
  });

  const recordActions = options.recordActions || defaultRecordActions;

  // 7. Active & Total Filters Count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    Object.entries(filterValues).forEach(([_, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        count += 1;
      }
    });
    return count;
  }, [filterValues]);

  const isCompanyFilterVisible = requireCompany && companies && companies.length > 1;
  const companyCount = isCompanyFilterVisible ? 1 : 0;
  const totalFilterCount = companyCount + (config?.filterKeys?.length || 0) + (extraFilterKeys?.length || 0);

  // 8. Pre-packaged Prop Bundles for CrudFilterBar / CrudFilterPanel & SmartTableSection
  const filterProps = useMemo(
    () => ({
      config,
      company: requireCompany ? company : '',
      onCompanyChange: handleCompanyChange,
      companyOptions: requireCompany ? companies : [],
      filterValues,
      onFilterChange: handleFilterChange,
      onResetFilters: handleResetFilters,
      utilsApi: api?.getUtils,
      onOpenHistory: recordActions?.modelHistoryModal?.show,
      activeFilterCount,
      totalFilterCount,
    }),
    [config, requireCompany, company, handleCompanyChange, companies, filterValues, handleFilterChange, handleResetFilters, api, recordActions, activeFilterCount, totalFilterCount]
  );

  const getRowUrl = useCallback(
    (record) => {
      const rowId = (rowKey ? record?.[rowKey] : undefined) ?? record?.id ?? record?.pk;
      if (
        config?.hasDetailsPage === false ||
        config?.isNavigation === false ||
        !config?.basePath ||
        !rowId
      ) {
        return null;
      }
      const cleanBasePath = config.basePath.replace(/\/$/, '');
      const companyQuery = requireCompany && company ? `?${companyParamKey}=${company}` : '';
      return `${cleanBasePath}/${rowId}${companyQuery}`;
    },
    [rowKey, config?.hasDetailsPage, config?.isNavigation, config?.basePath, requireCompany, company, companyParamKey]
  );

  const getActions = useCallback(
    (keysOrActions = ['view', 'edit', 'history', 'delete'], overrides = {}) => {
      const handlers = {
        view: overrides.onView || overrides.view || recordActions?.handleView,
        edit: overrides.onEdit || overrides.edit,
        history: overrides.onHistory || overrides.history || recordActions?.recordHistoryModal?.show,
        delete: overrides.onDelete || overrides.delete || recordActions?.deleteConfirmModal?.show,
        clone: overrides.onClone || overrides.clone,
        ...overrides,
      };

      return keysOrActions.map((item) => {
        if (typeof item === 'string') {
          const fn = handlers[item] || handlers[`on${item.charAt(0).toUpperCase() + item.slice(1)}`];
          return { key: item, onClick: fn };
        }
        return item;
      });
    },
    [recordActions]
  );

  // Built-in Export Engine
  const [exportFormat, setExportFormat] = useState(null);

  const handleExport = useCallback(
    async (format) => {
      if (typeof options.onExport === 'function') {
        return options.onExport(format, {
          company,
          filterValues,
          searchText,
          api,
          setExportFormat,
        });
      }

      if (requireCompany && !company) {
        showToast('Please select a company to export reports.', 'warning');
        return;
      }

      setExportFormat(format);
      try {
        const params = {
          ...(requireCompany && company ? { [companyParamKey]: company } : {}),
          ...(filterValues || {}),
          search: searchText || '',
        };

        if (format === 'pdf') {
          if (typeof api?.exportPdf !== 'function') {
            throw new Error('PDF export is not supported for this module.');
          }
          await api.exportPdf(params);
        } else if (format === 'excel') {
          if (typeof api?.exportExcel !== 'function') {
            throw new Error('Excel export is not supported for this module.');
          }
          await api.exportExcel(params);
        } else {
          throw new Error(`Unsupported export format: ${format}`);
        }

        showToast(`Exported ${format.toUpperCase()} report successfully.`, 'success');
      } catch (err) {
        console.error('Failed to export report:', err);
        showToast(err.message || `Failed to export ${format.toUpperCase()} report.`, 'danger');
      } finally {
        setExportFormat(null);
      }
    },
    [options.onExport, requireCompany, company, filterValues, searchText, api]
  );

  const tableProps = useMemo(
    () => ({
      data: records,
      pagination,
      tableLoading,
      searchText,
      onSearchChange,
      pageSize,
      onPageSizeChange,
      onPageChange,
      company: requireCompany ? (company || '') : undefined,
      requireCompany,
      searchPlaceholder: config.search?.placeholder || 'Search records...',
      getRowUrl,
      actionHandlers: {
        view: recordActions?.handleView,
        history: recordActions?.recordHistoryModal?.show,
        delete: recordActions?.deleteConfirmModal?.show,
      },
    }),
    [records, pagination, tableLoading, searchText, onSearchChange, pageSize, onPageSizeChange, onPageChange, requireCompany, company, config.search, getRowUrl, recordActions]
  );

  return {
    // Raw States
    company,
    companies,
    companyLoading,
    records,
    rawData: listData,
    pagination,
    tableLoading,
    apiError,
    refetch,
    filterValues,
    activeFilters: filterValues,
    activeFilterCount,
    totalFilterCount,
    pageNo,
    pageSize,
    searchText,

    // Permissions
    can,
    permissionsLoading,
    canBulkUpload: Boolean(
      can?.bulkUploadExcel ||
      can?.bulkUploadCsv ||
      can?.bulkUploadJson ||
      can?.bulk_upload_excel ||
      can?.bulk_upload_csv ||
      can?.bulk_upload_json ||
      can?.bulkUpload
    ),

    // Export Engine
    exportFormat,
    handleExport,

    // Handlers & Navigation
    handleCompanyChange,
    handleFilterChange,
    handleResetFilters,
    onPageChange,
    onPageSizeChange,
    onSearchChange,
    getRowUrl,
    handleView: recordActions?.handleView,

    // Integrated Record Actions & Modals
    recordActions,
    getActions,
    onOpenHistory: recordActions?.modelHistoryModal?.show,
    onRowHistory: recordActions?.recordHistoryModal?.show,
    onDelete: recordActions?.deleteConfirmModal?.show,

    // Bundled props for zero boilerplate in JSX
    filterProps,
    tableProps,
    api,
    config: scopedConfig || config,
  };
}

export default useCrudList;
