'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { matrixApi } from '../utils/permissionApi'
import { showToast } from '@/utils/toast'

const SEARCH_DEBOUNCE_MS = 300

const isGranted = (state) => state === 'granted' || state === 'inherited'

/**
 * Loads the feature x action grid and tracks a staged diff on top of it.
 *
 * Nothing is written until `apply()` is called, so add and remove are
 * symmetric — the old UI staged additions but removed one row at a time
 * immediately, which made a mixed change impossible to review before saving.
 *
 * Each staged edit remembers the state it started from, so it survives a search
 * that hides its row: typing in the search box used to discard every unsaved
 * change. Search is debounced, and cells are read in the compact `{action:
 * state}` form through a name index, so a lookup is O(1) instead of a scan of
 * every row for every cell.
 *
 * @param {'role'|'user'} scope
 * @param {string|number} subjectId
 * @param {Object} [options] - { companyId, search, enabled, api: { get(scope, id, params), set(payload) } }
 */
export default function usePermissionMatrix(scope, subjectId, options = {}) {
  const { companyId, search = '', enabled = true, api } = options

  const [debouncedSearch, setDebouncedSearch] = useState(search)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [search])

  const [matrix, setMatrix] = useState(null)
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // key -> { next, original }. Absent means "unchanged".
  const [pending, setPending] = useState({})

  const requestRef = useRef(0)
  const apiRef = useRef(api)
  apiRef.current = api
  const matrixRef = useRef(matrix)
  matrixRef.current = matrix

  // A different subject is a different grid: its staged edits are meaningless.
  const subjectKey = `${scope}|${subjectId ?? ''}|${companyId ?? ''}`
  useEffect(() => {
    setPending({})
    setMatrix(null)
    matrixRef.current = null
  }, [subjectKey])

  const load = useCallback(async () => {
    if (!enabled || !subjectId) {
      setMatrix(null)
      return
    }
    const requestId = ++requestRef.current
    setError('')
    setRefreshing(true)
    // Only a first load blanks the grid; a search or refresh keeps the current
    // rows on screen until the new ones arrive.
    if (!matrixRef.current) setLoading(true)
    try {
      const params = {
        company_id: companyId || undefined,
        search: debouncedSearch || undefined,
        compact: 1,
      }
      const data = apiRef.current?.get
        ? await apiRef.current.get(scope, subjectId, params)
        : await matrixApi.get(scope, subjectId, params)
      // Ignore a response that a newer request has already superseded.
      if (requestId !== requestRef.current) return
      setMatrix(data)
    } catch (err) {
      if (requestId !== requestRef.current) return
      setError(err.message || 'Failed to load permissions.')
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [scope, subjectId, companyId, debouncedSearch, enabled])

  useEffect(() => {
    load()
  }, [load])

  const featureIndex = useMemo(() => {
    const index = new Map()
    ;(matrix?.features ?? []).forEach((feature) => index.set(feature.name, feature))
    return index
  }, [matrix])

  // Callbacks read the index through a ref so they stay referentially stable,
  // letting memoised rows skip re-rendering when another row changes.
  const indexRef = useRef(featureIndex)
  indexRef.current = featureIndex

  const baseState = (featureName, actionName) =>
    indexRef.current.get(featureName)?.cells?.[actionName] ?? 'unavailable'

  const stage = (updated, key, original, next) => {
    if (next === original) delete updated[key]
    else updated[key] = { next, original }
  }

  const cellState = useCallback(
    (featureName, actionName) => {
      const key = `${featureName}:${actionName}`
      if (pending[key]) return pending[key].next
      return featureIndex.get(featureName)?.cells?.[actionName] ?? 'unavailable'
    },
    [featureIndex, pending],
  )

  const originalState = useCallback(
    (featureName, actionName) => {
      const key = `${featureName}:${actionName}`
      if (pending[key]) return pending[key].original
      return featureIndex.get(featureName)?.cells?.[actionName] ?? 'unavailable'
    },
    [featureIndex, pending],
  )

  /** Toggle one cell between granted and not-granted. Unavailable cells are inert. */
  const toggleCell = useCallback((featureName, actionName) => {
    setPending((prev) => {
      const key = `${featureName}:${actionName}`
      const original = prev[key]?.original ?? baseState(featureName, actionName)
      if (original === 'unavailable') return prev
      const current = prev[key]?.next ?? original
      const updated = { ...prev }
      stage(updated, key, original, isGranted(current) ? 'none' : 'granted')
      return updated
    })
  }, [])

  /** Set an explicit state (used by the user-scope grant/deny controls). */
  const setCell = useCallback((featureName, actionName, next) => {
    setPending((prev) => {
      const key = `${featureName}:${actionName}`
      const original = prev[key]?.original ?? baseState(featureName, actionName)
      if (original === 'unavailable') return prev
      const updated = { ...prev }
      stage(updated, key, original, next)
      return updated
    })
  }, [])

  /** Grant or clear one action across every currently listed feature. */
  const toggleColumn = useCallback((actionName, grant) => {
    setPending((prev) => {
      const updated = { ...prev }
      indexRef.current.forEach((feature) => {
        const key = `${feature.name}:${actionName}`
        const original = prev[key]?.original ?? feature.cells?.[actionName]
        if (!original || original === 'unavailable') return
        stage(updated, key, original, grant ? 'granted' : 'none')
      })
      return updated
    })
  }, [])

  /**
   * Every action on one feature. Without `grant`, it toggles: clears the row
   * when everything is already granted, grants it otherwise.
   */
  const toggleRow = useCallback((featureName, grant) => {
    setPending((prev) => {
      const feature = indexRef.current.get(featureName)
      if (!feature) return prev
      const entries = Object.entries(feature.cells || {}).filter(([, state]) => state !== 'unavailable')
      const current = (actionName, state) => prev[`${featureName}:${actionName}`]?.next ?? state
      const target = grant ?? !entries.every(([actionName, state]) => isGranted(current(actionName, state)))

      const updated = { ...prev }
      entries.forEach(([actionName, state]) => {
        const key = `${featureName}:${actionName}`
        stage(updated, key, prev[key]?.original ?? state, target ? 'granted' : 'none')
      })
      return updated
    })
  }, [])

  /** One-click "view + create + update + delete" across listed features. */
  const applyStandardPreset = useCallback((actionNames) => {
    setPending((prev) => {
      const updated = { ...prev }
      indexRef.current.forEach((feature) => {
        actionNames.forEach((actionName) => {
          const key = `${feature.name}:${actionName}`
          const original = prev[key]?.original ?? feature.cells?.[actionName]
          if (!original || original === 'unavailable') return
          stage(updated, key, original, isGranted(original) ? original : 'granted')
        })
      })
      return updated
    })
  }, [])

  /** Staged next-states grouped by feature, so each row receives only its own. */
  const pendingByFeature = useMemo(() => {
    const grouped = {}
    Object.entries(pending).forEach(([key, { next }]) => {
      const separator = key.indexOf(':')
      const featureName = key.slice(0, separator)
      if (!grouped[featureName]) grouped[featureName] = {}
      grouped[featureName][key.slice(separator + 1)] = next
    })
    return grouped
  }, [pending])

  /** The staged change set, split into what will be sent. */
  const diff = useMemo(() => {
    const grants = []
    const revokes = []
    const denies = []
    const undenies = []

    Object.entries(pending).forEach(([key, { next, original }]) => {
      const separator = key.indexOf(':')
      const pair = { feature: key.slice(0, separator), action: key.slice(separator + 1) }

      if (next === 'granted' && !isGranted(original)) {
        grants.push(pair)
        if (original === 'denied') undenies.push(pair)
      } else if (next === 'denied') {
        denies.push(pair)
      } else if (next === 'none') {
        if (original === 'denied') undenies.push(pair)
        else revokes.push(pair)
      }
    })

    return { grants, revokes, denies, undenies }
  }, [pending])

  const changeCount =
    diff.grants.length + diff.revokes.length + diff.denies.length + diff.undenies.length

  const hiddenPendingCount = useMemo(
    () => Object.keys(pendingByFeature).filter((name) => !featureIndex.has(name)).length,
    [pendingByFeature, featureIndex],
  )

  const reset = useCallback(() => setPending({}), [])

  const apply = useCallback(
    async (extra = {}) => {
      if (!changeCount || !subjectId) return false
      setSubmitting(true)
      try {
        const payload =
          scope === 'role'
            ? {
                role_id: subjectId,
                company_ids: companyId ? [companyId] : [],
                grants: diff.grants,
                revokes: diff.revokes,
                ...extra,
              }
            : {
                user_id: subjectId,
                company_ids: companyId ? [companyId] : [],
                grants: diff.grants,
                revokes: diff.revokes,
                denies: diff.denies,
                undenies: diff.undenies,
                ...extra,
              }

        if (apiRef.current?.set) await apiRef.current.set(payload)
        else if (scope === 'role') await matrixApi.setRoleMatrix(payload)
        else await matrixApi.setUserMatrix(payload)

        showToast('Permissions updated successfully.', 'success')
        setPending({})
        await load()
        return true
      } catch (err) {
        showToast(err.message || 'Failed to update permissions.', 'danger')
        return false
      } finally {
        setSubmitting(false)
      }
    },
    [scope, subjectId, companyId, diff, changeCount, load],
  )

  return {
    matrix,
    loading,
    refreshing,
    error,
    submitting,
    pending,
    pendingByFeature,
    hiddenPendingCount,
    debouncedSearch,
    diff,
    changeCount,
    cellState,
    originalState,
    toggleCell,
    setCell,
    toggleColumn,
    toggleRow,
    applyStandardPreset,
    reset,
    apply,
    reload: load,
  }
}
