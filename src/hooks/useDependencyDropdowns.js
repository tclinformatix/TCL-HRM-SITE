'use client';

import { useState, useEffect, useRef, useMemo } from 'react';

/**
 * Transforms items to standard option objects { value, label } if mapping keys are provided.
 */
const mapToOptions = (items, valueKey, labelKey) => {
    if (!Array.isArray(items)) return [];
    if (!valueKey && !labelKey) return items;
    return items.map((item) => {
        let label = '';
        if (typeof labelKey === 'function') {
            label = labelKey(item);
        } else if (labelKey) {
            label = item[labelKey];
        } else {
            label = item.label || item.name;
        }

        let value = '';
        if (typeof valueKey === 'function') {
            value = valueKey(item);
        } else if (valueKey) {
            value = item[valueKey];
        } else {
            value = item.value || item.id;
        }

        return {
            ...item,
            value: String(value),
            label: String(label),
        };
    });
};

/**
 * A declarative hook for handling cascading/dependent dropdown selections
 * and server-side searching/pagination on-demand.
 *
 * @param {Function} apiFn - The API utility function (e.g. projectApi.getUtils)
 * @param {Object} config - The dependency configuration for all fields.
 */
export function useDependencyDropdowns(apiFn, config) {
    const [options, setOptions] = useState({});
    const [hasMoreMap, setHasMoreMap] = useState({});
    const [loading, setLoading] = useState(false);

    // Keep a ref to the configuration object to avoid stale closures in async callbacks
    const configRef = useRef(config);
    useEffect(() => {
        configRef.current = config;
    }, [config]);

    // Track dependency values changes to trigger initial options loading
    const depValues = useMemo(() => {
        const values = {};
        Object.keys(config).forEach((key) => {
            values[key] = config[key].value;
        });
        return values;
    }, [config]);

    const prevValuesRef = useRef({});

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

        changedKeys.forEach((key) => {
            const currentVal = depValues[key];
            if (!currentVal) {
                markDescendantsForClear(key);
            } else {
                keys.forEach((childKey) => {
                    const childConf = configRef.current[childKey];
                    if (childConf && childConf.dependsOn === key) {
                        fieldsToLoad.add(childKey);
                    }
                });
            }
        });

        if (fieldsToClear.size > 0) {
            setOptions((prev) => {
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
        }

        if (fieldsToLoad.size > 0) {
            const executeLoad = async () => {
                setLoading(true);
                try {
                    const params = {};

                    fieldsToLoad.forEach((key) => {
                        const fieldConf = configRef.current[key];
                        if (fieldConf && fieldConf.apiKey) {
                            params[fieldConf.apiKey] = 'true';
                        }
                    });

                    fieldsToLoad.forEach((key) => {
                        let currentKey = configRef.current[key]?.dependsOn;
                        while (currentKey) {
                            const parentConf = configRef.current[currentKey];
                            if (parentConf) {
                                if (parentConf.queryParamKey && parentConf.value) {
                                    params[parentConf.queryParamKey] = parentConf.value;
                                }
                                currentKey = parentConf.dependsOn;
                            } else {
                                currentKey = null;
                            }
                        }
                    });

                    const res = await apiFn(params);

                    setOptions((prev) => {
                        const nextOptions = {
                            ...prev,
                        };
                        fieldsToLoad.forEach((key) => {
                            const fieldConf = configRef.current[key];
                            if (fieldConf) {
                                const resKey = fieldConf.responseKey || fieldConf.apiKey;
                                const data = res?.[resKey] || res?.[resKey + 's'] || res || {};
                                const rawItems = data?.results || (Array.isArray(data) ? data : []);
                                nextOptions[key] = mapToOptions(rawItems, fieldConf.valueKey, fieldConf.labelKey);
                            }
                        });
                        return nextOptions;
                    });

                    setHasMoreMap((prev) => {
                        const nextHasMore = {
                            ...prev,
                        };
                        fieldsToLoad.forEach((key) => {
                            const fieldConf = configRef.current[key];
                            if (fieldConf) {
                                const resKey = fieldConf.responseKey || fieldConf.apiKey;
                                const data = res?.[resKey] || res?.[resKey + 's'] || res || {};
                                nextHasMore[key] = Boolean(data?.next);
                            }
                        });
                        return nextHasMore;
                    });
                } catch (err) {
                    console.error('Error loading dependency dropdowns:', err);
                } finally {
                    setLoading(false);
                }
            };

            executeLoad();
        }

        prevValuesRef.current = depValues;
    }, [depValues, apiFn]);

    const fetchers = useMemo(() => {
        const resultFetchers = {};
        const keys = Object.keys(config);

        keys.forEach((key) => {
            resultFetchers[key] = async (search = '', page = 1) => {
                const fieldConf = configRef.current[key];
                if (!fieldConf) {
                    return {
                        results: [],
                        next: null,
                    };
                }

                if (fieldConf.dependsOn) {
                    const parentConf = configRef.current[fieldConf.dependsOn];
                    if (!parentConf || !parentConf.value) {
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
                            if (parentConf.queryParamKey && parentConf.value) {
                                params[parentConf.queryParamKey] = parentConf.value;
                            }
                            currentKey = parentConf.dependsOn;
                        } else {
                            currentKey = null;
                        }
                    }

                    if (search && fieldConf.searchParam) {
                        params[fieldConf.searchParam] = search;
                    }
                    if (page && fieldConf.pageParam) {
                        params[fieldConf.pageParam] = page;
                    }

                    const res = await apiFn(params);
                    const resKey = fieldConf.responseKey || fieldConf.apiKey;
                    const data = res?.[resKey] || res?.[resKey + 's'] || res || {};
                    const rawItems = data?.results || (Array.isArray(data) ? data : []);

                    return {
                        results: mapToOptions(rawItems, fieldConf.valueKey, fieldConf.labelKey),
                        next: data?.next || null,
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
    }, [config, apiFn]);

    // Dynamically calculate applied filters based on config and options
    const appliedFilters = useMemo(() => {
        const filters = [];
        Object.keys(config).forEach((key) => {
            const field = config[key];
            if (field.label && field.queryParamKey && field.value !== undefined && field.value !== null && field.value !== '') {
                const opts = options[key] || [];
                const matchedOpt = opts.find((item) => String(item.value) === String(field.value));
                filters.push({
                    key: field.queryParamKey,
                    label: field.label,
                    value: matchedOpt ? matchedOpt.label : String(field.fallback || field.value),
                });
            }
        });
        return filters;
    }, [config, options]);

    // Compile list of dropdown fields for rendering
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
                        disabled = !parent.value;
                        parentLabel = parent.label || field.dependsOn;
                    }
                }

                const placeholder = disabled 
                    ? (field.disabledPlaceholder || `Select ${parentLabel} first`) 
                    : (field.placeholder || `All ${field.label || key}`);

                return {
                    queryParamKey: field.queryParamKey,
                    label: field.label,
                    value: field.value || '',
                    options: options[key] || [],
                    fetchOptions: fetchers[key],
                    disabled,
                    placeholder,
                    hasMore: Boolean(hasMoreMap[key]),
                };
            });
    }, [config, options, fetchers, hasMoreMap]);

    // Get list of dependent query param keys that should be cleared recursively
    const getDependentKeysToClear = (queryParamKey) => {
        const key = Object.keys(config).find((k) => config[k].queryParamKey === queryParamKey);
        if (!key) return [];

        const descendants = [];
        const findDescendants = (parentKey) => {
            Object.keys(config).forEach((k) => {
                const field = config[k];
                if (field.dependsOn === parentKey) {
                    if (field.queryParamKey) {
                        descendants.push(field.queryParamKey);
                    }
                    findDescendants(k);
                }
            });
        };
        findDescendants(key);
        return descendants;
    };

    return {
        options,
        fetchers,
        loading,
        appliedFilters,
        getDependentKeysToClear,
        fields,
    };
}

export default useDependencyDropdowns;
