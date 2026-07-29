'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { matrixApi } from '../utils/permissionApi'
import { showToast } from '@/utils/toast'

/**
 * Loads the feature x action grid and tracks a staged diff on top of it.
 *
 * Nothing is written until `apply()` is called, so add and remove are
 * symmetric — the old UI staged additions but removed one row at a time
 * immediately, which made a mixed change impossible to review before saving.
 *
 * @param {'role'|'user'} scope
 * @param {string|number} subjectId
 * @param {Object} [options] - { companyId, search, enabled }
 */
export default function usePermissionMatrix(scope, subjectId, options = {}) {
  const { companyId, search, enabled = true } = options

  const [matrix, setMatrix] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // key -> intended state. Absent means "unchanged".
  const [pending, setPending] = useState({})

  const requestRef = useRef(0)

  const load = useCallback(async () => {
    if (!enabled || !subjectId) {
      setMatrix(null)
      return
    }
    const requestId = ++requestRef.current
    setLoading(true)
    setError('')
    try {
      const data = await matrixApi.get(scope, subjectId, {
        company_id: companyId || undefined,
        search: search || undefined,
      })
      // Ignore a response that a newer request has already superseded.
      if (requestId !== requestRef.current) return
      setMatrix(data)
      setPending({})
    } catch (err) {
      if (requestId !== requestRef.current) return
      setError(err.message || 'Failed to load permissions.')
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }, [scope, subjectId, companyId, search, enabled])

  useEffect(() => {
    load()
  }, [load])

  const cellState = useCallback(
    (featureName, actionName) => {
      const key = `${featureName}:${actionName}`
      if (key in pending) return pending[key]
      const feature = matrix?.features?.find((f) => f.name === featureName)
      return feature?.cells?.[actionName]?.state ?? 'unavailable'
    },
    [matrix, pending],
  )

  const originalState = useCallback(
    (featureName, actionName) => {
      const feature = matrix?.features?.find((f) => f.name === featureName)
      return feature?.cells?.[actionName]?.state ?? 'unavailable'
    },
    [matrix],
  )

  /** Toggle one cell between granted and not-granted. Unavailable cells are inert. */
  const toggleCell = useCallback(
    (featureName, actionName) => {
      const original = originalState(featureName, actionName)
      if (original === 'unavailable') return

      const key = `${featureName}:${actionName}`
      const current = cellState(featureName, actionName)
      const next = current === 'granted' || current === 'inherited' ? 'none' : 'granted'

      setPending((prev) => {
        const updated = { ...prev }
        if (next === original) {
          delete updated[key]
        } else {
          updated[key] = next
        }
        return updated
      })
    },
    [cellState, originalState],
  )

  /** Set an explicit state (used by the user-scope grant/deny controls). */
  const setCell = useCallback(
    (featureName, actionName, next) => {
      const original = originalState(featureName, actionName)
      if (original === 'unavailable') return
      const key = `${featureName}:${actionName}`
      setPending((prev) => {
        const updated = { ...prev }
        if (next === original) delete updated[key]
        else updated[key] = next
        return updated
      })
    },
    [originalState],
  )

  /** Grant or clear one action across every currently visible feature. */
  const toggleColumn = useCallback(
    (actionName, grant) => {
      if (!matrix) return
      setPending((prev) => {
        const updated = { ...prev }
        matrix.features.forEach((feature) => {
          const original = feature.cells?.[actionName]?.state
          if (!original || original === 'unavailable') return
          const key = `${feature.name}:${actionName}`
          const next = grant ? 'granted' : 'none'
          if (next === original) delete updated[key]
          else updated[key] = next
        })
        return updated
      })
    },
    [matrix],
  )

  /** Grant or clear every action on one feature. */
  const toggleRow = useCallback(
    (featureName, grant) => {
      if (!matrix) return
      const feature = matrix.features.find((f) => f.name === featureName)
      if (!feature) return
      setPending((prev) => {
        const updated = { ...prev }
        Object.entries(feature.cells).forEach(([actionName, cell]) => {
          if (cell.state === 'unavailable') return
          const key = `${featureName}:${actionName}`
          const next = grant ? 'granted' : 'none'
          if (next === cell.state) delete updated[key]
          else updated[key] = next
        })
        return updated
      })
    },
    [matrix],
  )

  /** One-click "view + create + update + delete" across visible features. */
  const applyStandardPreset = useCallback(
    (actionNames) => {
      if (!matrix) return
      setPending((prev) => {
        const updated = { ...prev }
        matrix.features.forEach((feature) => {
          actionNames.forEach((actionName) => {
            const original = feature.cells?.[actionName]?.state
            if (!original || original === 'unavailable') return
            const key = `${feature.name}:${actionName}`
            if (original === 'granted' || original === 'inherited') delete updated[key]
            else updated[key] = 'granted'
          })
        })
        return updated
      })
    },
    [matrix],
  )

  /** The staged change set, split into what will be sent. */
  const diff = useMemo(() => {
    const grants = []
    const revokes = []
    const denies = []
    const undenies = []

    Object.entries(pending).forEach(([key, next]) => {
      const [featureName, actionName] = key.split(':')
      const original = originalState(featureName, actionName)
      const pair = { feature: featureName, action: actionName }

      if (next === 'granted' && original !== 'granted' && original !== 'inherited') {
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
  }, [pending, originalState])

  const changeCount =
    diff.grants.length + diff.revokes.length + diff.denies.length + diff.undenies.length

  const reset = useCallback(() => setPending({}), [])

  const apply = useCallback(
    async (extra = {}) => {
      if (!changeCount || !subjectId) return false
      setSubmitting(true)
      try {
        if (scope === 'role') {
          await matrixApi.setRoleMatrix({
            role_id: subjectId,
            company_ids: companyId ? [companyId] : [],
            grants: diff.grants,
            revokes: diff.revokes,
            ...extra,
          })
        } else {
          await matrixApi.setUserMatrix({
            user_id: subjectId,
            company_ids: companyId ? [companyId] : [],
            grants: diff.grants,
            revokes: diff.revokes,
            denies: diff.denies,
            undenies: diff.undenies,
            ...extra,
          })
        }
        showToast('Permissions updated successfully.', 'success')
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
    error,
    submitting,
    pending,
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
