import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast, normalizeCompanies } from '@/core'
import { summarizerApi } from '../utils/summarizerApi'

const pad = (n) => String(n).padStart(2, '0')

const todayIso = () => {
  const today = new Date()
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
}

/**
 * Company and date for the Requisition Summarizer and Daily Site Requisitions pages.
 *
 * Both live in the URL under the same names, so a link from one page to the other
 * (see `summarizerHref`) opens on the same company and day.
 */
const useSummarizerFilters = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const defaultDate = useMemo(todayIso, [])

  const date = useMemo(() => {
    const urlDate = searchParams.get('date')
    if (urlDate) return urlDate

    // Backward-compatible fallback from legacy year/month/day params.
    const y = Number(searchParams.get('year'))
    const m = Number(searchParams.get('month'))
    const d = Number(searchParams.get('day'))
    if (y && m && d) return `${y}-${pad(m)}-${pad(d)}`

    return defaultDate
  }, [searchParams, defaultDate])

  const companyId = searchParams.get('company') || ''

  const [companies, setCompanies] = useState([])
  const [loadingCompanies, setLoadingCompanies] = useState(false)

  useEffect(() => {
    if (!searchParams.get('date')) patchUrl({ date })
  }, [searchParams, date, patchUrl])

  useEffect(() => {
    const fetchCompanies = async () => {
      setLoadingCompanies(true)
      try {
        const data = await summarizerApi.getSummaryHeaderUtils({ static: 'true' })
        const companyList = normalizeCompanies(data)
        setCompanies(companyList)

        const requested = searchParams.get('company')
        if (companyList.length && !companyList.some((c) => String(c.id) === String(requested))) {
          patchUrl({ company: String(companyList[0].id) })
        }
      } catch {
        showToast('Failed to load companies dropdown', 'danger')
      } finally {
        setLoadingCompanies(false)
      }
    }
    fetchCompanies()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useMemo(() => companies.map((c) => ({ label: c.company_name, value: String(c.id) })), [companies])

  return {
    companyId,
    date,
    companyOptions,
    loadingCompanies,
    setCompanyId: (value) => patchUrl({ company: value }),
    setDate: (value) => patchUrl({ date: value }),
  }
}

export const SUMMARIZER_PATH = '/requisition-management/requisition-summarizer'
export const DAILY_SITE_REQUISITIONS_PATH = '/requisition-management/daily-site-requisitions'

/** A link to either page carrying the current company and date. */
export const summarizerHref = (path, { companyId, date }) => {
  const query = new URLSearchParams()
  if (companyId) query.set('company', companyId)
  if (date) query.set('date', date)
  const text = query.toString()
  return text ? `${path}?${text}` : path
}

export default useSummarizerFilters
