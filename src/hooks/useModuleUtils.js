'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { showToast } from '@/utils/toast'

/**
 * Custom hook to manage module utility data using a declarative field configuration schema.
 *
 * @param {Function} fetchUtilsFn - API function to call (e.g. stockTransferApi.getUtils)
 * @param {Object} config - Declarative field configuration schema:
 *   {
 *     [stateKey]: defaultValue | { default: any, key?: string, deps?: Array, keepIf?: any }
 *   }
 * @param {Object} [options]
 * @param {boolean} [options.skipMount=false] - Skip initial 0-arg mount fetch and company auto-selection
 * @param {string} [options.urlKey='company'] - URL query parameter for active company
 * @param {string} [options.errorMessage='Failed to load options'] - Error toast message
 */
export function useModuleUtils(fetchUtilsFn, config = {}, options = {}) {
  const {
    skipMount = false,
    urlKey = 'company',
    errorMessage = 'Failed to load options',
    companyId,
    setCompanyId,
    useParamsObject = false,
  } = options

  const searchParams = useSearchParams()
  const searchParamsRef = useRef(searchParams)
  useEffect(() => {
    searchParamsRef.current = searchParams
  }, [searchParams])

  const [initLoading, setInitLoading] = useState(!skipMount)
  
  // Support external state management to avoid circular reference in configuration
  const [internalCompany, setInternalCompany] = useState(() => {
    const val = searchParams.get(urlKey)
    return val && val !== 'undefined' ? val : ''
  })
  
  const selectedCompany = companyId !== undefined ? companyId : internalCompany
  const setSelectedCompany = setCompanyId !== undefined ? setCompanyId : setInternalCompany
  
  // Manual refetch trigger
  const [refetchTrigger, setRefetchTrigger] = useState(0)
  const refetch = useCallback(() => {
    setRefetchTrigger((t) => t + 1)
  }, [])

  // 1. Initialize local states inside a single unified object
  const [data, setData] = useState(() => {
    const initial = {}
    Object.entries(config).forEach(([field, cfg]) => {
      if (cfg && typeof cfg === 'object' && 'default' in cfg) {
        initial[field] = cfg.default
      } else {
        initial[field] = cfg
      }
    })
    return initial
  })

  const fetchUtilsFnRef = useRef(fetchUtilsFn)
  fetchUtilsFnRef.current = fetchUtilsFn

  const selectedCompanyRef = useRef(selectedCompany)
  selectedCompanyRef.current = selectedCompany

  const configRef = useRef(config)
  configRef.current = config

  // Parse config schema to categorize mount fields and group dependent fields
  const mountFields = []
  const depGroups = []

  Object.entries(config).forEach(([field, cfg]) => {
    const isObject = cfg && typeof cfg === 'object' && 'default' in cfg
    const isPaginated = isObject && cfg.paginated
    
    if (isPaginated) {
      return
    }

    const deps = isObject ? cfg.deps : null
    const apiKey = isObject && cfg.key ? cfg.key : field
    const defaultValue = isObject ? cfg.default : cfg
    const keepIf = isObject ? cfg.keepIf : undefined

    if (!deps || deps.length === 0) {
      mountFields.push({
 field,
key: apiKey,
default: defaultValue 
})
    } else {
      // Group fields sharing the exact same dependency array to prevent duplicate API requests
      let group = depGroups.find(
        (g) => g.deps.length === deps.length && g.deps.every((val, i) => val === deps[i])
      )
      if (!group) {
        group = {
 deps,
fields: [] 
}
        depGroups.push(group)
      }
      group.fields.push({
 field,
key: apiKey,
default: defaultValue,
keepIf 
})
    }
  })

  // Generate stable paginated fetchers that read from refs, so they don't recreate on every render
  const paginatedKeysStr = Object.entries(config)
    .filter(([, cfg]) => cfg && typeof cfg === 'object' && cfg.paginated)
    .map(([field]) => field)
    .join(',')

  const paginatedFetchers = useMemo(() => {
    const fetchers = {}
    Object.entries(configRef.current).forEach(([field, cfg]) => {
      const isObject = cfg && typeof cfg === 'object' && 'default' in cfg
      const isPaginated = isObject && cfg.paginated
      if (isPaginated) {
        const fetcherName = `fetch${field.charAt(0).toUpperCase()}${field.slice(1)}`
        
        fetchers[fetcherName] = async (search, page) => {
          const currentCompany = selectedCompanyRef.current
          if (!currentCompany) {
            return {
              results: [],
              next: null,
            }
          }
          
          const latestCfg = configRef.current[field] || {}
          const singularKey = latestCfg.singularKey || field.replace(/s$/, '')
          const responseKey = latestCfg.responseKey || field
          const searchParam = latestCfg.searchParam || `${singularKey}_search`
          const pageParam = latestCfg.pageParam || `${field}_page`
          
          const extraParams = typeof latestCfg.extraParams === 'function'
            ? latestCfg.extraParams()
            : latestCfg.extraParams || {}
          
          const params = {
            [singularKey]: 'true',
            [searchParam]: search,
            [pageParam]: page,
            company_id: currentCompany,
            ...extraParams,
          }
          const res = await fetchUtilsFnRef.current(params)
          const dataForField = res?.[responseKey] || {}
          return {
            results: dataForField.results || [],
            next: dataForField.next || null,
          }
        }
      }
    })
    return fetchers
  }, [paginatedKeysStr]) // Only recreate if the set of paginated fields changes (which is static)


  // 2. Initial Mount Fetch
  useEffect(() => {
    if (skipMount) return

    let active = true
    ;(async () => {
      try {
        const utils = useParamsObject
          ? await fetchUtilsFnRef.current({ static: 'true' })
          : await fetchUtilsFnRef.current()
        if (!active) return

        setData((prev) => {
          const nextData = { ...prev }
          mountFields.forEach(({ field, key, default: def }) => {
            nextData[field] = utils?.[key] || def
          })
          return nextData
        })

        // Auto-select company from URL query or first available company
        const list = utils?.companies || []
        const currentUrlId = searchParamsRef.current.get(urlKey)
        const urlId = currentUrlId && currentUrlId !== 'undefined' ? currentUrlId : null
        if (urlId && list.some((c) => String(c.id) === String(urlId))) {
          setSelectedCompany(String(urlId))
        } else if (list.length > 0) {
          setSelectedCompany(String(list[0].id))
        }
      } catch (err) {
        if (active) showToast(err.message || errorMessage, 'danger')
      } finally {
        if (active) setInitLoading(false)
      }
    })()

    return () => {
      active = false
    }
  }, [urlKey, errorMessage, skipMount, refetchTrigger])

  // 3. Dependent Fetches
  const prevDepsRef = useRef([])
  const allDeps = [refetchTrigger]
  depGroups.forEach((group) => {
    allDeps.push(...group.deps)
  })

  useEffect(() => {
    depGroups.forEach((group, groupIdx) => {
      const { deps, fields } = group
      const prevDeps = prevDepsRef.current[groupIdx] || []
      // Re-fetch if dependency changes OR manual refetch trigger was fired
      const hasChanged = deps.some((dep, i) => dep !== prevDeps[i])

      if (hasChanged || refetchTrigger > 0) {
        const triggerValue = deps[0]
        if (!triggerValue) {
          // Reset fields in group
          setData((prev) => {
            const nextData = { ...prev }
            fields.forEach(({ field, default: def }) => {
              nextData[field] = def
            })
            return nextData
          })
        } else {
          // Trigger grouped API request
          ;(async () => {
            try {
              let params = {}
              let isStatic = false

              deps.forEach((dep) => {
                if (typeof dep === 'string' && /^[a-z_]+$/.test(dep)) {
                  if (dep === 'static') {
                    params.static = 'true'
                    isStatic = true
                  } else {
                    params[dep] = 'true'
                  }
                } else if (dep && typeof dep === 'object') {
                  params = {
 ...params,
...dep 
}
                  if (dep.static === 'true') {
                    isStatic = true
                  }
                }
              })

              if (!isStatic && selectedCompany) {
                params.company_id = selectedCompany
              }

              const utils = useParamsObject
                ? await fetchUtilsFnRef.current(params, ...deps)
                : await fetchUtilsFnRef.current(...deps)
              setData((prev) => {
                const nextData = { ...prev }
                fields.forEach(({ field, key, default: def, keepIf }) => {
                  if (!keepIf) {
                    nextData[field] = utils?.[key] || def
                  }
                })
                return nextData
              })
            } catch (err) {
              showToast(err.message || errorMessage, 'danger')
            }
          })()
        }
      }
    })

    prevDepsRef.current = depGroups.map((g) => [...g.deps])
  }, allDeps) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    initLoading,
    selectedCompany,
    setSelectedCompany,
    refetch,
    ...data,
    ...paginatedFetchers,
  }
}

export default useModuleUtils
