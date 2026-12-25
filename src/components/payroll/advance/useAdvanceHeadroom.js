'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * The advance caps for one employee and recovery period.
 *
 * Fetched when the period (or employee) changes — never while the amount is typed, which
 * is checked against the result locally. Results are kept per key for the life of the
 * modal, so flipping between two periods does not re-run the projection behind them.
 *
 * `fetcher(params)` is the API call (employee or HR); `params` must be stable per key.
 */
const useAdvanceHeadroom = ({ fetcher, params, enabled = true }) => {
  const key = enabled ? JSON.stringify(params) : null
  const cache = useRef(new Map())
  const latestKey = useRef(null)
  const [state, setState] = useState({ key: null, data: null, loading: false, error: null })

  const load = useCallback(async (force = false) => {
    latestKey.current = key
    if (!key) {
      // The modal closed or nothing is chosen: whatever was projected may be stale by the
      // time it opens again (an advance was just created against the same period).
      cache.current.clear()
      setState({ key: null, data: null, loading: false, error: null })
      return
    }
    if (!force && cache.current.has(key)) {
      setState({ key, data: cache.current.get(key), loading: false, error: null })
      return
    }
    // Not the previous period's figures under this period's heading while it loads.
    setState({ key, data: null, loading: true, error: null })
    try {
      const data = await fetcher(JSON.parse(key))
      cache.current.set(key, data)
      // A slower answer for a period the user has since left must not replace the current one.
      if (latestKey.current !== key) return
      setState({ key, data, loading: false, error: null })
    } catch (err) {
      if (latestKey.current !== key) return
      let message = err?.message || 'Could not work out the advance limit.'
      try {
        const parsed = JSON.parse(message)
        message = parsed.error || Object.values(parsed).flat().join(' ') || message
      } catch { /* already a plain message */ }
      setState({ key, data: null, loading: false, error: message })
    }
    // `fetcher` is a module-level API function; the key carries every input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => { load() }, [load])

  const effectiveState = !key
    ? { data: null, loading: false, error: null }
    : state.key === key
      ? { data: state.data, loading: state.loading, error: state.error }
      : { data: null, loading: true, error: null }

  return { ...effectiveState, reload: () => load(true) }
}

export default useAdvanceHeadroom
