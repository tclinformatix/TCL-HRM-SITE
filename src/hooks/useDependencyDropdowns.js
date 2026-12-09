'use client';

// @deprecated planning-forecasting internal only. New modules must use @/core (useCrudList, GlobalDropdown, useUrlFilter).

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import useUrlFilter from '@/hooks/useUrlFilter';

/**
 * Transforms items to standard option objects { value, label } if mapping keys are provided.
 */
const mapToOptions = (items, valueKey, labelKey) => {
    if (!Array.isArray(items)) return [];
    return items.map((item) => {
        let label = '';
        if (typeof labelKey === 'function') {
            label = labelKey(item);
        } else if (labelKey) {
            label = item[labelKey];
        } else {
            label = item?.label ?? item?.name ?? '';
        }

        let value = '';
        if (typeof valueKey === 'function') {
            value = valueKey(item);
        } else if (valueKey) {
            value = item[valueKey];
        } else {
            value = item?.value ?? item?.id ?? '';
        }

        return {
            ...item,
            value: String(value ?? ''),
            label: String(label ?? ''),
        };
    });
};

/**
 * Extracts raw items from API response, supporting results wrapper, flat arrays, and key-value dictionaries.
 */
const getRawItems = (data) => {
    if (!data) return [];
    if (data.results) return data.results;
    if (Array.isArray(data)) return data;
    if (typeof data === 'object') {
        return Object.entries(data).map(([k, v]) => ({
            id: k,
            name: v
        }));
    }
    return [];
};

const isStaticFieldConf = (fieldConf) => {
    return !fieldConf || !fieldConf.apiKey || fieldConf.apiKey === 'static' || Boolean(fieldConf.isStatic);
};

// `apiKey: 'static'` still fetches (utils `?static=true`); only `isStatic` fields carry local options.
const shouldFetchField = (fieldConf) => {
    return Boolean(fieldConf && fieldConf.apiKey && !fieldConf.isStatic);
};

/**
 * A declarative hook for handling cascading/dependent dropdown selections,
 * server-side searching/pagination, and standard page filter states (search, page, page_size).
 *
 * @param {Function} apiFn - The API utility function (e.g. projectApi.getUtils)
 * @param {Object} config - The dependency configuration for all fields.
 * @param {Object} [options={}] - Additional options for page filters.
 * @param {number} [options.defaultPageSize=10] - Default table page size.
 */
export function useDependencyDropdowns(apiFn, config, options = {}) {
    const { defaultPageSize = 10, syncUrl = true, debounceMs = 500 } = options;
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    const hasInitialFieldsToLoad = () => {
        if (!config || typeof config !== 'object') return false;
        return Object.keys(config).some((key) => {
            const fieldConf = config[key];
            if (isStaticFieldConf(fieldConf)) return false;
            if (!fieldConf.dependsOn) return true;
            const parentConf = config[fieldConf.dependsOn];
            const parentVal = fieldConf.value !== undefined ? fieldConf.value : (parentConf?.value || (syncUrl && parentConf?.queryParamKey ? searchParams.get(parentConf.queryParamKey) : ''));
            return Boolean(parentVal);
        });
    };

    const [dropdownOptions, setDropdownOptions] = useState({});
    const [hasMoreMap, setHasMoreMap] = useState({});
    const [nextUrlMap, setNextUrlMap] = useState({});
    const [loading, setLoading] = useState(hasInitialFieldsToLoad);
    const [initialLoading, setInitialLoading] = useState(hasInitialFieldsToLoad);

    // Keep a ref to the configuration object to avoid stale closures in async callbacks
    const configRef = useRef(config);
    useEffect(() => {
        configRef.current = config;
    }, [config]);

    // 1. Manage search input state initialized from URL with local debounce
    const [searchText, setSearchText] = useState(() => (syncUrl ? searchParams.get('search') || '' : ''));
    const lastPatchedSearchRef = useRef(syncUrl ? searchParams.get('search') || '' : '');

    const urlSearch = syncUrl ? searchParams.get('search') || '' : '';
    useEffect(() => {
        if (syncUrl) {
            if (urlSearch !== lastPatchedSearchRef.current) {
                lastPatchedSearchRef.current = urlSearch;
                setSearchText(urlSearch);
            }
        }
    }, [urlSearch, syncUrl]);

    useEffect(() => {
        if (!syncUrl) return;
        const handler = setTimeout(() => {
            const currentSearch = searchParams.get('search') || '';
            if (searchText !== currentSearch) {
                lastPatchedSearchRef.current = searchText;
                patchUrl({
                    search: searchText,
                    page: '1',
                });
            }
        }, debounceMs);
        return () => clearTimeout(handler);
    }, [searchText, patchUrl, searchParams, syncUrl, debounceMs]);

    // 2. Parse pagination from URL
    const pageNo = useMemo(() => {
        if (!syncUrl) return 1;
        const page = parseInt(searchParams.get('page'), 10);
        return isNaN(page) || page <= 0 ? 1 : page;
    }, [searchParams, syncUrl]);

    const pageSize = useMemo(() => {
        if (!syncUrl) return defaultPageSize;
        const size = parseInt(searchParams.get('page_size'), 10);
        return isNaN(size) || size <= 0 ? defaultPageSize : size;
    }, [searchParams, defaultPageSize, syncUrl]);

    // Track active field values derived either from config override, URL params, or defaultValue
    const prevDepValuesRef = useRef({});
    const depValues = useMemo(() => {
        const values = {};
        Object.keys(config).forEach((key) => {
            const fieldConf = config[key];
            if (fieldConf && fieldConf.value !== undefined && fieldConf.value !== '') {
                values[key] = fieldConf.value;
            } else if (syncUrl && fieldConf?.queryParamKey) {
                const urlParam = searchParams.get(fieldConf.queryParamKey);
                if (urlParam === 'all') {
                    values[key] = '';
                } else if (urlParam !== null && urlParam !== undefined && urlParam !== '') {
                    values[key] = urlParam;
                } else if (urlParam === null && fieldConf.defaultValue !== undefined) {
                    values[key] = fieldConf.defaultValue;
                } else {
                    values[key] = (fieldConf.queryParamKey === 'company_id' ? searchParams.get('company') : '') || '';
                }
            } else if (fieldConf?.defaultValue !== undefined) {
                values[key] = fieldConf.defaultValue;
            } else {
                values[key] = '';
            }
        });

        const prev = prevDepValuesRef.current;
        const keys = Object.keys(values);
        const isSame = keys.length === Object.keys(prev).length && keys.every((k) => values[k] === prev[k]);

        if (isSame) {
            return prev;
        }
        prevDepValuesRef.current = values;
        return values;
    }, [config, searchParams, syncUrl]);

    const prevValuesRef = useRef({});
    const depValuesRef = useRef(depValues);
    useEffect(() => {
        depValuesRef.current = depValues;
    }, [depValues]);

    const addOptionalParams = useCallback((fieldKey, paramsObj) => {
        const fieldConf = configRef.current[fieldKey];
        if (fieldConf && fieldConf.optionalDependsOn) {
            const optionals = Array.isArray(fieldConf.optionalDependsOn)
                ? fieldConf.optionalDependsOn
                : [fieldConf.optionalDependsOn];
            optionals.forEach((optKey) => {
                const parentConf = configRef.current[optKey];
                const parentVal = depValuesRef.current[optKey];
                if (parentConf && parentVal) {
                    const paramKey =
                        fieldConf.optionalQueryParamKey?.[optKey] ||
                        parentConf.filterParamKey ||
                        (parentConf.queryParamKey === 'final_working_location' ? 'location_id' : parentConf.queryParamKey) ||
                        (optKey === 'location' ? 'location_id' : optKey);
                    if (paramKey) {
                        paramsObj[paramKey] = parentVal;
                    }
                }
            });
        }
    }, []);

    useEffect(() => {
        const prevValues = prevValuesRef.current;
        const keys = Object.keys(depValues);

        // Find which values changed
        const changedKeys = keys.filter((key) => {
            return depValues[key] !== prevValues[key];
        });

        if (changedKeys.length === 0) {
            prevValuesRef.current = depValues;
            return;
        }

        const fieldsToClear = new Set();
        const fieldsToLoad = new Set();

        const markDescendantsForClear = (parentKey) => {
            keys.forEach((key) => {
                const fieldConf = configRef.current[key];
                if (fieldConf && fieldConf.dependsOn === parentKey) {
                    fieldsToClear.add(key);
                    markDescendantsForClear(key);
                }
            });
        };

        const isOptionalDep = (childConf, parentKey) => {
            if (!childConf || !childConf.optionalDependsOn) return false;
            if (Array.isArray(childConf.optionalDependsOn)) {
                return childConf.optionalDependsOn.includes(parentKey);
            }
            return childConf.optionalDependsOn === parentKey;
        };

        const isFirstMount = Object.keys(prevValues).length === 0;

        if (isFirstMount) {
            keys.forEach((key) => {
                const fieldConf = configRef.current[key];
                if (shouldFetchField(fieldConf)) {
                    if (!fieldConf.dependsOn) {
                        fieldsToLoad.add(key);
                    } else {
                        const parentVal = depValues[fieldConf.dependsOn];
                        if (parentVal) {
                            fieldsToLoad.add(key);
                        }
                    }
                }
            });
        } else {
            changedKeys.forEach((key) => {
                const currentVal = depValues[key];
                if (!currentVal) {
                    markDescendantsForClear(key);
                    keys.forEach((childKey) => {
                        const childConf = configRef.current[childKey];
                        if (shouldFetchField(childConf) && isOptionalDep(childConf, key)) {
                            const requiredParentVal = childConf.dependsOn ? depValues[childConf.dependsOn] : null;
                            if (!childConf.dependsOn || requiredParentVal) {
                                fieldsToLoad.add(childKey);
                            }
                        }
                    });
                } else {
                    keys.forEach((childKey) => {
                        const childConf = configRef.current[childKey];
                        if (shouldFetchField(childConf)) {
                            const isRequired = childConf && childConf.dependsOn === key;
                            const isOptional = isOptionalDep(childConf, key);
                            if (isRequired || isOptional) {
                                fieldsToLoad.add(childKey);
                            }
                        }
                    });
                }
            });
        }

        if (fieldsToClear.size > 0) {
            setDropdownOptions((prev) => {
                const nextOptions = {
                    ...prev,
                };
                fieldsToClear.forEach((key) => {
                    nextOptions[key] = [];
                });
                return nextOptions;
            });
            setHasMoreMap((prev) => {
                const nextHasMore = {
                    ...prev,
                };
                fieldsToClear.forEach((key) => {
                    nextHasMore[key] = false;
                });
                return nextHasMore;
            });
            setNextUrlMap((prev) => {
                const nextUrls = {
                    ...prev,
                };
                fieldsToClear.forEach((key) => {
                    nextUrls[key] = null;
                });
                return nextUrls;
            });
        }

        if (fieldsToLoad.size > 0) {
            const executeLoad = async () => {
                setLoading(true);
                try {
                    // Group fieldsToLoad by their apiKey to avoid making duplicate requests for the same API key
                    const groups = {};
                    fieldsToLoad.forEach((key) => {
                        const fieldConf = configRef.current[key];
                        if (shouldFetchField(fieldConf)) {
                            if (fieldConf.dependsOn) {
                                const parentVal = depValues[fieldConf.dependsOn];
                                if (!parentVal) {
                                    return; // Skip loading if parent dependency is not resolved
                                }
                            }
                            const apiKey = fieldConf.apiKey;
                            if (!groups[apiKey]) {
                                groups[apiKey] = [];
                            }
                            groups[apiKey].push(key);
                        }
                    });

                    const promises = Object.entries(groups).map(async ([apiKey, keysInGroup]) => {
                        const params = { [apiKey]: 'true' };

                        keysInGroup.forEach((key) => {
                            const fieldConf = configRef.current[key];
                            if (fieldConf && fieldConf.pageParam) {
                                params[fieldConf.pageParam] = 1;
                            }
                            let currentKey = fieldConf?.dependsOn;
                            while (currentKey) {
                                const parentConf = configRef.current[currentKey];
                                if (parentConf) {
                                    const parentVal = depValues[currentKey];
                                    if (parentConf.queryParamKey && parentVal) {
                                        params[parentConf.queryParamKey] = parentVal;
                                    }
                                    currentKey = parentConf.dependsOn;
                                } else {
                                    currentKey = null;
                                }
                            }
                            addOptionalParams(key, params);
                        });

                        try {
                            const res = await apiFn(params);
                            return {
                                keysInGroup,
                                res,
                            };
                        } catch (err) {
                            console.warn(`[useDependencyDropdowns] Failed to fetch utils for apiKey "${apiKey}":`, err);
                            return {
                                keysInGroup,
                                res: null,
                            };
                        }
                    });

                    const results = await Promise.all(promises);

                    setDropdownOptions((prev) => {
                        const nextOptions = {
                            ...prev,
                        };
                        results.forEach(({ keysInGroup, res }) => {
                            if (!res) return;
                            keysInGroup.forEach((key) => {
                                const fieldConf = configRef.current[key];
                                if (fieldConf) {
                                    const resKey = fieldConf.responseKey || fieldConf.apiKey;
                                    const data = res?.[resKey] || res?.[resKey + 's'] || res || {};
                                    const rawItems = getRawItems(data);
                                    nextOptions[key] = mapToOptions(rawItems, fieldConf.valueKey, fieldConf.labelKey);
                                }
                            });
                        });
                        return nextOptions;
                    });

                    setHasMoreMap((prev) => {
                        const nextHasMore = {
                            ...prev,
                        };
                        results.forEach(({ keysInGroup, res }) => {
                            if (!res) return;
                            keysInGroup.forEach((key) => {
                                const fieldConf = configRef.current[key];
                                if (fieldConf) {
                                    const resKey = fieldConf.responseKey || fieldConf.apiKey;
                                    const data = res?.[resKey] || res?.[resKey + 's'] || res || {};
                                    const rawItems = getRawItems(data);
                                    const hasNextLink = Boolean(data?.next || res?.next);
                                    const hasMoreByCount = Boolean(data?.count && data?.count > rawItems.length);
                                    nextHasMore[key] = hasNextLink || hasMoreByCount;
                                }
                            });
                        });
                        return nextHasMore;
                    });

                    setNextUrlMap((prev) => {
                        const nextUrls = {
                            ...prev,
                        };
                        results.forEach(({ keysInGroup, res }) => {
                            if (!res) return;
                            keysInGroup.forEach((key) => {
                                const fieldConf = configRef.current[key];
                                if (fieldConf) {
                                    const resKey = fieldConf.responseKey || fieldConf.apiKey;
                                    const data = res?.[resKey] || res?.[resKey + 's'] || res || {};
                                    nextUrls[key] = data?.next || res?.next || null;
                                }
                            });
                        });
                        return nextUrls;
                    });
                } catch (err) {
                    console.error('Error loading dependency dropdowns:', err);
                } finally {
                    setLoading(false);
                    setInitialLoading(false);
                }
            };

            executeLoad();
        }

        prevValuesRef.current = depValues;
    }, [depValues, apiFn]);

    const configKeysStr = Object.keys(config).join(',');
    const fetchers = useMemo(() => {
        const resultFetchers = {};
        const keys = configKeysStr ? configKeysStr.split(',') : [];

        keys.forEach((key) => {
            const fieldConf = configRef.current[key];
            const isStaticField = !fieldConf || fieldConf.apiKey === 'static' || fieldConf.isStatic === true || fieldConf.searchParam === false || fieldConf.disableServerSearch === true;
            if (isStaticField) {
                resultFetchers[key] = null;
                return;
            }

            resultFetchers[key] = async (search = '', page = 1, nextUrl = null) => {
                if (!fieldConf) {
                    return {
                        results: [],
                        next: null,
                    };
                }

                if (nextUrl) {
                    try {
                        const urlObj = new URL(nextUrl, typeof window !== 'undefined' ? window.location.origin : undefined);
                        const params = {};
                        urlObj.searchParams.forEach((val, k) => {
                            params[k] = val;
                        });

                        const res = await apiFn(params);
                        const resKey = fieldConf.responseKey || fieldConf.apiKey;
                        const data = res?.[resKey] || res?.[resKey + 's'] || res || {};
                        const rawItems = getRawItems(data);
                        const newOpts = mapToOptions(rawItems, fieldConf.valueKey, fieldConf.labelKey);

                        if (newOpts.length > 0) {
                            setDropdownOptions((prev) => {
                                const currentList = prev[key] || [];
                                const existingVals = new Set(currentList.map((o) => String(o.value)));
                                const uniqueNewOpts = newOpts.filter((o) => !existingVals.has(String(o.value)));
                                return {
                                    ...prev,
                                    [key]: [...currentList, ...uniqueNewOpts],
                                };
                            });
                        }

                        setHasMoreMap((prev) => ({
                            ...prev,
                            [key]: Boolean(data?.next),
                        }));
                        setNextUrlMap((prev) => ({
                            ...prev,
                            [key]: data?.next || null,
                        }));

                        return {
                            results: newOpts,
                            next: data?.next || null,
                        };
                    } catch (err) {
                        console.error(`Error loading next page from URL for ${key}:`, err);
                    }
                }

                if (fieldConf.dependsOn) {
                    const parentConf = configRef.current[fieldConf.dependsOn];
                    const parentVal = depValuesRef.current[fieldConf.dependsOn];
                    if (!parentConf || !parentVal) {
                        return {
                            results: [],
                            next: null,
                        };
                    }
                }

                try {
                    const params = {
                        [fieldConf.apiKey]: 'true',
                    };

                    let currentKey = fieldConf.dependsOn;
                    while (currentKey) {
                        const parentConf = configRef.current[currentKey];
                        if (parentConf) {
                            const parentVal = depValuesRef.current[currentKey];
                            if (parentConf.queryParamKey && parentVal) {
                                params[parentConf.queryParamKey] = parentVal;
                            }
                            currentKey = parentConf.dependsOn;
                        } else {
                            currentKey = null;
                        }
                    }
                    addOptionalParams(key, params);

                    const searchParamKey = fieldConf.searchParam !== undefined ? fieldConf.searchParam : (fieldConf.apiKey ? `${fieldConf.apiKey}_search` : null);
                    if (search && searchParamKey) {
                        params[searchParamKey] = search;
                    }
                    if (page && fieldConf.pageParam) {
                        params[fieldConf.pageParam] = page;
                    }

                    const res = await apiFn(params);
                    const resKey = fieldConf.responseKey || fieldConf.apiKey;
                    const data = res?.[resKey] || res?.[resKey + 's'] || res || {};
                    const rawItems = getRawItems(data);
                    const newOpts = mapToOptions(rawItems, fieldConf.valueKey, fieldConf.labelKey);

                    if (!search) {
                        if (newOpts.length > 0 && page > 1) {
                            setDropdownOptions((prev) => {
                                const currentList = prev[key] || [];
                                const existingVals = new Set(currentList.map((o) => String(o.value)));
                                const uniqueNewOpts = newOpts.filter((o) => !existingVals.has(String(o.value)));
                                return {
                                    ...prev,
                                    [key]: [...currentList, ...uniqueNewOpts],
                                };
                            });
                        } else {
                            setDropdownOptions((prev) => ({
                                ...prev,
                                [key]: newOpts,
                            }));
                        }

                        const hasNextLink = Boolean(data?.next || res?.next);
                        const hasMoreByCount = Boolean(data?.count && data?.count > rawItems.length);
                        setHasMoreMap((prev) => ({
                            ...prev,
                            [key]: hasNextLink || hasMoreByCount,
                        }));
                        setNextUrlMap((prev) => ({
                            ...prev,
                            [key]: data?.next || res?.next || null,
                        }));
                    }

                    return {
                        results: newOpts,
                        next: data?.next || res?.next || null,
                    };
                } catch (err) {
                    console.error(`Error searching options for ${key}:`, err);
                    return {
                        results: [],
                        next: null,
                    };
                }
            };
        });

        return resultFetchers;
    }, [configKeysStr, apiFn, addOptionalParams]);

    // Compile active filters for API consumption
    const activeFilters = useMemo(() => {
        if (!syncUrl) return {};
        const filters = {};
        Object.keys(config).forEach((key) => {
            const fieldConf = config[key];
            if (fieldConf.queryParamKey) {
                const val = depValues[key];
                if (val !== undefined && val !== null && val !== '') {
                    filters[fieldConf.queryParamKey] = val;
                }
            }
        });
        const searchVal = searchParams.get('search');
        if (searchVal) {
            filters.search = searchVal;
        }
        return filters;
    }, [config, depValues, searchParams, syncUrl]);

    // Dynamically calculate applied filter badges based on config and options (excluding company context)
    const appliedFilters = useMemo(() => {
        const filters = [];
        Object.keys(config).forEach((key) => {
            if (key === 'company') return;
            const field = config[key];
            if (field.queryParamKey === 'company' || field.queryParamKey === 'company_id' || field.queryParamKey === 'companyId') return;

            const activeVal = depValues[key];
            if (field.label && field.queryParamKey && activeVal !== undefined && activeVal !== null && activeVal !== '') {
                const opts = dropdownOptions[key] || field.options || [];
                const valList = String(activeVal).split(',').map((s) => s.trim()).filter(Boolean);
                if (valList.length > 1) {
                    const matchedLabels = valList.map((v) => {
                        const matchedOpt = opts.find((item) => String(item.value ?? item.id) === v);
                        return matchedOpt ? (matchedOpt.label || matchedOpt.name || v) : v;
                    });
                    filters.push({
                        key: field.queryParamKey,
                        label: field.label,
                        value: matchedLabels.join(', '),
                    });
                } else if (valList.length === 1) {
                    const matchedOpt = opts.find((item) => String(item.value ?? item.id) === String(valList[0]));
                    filters.push({
                        key: field.queryParamKey,
                        label: field.label,
                        value: matchedOpt ? (matchedOpt.label || matchedOpt.name || valList[0]) : String(field.fallback || valList[0]),
                    });
                }
            }
        });
        return filters;
    }, [config, dropdownOptions, depValues]);

    // Count active filters (excluding root company parameter)
    const activeFilterCount = useMemo(() => {
        const hasSearch = syncUrl && searchParams?.get('search') ? 1 : 0;
        return appliedFilters.length + hasSearch;
    }, [appliedFilters, syncUrl, searchParams]);

    const fields = useMemo(() => {
        return Object.keys(config)
            .filter((key) => !!config[key].label)
            .map((key) => {
                const field = config[key];

                let disabled = false;
                let parentLabel = '';
                if (field.dependsOn) {
                    const parent = config[field.dependsOn];
                    if (parent) {
                        const parentValue = depValues[field.dependsOn];
                        disabled = !parentValue;
                        parentLabel = parent.label || field.dependsOn;
                    }
                }

                const placeholder = disabled
                    ? (field.disabledPlaceholder || `Select ${parentLabel} first`)
                    : (field.placeholder || `All ${field.label || key}`);

                const resolvedValue = depValues[key] || '';
                const isStaticField = field.apiKey === 'static' || field.isStatic === true || field.searchParam === false || field.disableServerSearch === true;

                return {
                    ...field,
                    queryParamKey: field.queryParamKey,
                    label: field.label,
                    value: resolvedValue,
                    options: dropdownOptions[key] || field.options || [],
                    fetchOptions: isStaticField ? null : fetchers[key],
                    disabled,
                    placeholder,
                    hasMore: isStaticField ? false : Boolean(hasMoreMap[key]),
                    nextUrl: isStaticField ? null : (nextUrlMap[key] || null),
                };
            });
    }, [config, dropdownOptions, fetchers, hasMoreMap, nextUrlMap, depValues]);

    // Get list of dependent query param keys that should be cleared recursively
    const getDependentKeysToClear = useCallback((queryParamKey) => {
        const key = Object.keys(configRef.current).find((k) => configRef.current[k].queryParamKey === queryParamKey);
        if (!key) return [];

        const descendants = [];
        const findDescendants = (parentKey) => {
            Object.keys(configRef.current).forEach((k) => {
                const field = configRef.current[k];
                const isRequired = field.dependsOn === parentKey;
                const isOptional = field.optionalDependsOn && (Array.isArray(field.optionalDependsOn) ? field.optionalDependsOn.includes(parentKey) : field.optionalDependsOn === parentKey);
                if (isRequired || isOptional) {
                    if (field.queryParamKey) {
                        descendants.push(field.queryParamKey);
                    }
                    findDescendants(k);
                }
            });
        };
        findDescendants(key);
        return descendants;
    }, []);

    // Unified URL patch and recursive clear handler
    const handleFilterChange = useCallback((queryParamKey, value) => {
        if (!syncUrl) return;
        const fieldKey = Object.keys(configRef.current).find((k) => configRef.current[k].queryParamKey === queryParamKey);
        const fieldConf = fieldKey ? configRef.current[fieldKey] : null;

        let patchedValue = value;
        if ((!value || value === '') && fieldConf && fieldConf.defaultValue !== undefined) {
            patchedValue = 'all';
        }

        const patch = {
            [queryParamKey]: patchedValue,
            page: '1',
        };
        getDependentKeysToClear(queryParamKey).forEach((descKey) => {
            patch[descKey] = '';
        });
        patchUrl(patch);
    }, [patchUrl, getDependentKeysToClear, syncUrl]);

    // Clear all filters except root company context
    const handleClearFilters = useCallback(() => {
        setSearchText('');
        lastPatchedSearchRef.current = '';
        if (!syncUrl) return;

        const patch = {};
        const keysToReset = ['search', 'page'];
        Object.keys(configRef.current).forEach((key) => {
            const fieldConf = configRef.current[key];
            if (fieldConf.queryParamKey && fieldConf.queryParamKey !== 'company' && fieldConf.queryParamKey !== 'company_id') {
                if (fieldConf.defaultValue !== undefined) {
                    patch[fieldConf.queryParamKey] = fieldConf.defaultValue;
                } else {
                    keysToReset.push(fieldConf.queryParamKey);
                }
            }
        });

        patchUrl(patch, keysToReset);
    }, [patchUrl, syncUrl]);

    const optionMaps = useMemo(() => {
        const maps = {};
        Object.keys(dropdownOptions).forEach((key) => {
            const list = dropdownOptions[key] || [];
            const map = {};
            list.forEach((item) => {
                map[item.value] = item.label;
            });
            maps[key] = map;
        });
        return maps;
    }, [dropdownOptions]);

    const handlePageChange = useCallback((p) => {
        if (!syncUrl) return;
        patchUrl({ page: String(p) });
    }, [patchUrl, syncUrl]);

    const handlePageSizeChange = useCallback((size) => {
        if (!syncUrl) return;
        patchUrl({
            page_size: String(size),
            page: '1',
        });
    }, [patchUrl, syncUrl]);

    // Global search and load-more helper handling for paginated/searchable dropdown parameters
    const [searchMap, setSearchMap] = useState({});
    const [loadingMoreMap, setLoadingMoreMap] = useState({});

    const searchMapRef = useRef(searchMap);
    useEffect(() => {
        searchMapRef.current = searchMap;
    }, [searchMap]);

    const loadingMoreMapRef = useRef(loadingMoreMap);
    useEffect(() => {
        loadingMoreMapRef.current = loadingMoreMap;
    }, [loadingMoreMap]);

    const handleSearch = useCallback(async (key, term) => {
        setSearchMap((prev) => ({ ...prev, [key]: term }));
        const fetcher = fetchers[key];
        if (fetcher) {
            try {
                setLoading(true);
                const res = await fetcher(term, 1);
                const results = res?.results || [];
                setDropdownOptions((prev) => ({
                    ...prev,
                    [key]: results,
                }));
                setHasMoreMap((prev) => ({
                    ...prev,
                    [key]: Boolean(res?.next),
                }));
                setNextUrlMap((prev) => ({
                    ...prev,
                    [key]: res?.next || null,
                }));
            } catch (err) {
                console.error(`Error searching ${key}:`, err);
            } finally {
                setLoading(false);
            }
        }
    }, [fetchers]);

    const handleLoadMore = useCallback(async (key) => {
        const nextUrl = nextUrlMap[key];
        if (!nextUrl || loadingMoreMapRef.current[key]) return;
        setLoadingMoreMap((prev) => ({ ...prev, [key]: true }));
        try {
            const currentSearch = searchMapRef.current[key] || '';
            const res = await fetchers[key](currentSearch, 1, nextUrl);
            const results = res?.results || [];
            if (results.length > 0) {
                setDropdownOptions((prev) => {
                    const currentList = prev[key] || [];
                    const existingVals = new Set(currentList.map((o) => String(o.value)));
                    const uniqueNewOpts = results.filter((o) => !existingVals.has(String(o.value)));
                    return {
                        ...prev,
                        [key]: [...currentList, ...uniqueNewOpts],
                    };
                });
            }
            setHasMoreMap((prev) => ({
                ...prev,
                [key]: Boolean(res?.next),
            }));
            setNextUrlMap((prev) => ({
                ...prev,
                [key]: res?.next || null,
            }));
        } catch (err) {
            console.error(`Error loading more ${key}:`, err);
        } finally {
            setLoadingMoreMap((prev) => ({ ...prev, [key]: false }));
        }
    }, [fetchers, nextUrlMap]);

    return {
        options: dropdownOptions,
        optionMaps,
        fetchers,
        loading,
        initialLoading,
        appliedFilters,
        getDependentKeysToClear,
        fields,
        handleFilterChange,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
        handlePageChange,
        handlePageSizeChange,
        hasMoreMap,
        nextUrlMap,
        searchMap,
        loadingMoreMap,
        handleSearch,
        handleLoadMore,
    };
}

export default useDependencyDropdowns;
