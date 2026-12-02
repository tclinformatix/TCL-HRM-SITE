'use client'

import { useState, useEffect, useRef } from 'react'
import { Modal, Form, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { todayDhaka } from '@/utils/dhakaDate'
import { showToast } from '@/utils/toast'

export const buildStandardLifecycleFields = ({
  needs,
  actionLabel = '',
  entityLabel = 'record',
  defaultDate,
  reversalHelpText = '',
  reasonRequired = needs === 'reject',
}) => {
  const fields = []
  if (needs === 'reverse') {
    fields.push({
      name: 'reversal_date',
      label: 'Reversal Date',
      type: 'date',
      defaultValue: defaultDate || todayDhaka(),
      helpText: reversalHelpText,
    })
  }
  fields.push({
    name: 'reason',
    label: `Reason${reasonRequired ? '' : ' (optional)'}`,
    type: 'textarea',
    rows: 2,
    required: reasonRequired,
    requiredMessage: 'A reason is required to reject.',
    placeholder: `Why are you ${String(actionLabel).toLowerCase()}ing this ${entityLabel}?`,
  })
  return fields
}

const renderFieldControl = (field, value, onChange) => {
  if (field.type === 'date') {
    return (
      <UniversalDatePicker
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }

  if (field.type === 'dropdown') {
    return (
      <UniversalSearchableDropdown
        label={field.label}
        options={field.options || []}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder || 'Select...'}
        showIcon={false}
      />
    )
  }

  if (field.type === 'number') {
    return (
      <Form.Control
        type="number"
        step={field.step}
        min={field.min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder}
      />
    )
  }

  if (field.type === 'textarea') {
    return (
      <Form.Control
        as="textarea"
        rows={field.rows ?? 2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder}
      />
    )
  }

  return (
    <Form.Control
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.placeholder}
    />
  )
}

/**
 * Shared modal for single-record lifecycle transitions requiring extra input
 * (reversal dates, clearing dates, bounce reasons/fees, settlement refs, reasons).
 */
const LifecycleActionModal = ({
  action,
  onHide,
  onDone,
  showAlert,
  resolveTitle,
  resolveSubtitle,
  resolveFields,
  onSubmit,
  resolveSubmitVariant = () => 'primary',
  submitIcon = 'solar:check-circle-broken',
  cancelLabel = 'Close',
  cancelVariant = 'secondary',
  errorDisplay = 'inline',
}) => {
  const [values, setValues] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const resolveFieldsRef = useRef(resolveFields)
  resolveFieldsRef.current = resolveFields

  useEffect(() => {
    if (!action) return
    const nextFields = resolveFieldsRef.current?.(action) || []
    const nextValues = {}
    for (const field of nextFields) {
      nextValues[field.name] = field.defaultValue ?? ''
    }
    setValues(nextValues)
    setError('')
    setBusy(false)
  }, [action])

  if (!action) return null

  const fields = resolveFields?.(action) || []
  const modalTitle = typeof resolveTitle === 'function' ? resolveTitle(action) : action.label
  const modalSubtitle = typeof resolveSubtitle === 'function' ? resolveSubtitle(action) : null
  const submitVariant =
    typeof resolveSubmitVariant === 'function' ? resolveSubmitVariant(action) : resolveSubmitVariant

  const handleFieldChange = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }))
  }

  const handleFormSubmit = async (ev) => {
    ev.preventDefault()

    for (const field of fields) {
      if (field.required && !String(values[field.name] ?? '').trim()) {
        const message = field.requiredMessage || `${field.label || field.name} is required.`
        if (errorDisplay === 'toast') {
          showToast(message, 'danger')
        } else {
          setError(message)
        }
        return
      }
    }

    try {
      setBusy(true)
      setError('')
      await onSubmit(action, values)
      showAlert?.(`${action.label} done`, 'success')
      onDone?.()
    } catch (err) {
      const msg = err?.message || 'An error occurred'
      if (errorDisplay === 'toast') {
        showToast(msg, 'danger')
      } else {
        setError(msg)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={!!action} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>{modalTitle}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleFormSubmit}>
        <Modal.Body>
          {errorDisplay === 'inline' && error && <Alert variant="danger">{error}</Alert>}
          {modalSubtitle && <p className="text-muted small">{modalSubtitle}</p>}

          {fields.map((field, index) => (
            <Form.Group
              key={field.name}
              className={index < fields.length - 1 ? 'mb-2' : fields.length > 1 ? 'mb-2' : 'mb-0'}
            >
              {field.type !== 'dropdown' && field.label && <Form.Label>{field.label}</Form.Label>}
              {renderFieldControl(field, values[field.name] ?? '', (val) =>
                handleFieldChange(field.name, val)
              )}
              {field.helpText && <Form.Text className="text-muted">{field.helpText}</Form.Text>}
            </Form.Group>
          ))}
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant={cancelVariant} onClick={onHide} disabled={busy}>
            {cancelLabel}
          </AppButton>
          <AppButton variant={submitVariant} type="submit" disabled={busy}>
            {busy ? (
              <>
                <Spinner animation="border" size="sm" className="" />
                Working…
              </>
            ) : (
              <>
                {submitIcon && <IconifyIcon icon={submitIcon} className="" />}
                Confirm {action.label}
              </>
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default LifecycleActionModal
