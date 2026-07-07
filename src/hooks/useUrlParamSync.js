'use client'

import { useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'

/**
 * Custom hook to bi-directionally sync a React state with a URL query parameter.
 *
 * @param {any} state - The React state value
 * @param {Function} setState - The React state setter function
 * @param {Function} patchUrl - The url patch helper (usually from useUrlFilter)
 * @param {string} paramName - The URL search query parameter name (e.g. 'company')
 */
export function useUrlParamSync(state, setState, patchUrl, paramName) {
  const searchParams = useSearchParams()

  const stateRef = useRef(state)
  stateRef.current = state

  const setStateRef = useRef(setState)
  setStateRef.current = setState

  const patchUrlRef = useRef(patchUrl)
  patchUrlRef.current = patchUrl

  // 1. Sync from URL to State (e.g. on initial load or back/forward navigation)
  useEffect(() => {
    const urlValue = searchParams.get(paramName)
    if (urlValue && urlValue !== 'undefined' && urlValue !== String(stateRef.current)) {
      if (typeof setStateRef.current === 'function') {
        setStateRef.current(urlValue)
      }
    }
  }, [searchParams, paramName])

  // 2. Sync from State to URL (e.g. when state is changed programmatically or by user input)
  useEffect(() => {
    const urlValue = searchParams.get(paramName) || ''
    const stateStr = state !== undefined && state !== null && state !== 'undefined' ? String(state) : ''
    
    if (urlValue !== stateStr) {
      if (stateStr !== '') {
        if (typeof patchUrlRef.current === 'function') {
          patchUrlRef.current(paramName, state)
        }
      } else {
        if (typeof patchUrlRef.current === 'function') {
          patchUrlRef.current({}, [paramName])
        }
      }
    }
  }, [state, searchParams, paramName])
}

export default useUrlParamSync
