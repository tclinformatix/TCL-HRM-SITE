'use client'

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from './useUrlFilter'

/**
 * The selected company, read straight from the URL's `company` param.
 *
 * There is deliberately no React copy of it: the router applies a URL change
 * late, so a copy synced both ways swaps the old and new company endlessly.
 * To change company, patch the URL.
 *
 * @param {() => Promise<Array>} fetchCompanies - Called once on mount.
 * @param {{ onError?: (err: Error) => void }} [options]
 * @returns {{ companies: Array, companyId: string, loading: boolean }}
 *   `loading` lasts until the URL names a company from the list.
 */
const useUrlCompany = (fetchCompanies, { onError } = {}) => {
  const companyId = useSearchParams().get('company') || ''
  const patchUrl = useUrlFilter()
  const [companies, setCompanies] = useState([])
  const [loaded, setLoaded] = useState(false)

  const fetchRef = useRef(fetchCompanies)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const list = await fetchRef.current()
        if (active) setCompanies(Array.isArray(list) ? list : [])
      } catch (err) {
        if (active) onErrorRef.current?.(err)
      } finally {
        if (active) setLoaded(true)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const firstId = companies.length > 0 ? String(companies[0].id) : ''
  const needsDefault = Boolean(firstId) && !companies.some((c) => String(c.id) === companyId)

  useEffect(() => {
    if (needsDefault) patchUrl('company', firstId)
  }, [needsDefault, firstId, patchUrl])

  return { companies, companyId, loading: !loaded || needsDefault }
}

export default useUrlCompany
