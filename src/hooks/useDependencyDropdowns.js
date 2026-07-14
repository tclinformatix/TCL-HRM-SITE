'use client';

import { useState, useEffect, useRef, useMemo } from 'react';

/**
 * A declarative hook for handling cascading/dependent dropdown selections
 * and server-side searching/pagination on-demand.
 *
 * @param {Function} apiFn - The API utility function (e.g. projectApi.getUtils)
 * @param {Object} config - The dependency configuration for all fields.
 */
export function useDependencyDropdowns(apiFn, config) {
    const [options, setOptions] = useState({});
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
                                nextOptions[key] = data?.results || (Array.isArray(data) ? data : []);
                            }
                        });
                        return nextOptions;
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

                    return {
                        results: data?.results || (Array.isArray(data) ? data : []),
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

    return {
        options,
        fetchers,
        loading,
    };
}

export default useDependencyDropdowns;
