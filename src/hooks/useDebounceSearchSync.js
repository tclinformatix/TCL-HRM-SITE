'use client'

import { useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'

/**
 * Custom hook to debounce and sync a local search input state with the URL query parameters.
 *
 * @param {string} searchText - The local React state for search text
 * @param {Function} patchUrl - The url patch helper (usually from useUrlFilter)
 * @param {Object} [options]
 * @param {number} [options.delay=450] - Debounce delay in milliseconds
 * @param {string} [options.paramName='search'] - The URL search query parameter name
 * @param {string} [options.resetPageParam='page'] - The URL page parameter to reset to '1' when search changes
 */
export function useDebounceSearchSync(searchText, patchUrl, options = {}) {
  const { delay = 450, paramName = 'search', resetPageParam = 'page' } = options
  const searchParams = useSearchParams()

  // Use ref for patchUrl to ensure stability and prevent unnecessary re-running of the effect
  const patchUrlRef = useRef(patchUrl)
  patchUrlRef.current = patchUrl

  useEffect(() => {
    const timeout = setTimeout(() => {
      const currentUrlValue = searchParams.get(paramName) || ''
      if (searchText !== currentUrlValue) {
        const patchData = { [paramName]: searchText }
        if (resetPageParam) {
          patchData[resetPageParam] = '1'
        }
        patchUrlRef.current(patchData)
      }
    }, delay)

    return () => clearTimeout(timeout)
  }, [searchText, searchParams, delay, paramName, resetPageParam])
}

export default useDebounceSearchSync
