'use client'

/**
 * Correcting the rows ERP rejected, without starting the import again.
 *
 * This is where the cycle used to end. Eighteen line items read out of a
 * scanned BOQ come back saying `Unit "Sqm" was not found for this company`,
 * and the only route forward was to fix the source spreadsheet — which, for
 * rows the assistant read out of a PDF, does not exist — and upload the whole
 * thing again, re-importing or re-rejecting the forty-nine rows that were
 * fine. So people stopped at the error report, and the good rows were lost
 * along with the bad ones.
 *
 * Three things make the difference, and all three come from the server
 * (`bulk_operations/fixing.py`):
 *
 * * **the column schema**, so each cell gets the right control — a lookup
 *   column becomes a dropdown of what actually exists, which is what turns
 *   "Sqm was not found" from a complaint into an answer;
 * * **the raw values**, not the validator's normalisation of them. Somebody
 *   correcting an OCR misread has to see the misread;
 * * **the errors, per field**, so the cell that is wrong is the cell that is
 *   marked — rather than a message at the end of a row of nine columns.
 *
 * What this is not is a way round validation. Submitting starts a new job that
 * is checked from scratch, so a correction that is still wrong comes back as a
 * rejected row again. A loop, not a bypass.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

/** Columns wide enough to need their own line rather than a table cell. */
const LONG_TEXT = new Set(['description'])

/** Which cells a row's errors point at, so they can be marked. */
const erroringFields = (row) => new Set(
  (row.errors_list || []).map((entry) => entry.field).filter(Boolean),
)

/**
 * The options for one cell.
 *
 * `depends_on` narrows a dependent dropdown to its parent's children — the
 * same "pick a category, only see its sub-categories" rule the Excel template
 * enforces with data validation. Doing it here as well is not belt and braces:
 * a list of every sub-category in the company is unusable, and the validator
 * would reject the wrong one anyway.
 */
const optionsFor = (column, references, values) => {
  if (column.enum) return column.enum.map((value) => ({ value, label: value }))
  const reference = references?.[column.reference]
  if (!reference) return null
  const rows = reference.rows || []
  if (!column.depends_on || !column.depends_on_field) return rows
  const parent = String(values?.[column.depends_on] ?? '').trim().toLowerCase()
  if (!parent) return rows
  return rows.filter((entry) => String(entry.parent ?? '').trim().toLowerCase() === parent)
}

const Cell = ({ column, value, options, wrong, onChange, disabled }) => {
  const shared = {
    value: value ?? '',
    disabled: disabled || column.read_only,
    onChange: (event) => onChange(column.key, event.target.value),
    className: `form-control form-control-sm${wrong ? ' is-invalid' : ''}`,
  }

  if (options) {
    return (
      <select {...shared} className={`form-select form-select-sm${wrong ? ' is-invalid' : ''}`}>
        {/* The value that was sent is kept as an option even when it is not in
            the list — that is why the row failed, and dropping it silently
            would make the cell look already-answered. */}
        <option value="">Choose…</option>
        {value && !options.some((entry) => entry.value === value) && (
          <option value={value}>{value} — not in your list</option>
        )}
        {/* Index in the key as well as the value: the server deduplicates
            these, but a reference list is company data and this must not be
            the thing that breaks if a new one ever repeats itself. */}
        {options.map((entry, index) => (
          <option key={`${entry.value}-${index}`} value={entry.value}>{entry.label}</option>
        ))}
      </select>
    )
  }

  if (LONG_TEXT.has(column.key)) {
    return <textarea {...shared} rows={2} />
  }

  return <input {...shared} type="text" />
}

const BulkFixPanel = ({ api, job, onDone, onCancel }) => {
  const [form, setForm] = useState(null)
  const [edits, setEdits] = useState({})
  const [dropped, setDropped] = useState(() => new Set())
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    setLoading(true)
    api.fixForm(job.id)
      .then((payload) => {
        if (!live) return
        const data = payload?.data || null
        setForm(data)
        // Seeded from the raw values so an untouched cell still travels: the
        // server replaces the row wholesale, it does not merge.
        setEdits(Object.fromEntries(
          (data?.rows || []).map((row) => [row.id, { ...row.values }]),
        ))
      })
      .catch((caught) => live && setError(caught.message || 'Those rows could not be loaded.'))
      .finally(() => live && setLoading(false))
    return () => { live = false }
  }, [api, job.id])

  const columns = useMemo(() => form?.columns?.rows || [], [form])
  const rows = useMemo(
    () => (form?.rows || []).filter((row) => !dropped.has(row.id)),
    [form, dropped],
  )

  const change = useCallback((rowId, key, value) => {
    setEdits((current) => ({ ...current, [rowId]: { ...current[rowId], [key]: value } }))
  }, [])

  /**
   * Apply one cell's value to every other row that failed on the same field
   * for the same reason.
   *
   * Eighteen rows rejected for `Sqm` is one decision, not eighteen. Without
   * this the panel is technically a way forward and practically still a wall.
   */
  const applyToAll = useCallback((rowId, key) => {
    const value = edits[rowId]?.[key]
    if (value === undefined) return
    const sameProblem = (form?.rows || []).filter(
      (row) => erroringFields(row).has(key)
        && String(row.values?.[key] ?? '') === String(form.rows.find((r) => r.id === rowId)?.values?.[key] ?? ''),
    )
    setEdits((current) => {
      const next = { ...current }
      sameProblem.forEach((row) => { next[row.id] = { ...next[row.id], [key]: value } })
      return next
    })
    showToast(`Applied to ${sameProblem.length} row(s).`, 'success')
  }, [edits, form])

  const submit = useCallback(async () => {
    setSending(true)
    setError('')
    try {
      const payload = rows.map((row) => edits[row.id] || row.values)
      const answer = await api.submitFix(job.id, payload)
      showToast(`${payload.length} corrected row(s) sent for checking.`, 'success')
      onDone?.(answer?.data || null)
    } catch (caught) {
      setError(caught.message || 'Those corrections could not be sent.')
    } finally {
      setSending(false)
    }
  }, [api, job.id, rows, edits, onDone])

  if (loading) {
    return (
      <div className="p-3 text-center">
        <Spinner animation="border" size="sm" />
        <span className="ms-2 fs-13">Loading the rows that need fixing…</span>
      </div>
    )
  }

  if (error && !form) {
    return <div className="p-3 text-danger fs-13">{error}</div>
  }

  return (
    <div className="p-2">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <span className="fs-13">
          <strong>{rows.length}</strong> row(s) to correct. They will be checked
          again before anything is created.
        </span>
        <div className="d-flex gap-2">
          <AppButton variant="secondary" onClick={onCancel} disabled={sending}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            onClick={submit}
            disabled={sending || !rows.length}
            loading={sending}
          >
            {`Re-check ${rows.length} row(s)`}
          </AppButton>
        </div>
      </div>

      {!!error && <div className="alert alert-danger py-2 px-3 fs-13">{error}</div>}

      <div className="d-flex flex-column gap-3" style={{ maxHeight: 420, overflowY: 'auto' }}>
        {rows.map((row) => {
          const wrong = erroringFields(row)
          const values = edits[row.id] || row.values
          return (
            <div key={row.id} className="border rounded p-2">
              <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                <div className="fs-12">
                  <span className="badge bg-secondary-subtle text-secondary-emphasis me-2">
                    Row {row.row_number}
                  </span>
                  {(row.errors_list || []).map((entry, index) => (
                    <span key={index} className="text-danger">
                      {index ? ' · ' : ''}
                      {entry.message}
                    </span>
                  ))}
                </div>
                {/* Leaving a row out is a legitimate answer: some rejected rows
                    are section headings the reader picked up, and no correction
                    makes them into line items. */}
                <AppButton
                  variant="soft-secondary"
                  title="Leave this row out"
                  onClick={() => setDropped((current) => new Set(current).add(row.id))}
                  disabled={sending}
                >
                  <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-14" />
                </AppButton>
              </div>

              <div className="row g-2">
                {columns.map((column) => {
                  const options = optionsFor(column, form.references, values)
                  const isWrong = wrong.has(column.key)
                  const wide = LONG_TEXT.has(column.key)
                  return (
                    <div key={column.key} className={wide ? 'col-12' : 'col-md-4 col-sm-6'}>
                      <label className="form-label fs-12 mb-1 d-flex align-items-center gap-1">
                        {column.header}
                        {column.required && <span className="text-danger">*</span>}
                        {isWrong && (
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 fs-12"
                            onClick={() => applyToAll(row.id, column.key)}
                            title="Use this value for every row that failed the same way"
                          >
                            apply to all
                          </button>
                        )}
                      </label>
                      <Cell
                        column={column}
                        value={values?.[column.key]}
                        options={options}
                        wrong={isWrong}
                        disabled={sending}
                        onChange={(key, value) => change(row.id, key, value)}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default BulkFixPanel
