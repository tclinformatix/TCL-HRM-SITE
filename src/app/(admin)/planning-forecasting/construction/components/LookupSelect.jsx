'use client'

import { useEffect, useState } from 'react'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { toOption } from '../utils/constructionApi'

/**
 * LookupSelect — a searchable picker backed by a construction `lookupApi` fetcher
 * (cost centers / bank accounts / subcontractors / BOQ lines). Fetches once when its
 * dependency (company/project) becomes available; falls back to a disabled state with a
 * hint when the dependency is missing. Replaces the old raw-ID text inputs.
 *
 * @param {function} fetcher - async () => ({ results: [{id,label}] })  (null disables fetch)
 * @param {string} value
 * @param {function} onChange - (id) => void
 */
const LookupSelect = ({ fetcher, fetchKey, value, onChange, label, placeholder = 'Select…', required, disabledHint }) => {
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    if (!fetcher) { setOptions([]); return undefined }
    setLoading(true)
    Promise.resolve(fetcher())
      .then((d) => { if (active) setOptions((d?.results || []).map(toOption)) })
      .catch(() => { if (active) setOptions([]) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchKey]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {label && <label className="form-label">{label}{required && <span className="text-danger"> *</span>}</label>}
      <UniversalSearchableDropdown
        options={options}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={loading ? 'Loading…' : (!fetcher && disabledHint) ? disabledHint : placeholder}
        showIcon={false}
        disabled={!fetcher}
      />
    </>
  )
}

export default LookupSelect
