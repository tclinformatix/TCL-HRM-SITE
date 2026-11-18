'use client'

import { useEffect, useMemo, useState } from 'react'
import { Form } from 'react-bootstrap'

import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { defaultLeafIds, leafSelectionError } from '@/components/payroll/chequeLeaves'

/**
 * Which page(s) of a cheque book the cheque(s) are written on.
 *
 * `count === 1` with `multiple={false}` — one consolidated cheque: a single page, opening on
 * the book's next free one. `multiple` — one cheque per employee: exactly `count` pages,
 * opening on the next `count` free ones.
 *
 * Owns only the list of free pages. The choice itself is the caller's `value` (an id, or an
 * array of ids), so it survives the step being left and come back to. A value that no longer
 * fits — a page not in this book, or the wrong number of pages — is replaced by the default,
 * which is also what happens when the book or the number of cheques changes.
 */
const ChequeLeafPicker = ({
  companyId,
  chequeBookId,
  /** `{ chequeLeaves(companyId, bookId) }` — from `createPaymentSourceApi`. */
  sources,
  multiple = false,
  /** Cheques this book writes. */
  count = 1,
  value,
  /** `(nextValue, labels)` — labels is `{ [leafId]: pageNumber }` for the Review step. */
  onChange,
  disabled = false,
  label = null,
}) => {
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!chequeBookId || !sources?.chequeLeaves) {
      setLeaves([])
      return undefined
    }
    let cancelled = false
    setLoading(true)
    setError('')
    sources.chequeLeaves(companyId, chequeBookId)
      .then((rows) => { if (!cancelled) setLeaves(rows || []) })
      .catch((err) => {
        if (cancelled) return
        setLeaves([])
        setError(err?.message || 'Could not load the cheque pages.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [companyId, chequeBookId, sources])

  const labels = useMemo(
    () => Object.fromEntries(leaves.map((leaf) => [String(leaf.id), leaf.label])), [leaves])

  const selected = useMemo(() => (multiple
    ? (Array.isArray(value) ? value.map(String) : [])
    : (value ? String(value) : '')), [multiple, value])

  // Seed — or re-seed — the default whenever the current choice does not fit the book.
  useEffect(() => {
    if (loading || leaves.length === 0) return
    const known = new Set(leaves.map((leaf) => String(leaf.id)))
    if (multiple) {
      const fits = selected.length === Math.min(count, leaves.length)
        && selected.every((id) => known.has(id))
      if (!fits) onChange(defaultLeafIds(leaves, count), labels)
    } else if (!selected || !known.has(selected)) {
      onChange(String(leaves[0].id), labels)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaves, loading, multiple, count])

  if (!chequeBookId) return null

  const options = leaves.map((leaf) => ({ value: String(leaf.id), label: leaf.label }))
  const problem = multiple ? leafSelectionError(selected, count, leaves.length) : null

  return (
    <div>
      <UniversalSearchableDropdown
        // Remounted per book and mode: a stale selection from another book must not linger.
        key={`${chequeBookId}-${multiple ? 'multi' : 'single'}`}
        label={label || (multiple ? 'Cheque Pages' : 'Cheque Page')}
        name={multiple ? 'cheque_leaf_ids' : 'cheque_leaf_id'}
        required
        isMulti={multiple}
        value={selected}
        options={options}
        onChange={(e) => onChange(e.target.value, labels)}
        isClearable={false}
        disabled={disabled || loading}
        loading={loading}
        placeholder={loading ? 'Loading pages…' : 'Select the page'}
        emptyPlaceholder="No free page in this book"
        showIcon={false}
        isInvalid={Boolean(problem)}
      />
      {error && <div className="text-danger fs-12 mt-1">{error}</div>}
      {!error && multiple && (
        <Form.Text className={problem ? 'text-danger' : 'text-muted'}>
          {problem
            || `${selected.length} of ${count} page(s) selected — handed out in batch order, `
              + 'lowest page first.'}
        </Form.Text>
      )}
      {!error && !multiple && leaves.length > 0 && (
        <Form.Text muted>
          {leaves.length} free page(s). Opens on the next one; pick another if the book is
          used out of order.
        </Form.Text>
      )}
    </div>
  )
}

export default ChequeLeafPicker
