'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { parseDropdownOptions } from '@/core';

/**
 * Fetches static utils (`?static=true`) via TanStack Query and builds key -> label
 * lookup maps for construction table column renderers (`optionMaps[key][value]`).
 *
 * @param {Function} utilsApi - Module `getUtils` function
 * @param {string} scopeKey - Unique cache namespace per construction API endpoint
 * @param {Record<string, string|object>} fieldSpecs - Map of `optionMapsKey -> responseKey | config`
 * @returns {Record<string, Record<string, string>>}
 */
export function useStaticOptionMaps(utilsApi, scopeKey, fieldSpecs = {}) {
  const specsStr = JSON.stringify(fieldSpecs);
  const stableSpecs = useMemo(() => JSON.parse(specsStr), [specsStr]);

  const { data } = useQuery({
    queryKey: ['construction-static-maps', scopeKey],
    queryFn: () => utilsApi({ static: 'true' }),
    enabled: typeof utilsApi === 'function' && Object.keys(stableSpecs).length > 0,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return useMemo(() => {
    const maps = {};
    Object.entries(stableSpecs).forEach(([mapKey, spec]) => {
      const cfg = typeof spec === 'string'
        ? { responseKey: spec, valueKey: 'id', labelKey: 'name' }
        : { valueKey: 'id', labelKey: 'name', ...spec };
      const opts = data ? parseDropdownOptions(data, cfg) : [];
      const map = {};
      opts.forEach((o) => {
        map[o.value] = o.label;
      });
      maps[mapKey] = map;
    });
    return maps;
  }, [data, stableSpecs]);
}

/**
 * Builds a value -> label lookup object from a `useDropdownSource` options array.
 */
export function buildOptionMap(options = []) {
  const map = {};
  (options || []).forEach((o) => {
    if (o && o.value !== undefined) {
      map[String(o.value)] = o.label;
    }
  });
  return map;
}

export default useStaticOptionMaps;
