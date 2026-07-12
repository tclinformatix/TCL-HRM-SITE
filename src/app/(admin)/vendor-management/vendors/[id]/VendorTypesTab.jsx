'use client'

import { useState, useEffect, useCallback } from 'react'
import { Row, Col, Form, Button, Table, Badge } from 'react-bootstrap'
import { vendorApi } from '../utils/vendorApi'

/**
 * Assign vendor types and fill in each type's dynamic attributes. The attribute
 * form is rendered from the selected type's schema (fetched on demand).
 */
const VendorTypesTab = ({ vendorId, companyId, assignments, onChanged, showAlert }) => {
  const [typeOptions, setTypeOptions] = useState([])
  const [selectedType, setSelectedType] = useState('')
  const [attributes, setAttributes] = useState([])
  const [values, setValues] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    ;(async () => {
      try {
        const res = await vendorApi.types.dropdown(companyId)
        setTypeOptions(Array.isArray(res) ? res : [])
      } catch (err) {
        showAlert(err.message || 'Failed to load vendor types', 'danger')
      }
    })()
  }, [companyId, showAlert])

  const onSelectType = useCallback(async (typeId) => {
    setSelectedType(typeId)
    setValues({})
    setAttributes([])
    if (!typeId) return
    try {
      const detail = await vendorApi.types.detail(typeId, companyId)
      setAttributes(detail?.attributes || [])
    } catch (err) {
      showAlert(err.message || 'Failed to load type attributes', 'danger')
    }
  }, [companyId, showAlert])

  const setVal = (key, v) => setValues((s) => ({ ...s, [key]: v }))

  const onAssign = async () => {
    if (!selectedType) { showAlert('Select a vendor type', 'danger'); return }
    setSaving(true)
    try {
      await vendorApi.vendors.assignType(vendorId, companyId, { vendor_type: selectedType, values })
      showAlert('Vendor type assigned', 'success')
      setSelectedType(''); setAttributes([]); setValues({})
      onChanged?.()
    } catch (err) {
      showAlert(err.message || 'Assign failed', 'danger')
    } finally {
      setSaving(false)
    }
  }

  const onRemove = async (assignmentId) => {
    try {
      await vendorApi.vendors.removeType(vendorId, companyId, assignmentId)
      showAlert('Type removed', 'success')
      onChanged?.()
    } catch (err) {
      showAlert(err.message || 'Remove failed', 'danger')
    }
  }

  const renderAttr = (attr) => {
    const v = values[attr.key] ?? ''
    if (attr.data_type === 'BOOLEAN') {
      return <Form.Check checked={!!values[attr.key]} onChange={(e) => setVal(attr.key, e.target.checked)} />
    }
    if (attr.data_type === 'SELECT') {
      return (
        <Form.Select value={v} onChange={(e) => setVal(attr.key, e.target.value)}>
          <option value="">— select —</option>
          {(attr.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
        </Form.Select>
      )
    }
    if (attr.data_type === 'MULTISELECT') {
      const arr = Array.isArray(values[attr.key]) ? values[attr.key] : []
      const toggle = (o) => setVal(attr.key, arr.includes(o) ? arr.filter((x) => x !== o) : [...arr, o])
      return (
        <div>{(attr.options || []).map((o) => (
          <Form.Check inline key={o} label={o} checked={arr.includes(o)} onChange={() => toggle(o)} />
        ))}</div>
      )
    }
    const type = attr.data_type === 'NUMBER' ? 'number' : attr.data_type === 'DATE' ? 'date' : 'text'
    return <Form.Control type={type} value={v} onChange={(e) => setVal(attr.key, e.target.value)} />
  }

  return (
    <div>
      <Table size="sm" className="mb-4">
        <thead>
          <tr><th>Type</th><th>Attributes</th><th className="text-end">Action</th></tr>
        </thead>
        <tbody>
          {assignments.length === 0 && <tr><td colSpan={3} className="text-muted text-center py-3">No types assigned.</td></tr>}
          {assignments.map((a) => (
            <tr key={a.id}>
              <td><Badge bg="info">{a.vendor_type_code}</Badge> <span className="ms-1">{a.vendor_type_name}</span></td>
              <td>
                {Object.keys(a.values || {}).length
                  ? Object.entries(a.values).map(([k, val]) => <div key={k} className="small"><strong>{k}:</strong> {String(Array.isArray(val) ? val.join(', ') : val)}</div>)
                  : <span className="text-muted">—</span>}
              </td>
              <td className="text-end"><Button size="sm" variant="outline-danger" onClick={() => onRemove(a.id)}>Remove</Button></td>
            </tr>
          ))}
        </tbody>
      </Table>

      <div className="border rounded p-3 bg-light-subtle">
        <h6 className="mb-3">Assign a type</h6>
        <Row className="g-2">
          <Col md={5}>
            <Form.Label>Vendor Type</Form.Label>
            <Form.Select value={selectedType} onChange={(e) => onSelectType(e.target.value)}>
              <option value="">— select —</option>
              {typeOptions.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}
            </Form.Select>
          </Col>
        </Row>
        {attributes.length > 0 && (
          <Row className="g-2 mt-2">
            {attributes.map((attr) => (
              <Col md={4} key={attr.id}>
                <Form.Label className="small">{attr.label}{attr.is_required && <span className="text-danger"> *</span>}</Form.Label>
                {renderAttr(attr)}
              </Col>
            ))}
          </Row>
        )}
        <div className="mt-3">
          <Button variant="primary" size="sm" onClick={onAssign} disabled={saving || !selectedType}>{saving ? 'Saving…' : 'Assign Type'}</Button>
        </div>
      </div>
    </div>
  )
}

export default VendorTypesTab
