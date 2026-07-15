'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { vendorApi } from '../utils/vendorApi'

/**
 * Assign a vendor type (or edit an existing assignment's dynamic attributes).
 * `assign-type` is an upsert on the backend, so one modal covers both.
 */
const TypeAssignModal = ({ show, onHide, vendorId, companyId, assignment, onSaved }) => {
  const isEdit = Boolean(assignment)

  const [typeOptions, setTypeOptions] = useState([])
  const [typeId, setTypeId] = useState('')
  const [attributes, setAttributes] = useState([])
  const [values, setValues] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show || !companyId) return
    ;(async () => {
      try {
        const types = await vendorApi.types.dropdown(companyId)
        setTypeOptions(Array.isArray(types) ? types : [])
      } catch (err) {
        showToast(err.message || 'Failed to load vendor types', 'danger')
      }
    })()
  }, [show, companyId])

  useEffect(() => {
    if (!show) return
    if (isEdit) {
      setTypeId(String(assignment.vendor_type))
      setAttributes(assignment.attributes || [])
      setValues(assignment.values || {})
    } else {
      setTypeId(''); setAttributes([]); setValues({})
    }
  }, [show, isEdit, assignment])

  const onSelectType = useCallback(async (id) => {
    setTypeId(id)
    setValues({})
    setAttributes([])
    if (!id) return
    try {
      const detail = await vendorApi.types.detail(id, companyId)
      setAttributes(detail?.attributes || [])
    } catch (err) {
      showToast(err.message || 'Failed to load attributes', 'danger')
    }
  }, [companyId])

  const typeOpts = useMemo(
    () => typeOptions.map((t) => ({ value: String(t.id), label: `${t.name} (${t.code})` })),
    [typeOptions],
  )

  const setVal = (key, v) => setValues((s) => ({ ...s, [key]: v }))

  const renderAttr = (attr) => {
    const value = values[attr.key] ?? ''
    if (attr.data_type === 'BOOLEAN') {
      return <Form.Check checked={!!values[attr.key]} onChange={(e) => setVal(attr.key, e.target.checked)} />
    }
    if (attr.data_type === 'SELECT' || attr.data_type === 'MULTISELECT') {
      const opts = (attr.options || []).map((o) => ({ value: o, label: String(o) }))
      return (
        <UniversalSearchableDropdown
          options={opts}
          value={value}
          isMulti={attr.data_type === 'MULTISELECT'}
          onChange={(e) => setVal(attr.key, e.target.value)}
          placeholder="Select..."
          showIcon={false}
        />
      )
    }
    const type = attr.data_type === 'NUMBER' ? 'number' : attr.data_type === 'DATE' ? 'date' : 'text'
    return <Form.Control type={type} value={value} onChange={(e) => setVal(attr.key, e.target.value)} />
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!typeId) return showToast('Select a vendor type', 'warning')
    for (const attr of attributes) {
      const v = values[attr.key]
      if (attr.is_required && (v === undefined || v === '' || v === null)) {
        return showToast(`"${attr.label}" is required`, 'warning')
      }
    }
    setSubmitting(true)
    try {
      await vendorApi.vendors.assignType(vendorId, companyId, { vendor_type: typeId, values })
      showToast(isEdit ? 'Attributes updated' : 'Vendor type assigned', 'success')
      onSaved?.()
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Form onSubmit={onSubmit}>
        <Modal.Header closeButton>
          <Modal.Title className="fs-16">{isEdit ? 'Edit Type Attributes' : 'Assign Vendor Type'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Vendor Type"
                required
                options={typeOpts}
                value={typeId}
                onChange={(e) => onSelectType(e.target.value)}
                placeholder="Select a vendor type..."
                disabled={isEdit}
                icon="solar:tag-broken"
              />
            </Col>
            {attributes.map((attr) => (
              <Col md={6} key={attr.id}>
                <Form.Label className="fs-12">
                  {attr.label}{attr.is_required && <span className="text-danger"> *</span>}
                </Form.Label>
                {renderAttr(attr)}
              </Col>
            ))}
            {typeId && attributes.length === 0 && (
              <Col md={12}>
                <div className="text-muted fs-12">This type has no additional attributes.</div>
              </Col>
            )}
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>
            {isEdit ? 'Save' : 'Assign'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default TypeAssignModal
