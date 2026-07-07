'use client'

import { useState } from 'react'
import { Form, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

/**
 * UniversalSearchableDropdown + a permission-gated inline "create" affordance.
 *
 * Presentation-only regarding data: the parent owns the API call/refresh via
 * `onCreate(values)` and returns the value to auto-select. This component then
 * emits `onChange({ target: { name, value } })` so it behaves like the dropdown.
 *
 * `fields` describes the inline create inputs, e.g.
 *   [{ name: 'name', label: 'Name', placeholder: 'e.g. Kilogram' },
 *    { name: 'symbol', label: 'Symbol', placeholder: 'e.g. KG' }]
 */
const CreatableSearchSelect = ({
  // ── dropdown passthrough ──
  options = [],
  value,
  onChange,
  name,
  label,
  placeholder,
  required = false,
  disabled = false,
  showIcon = false,
  loading = false,
  // ── create affordance ──
  canCreate = false,
  fields = [],
  onCreate,
  createTitle = 'New Item',
  addButtonTitle = 'Create new',
  entityLabel = 'item',
}) => {
  const [showCreate, setShowCreate] = useState(false)
  const [values, setValues] = useState({})
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const openCreate = () => {
    const init = {}
    fields.forEach((f) => { init[f.name] = '' })
    setValues(init)
    setError('')
    setShowCreate(true)
  }

  const closeCreate = () => {
    setShowCreate(false)
    setError('')
  }

  const setField = (key, val) => setValues((prev) => ({ ...prev, [key]: val }))

  const isValid = fields.every((f) => {
    const v = String(values[f.name] ?? '').trim()
    if ((f.required ?? true) && v.length === 0) return false
    if (f.minLength && v.length < f.minLength) return false
    return true
  })

  const handleCreate = async () => {
    if (!isValid || creating || typeof onCreate !== 'function') return
    setCreating(true)
    setError('')
    try {
      const trimmed = {}
      fields.forEach((f) => { trimmed[f.name] = String(values[f.name] ?? '').trim() })
      const selectedValue = await onCreate(trimmed)
      if (selectedValue !== undefined && selectedValue !== null) {
        onChange?.({ target: { name, value: selectedValue } })
      }
      showToast(`${createTitle} created`, 'success')
      setShowCreate(false)
    } catch (err) {
      setError(err.message || `Failed to create ${entityLabel}.`)
    } finally {
      setCreating(false)
    }
  }

  const controlsDisabled = disabled || showCreate

  return (
    <>
      <UniversalSearchableDropdown
        options={options}
        value={value}
        onChange={onChange}
        name={name}
        label={label}
        placeholder={placeholder}
        required={required}
        disabled={controlsDisabled}
        showIcon={showIcon}
        loading={loading}
      />

      {canCreate && !showCreate && (
        <AppButton
          variant="link"
          size="sm"
          type="button"
          title={addButtonTitle}
          className="p-0 mt-1 text-decoration-none d-inline-flex align-items-center"
          disabled={disabled}
          onClick={openCreate}
        >
          <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
          <span>{addButtonTitle}</span>
        </AppButton>
      )}

      {showCreate && (
        <div className="border rounded p-3 mt-2 bg-light">
          <div className="fw-semibold small mb-2 text-primary">
            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />{createTitle}
          </div>
          {error && (
            <Alert variant="danger" className="mb-2 py-2 small">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />{error}
            </Alert>
          )}
          {fields.map((f, idx) => (
            <Form.Group className="mb-2" key={f.name}>
              {f.label && (
                <Form.Label className="small mb-1">
                  {f.label}{(f.required ?? true) && <span className="text-danger"> *</span>}
                </Form.Label>
              )}
              <Form.Control
                value={values[f.name] ?? ''}
                onChange={(e) => setField(f.name, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleCreate()
                  }
                }}
                placeholder={f.placeholder}
                disabled={creating}
                autoFocus={idx === 0}
              />
            </Form.Group>
          ))}
          <div className="d-flex gap-2 justify-content-end">
            <AppButton variant="secondary" size="sm" type="button" disabled={creating} onClick={closeCreate}>
              Cancel
            </AppButton>
            <AppButton variant="primary" size="sm" type="button" disabled={creating || !isValid} onClick={handleCreate}>
              {creating ? 'Saving…' : 'Save'}
            </AppButton>
          </div>
        </div>
      )}
    </>
  )
}

export default CreatableSearchSelect
