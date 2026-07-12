'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Row, Col, Form, Button, Table, Badge, Modal } from 'react-bootstrap'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import { vendorApi } from '../vendors/utils/vendorApi'
import { toArray, toOpt, DATA_TYPES } from '../vendors/utils/helper'

const VendorTypeManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(false)

  const [typeModal, setTypeModal] = useState(false)
  const [typeForm, setTypeForm] = useState({ code: '', name: '', description: '', is_active: true })

  const [attrModal, setAttrModal] = useState(false)
  const [activeType, setActiveType] = useState(null)
  const [attrForm, setAttrForm] = useState({ key: '', label: '', data_type: 'TEXT', is_required: false, options: '', order: 0 })

  const companyId = searchParams.get('company') || ''

  useEffect(() => {
    ;(async () => {
      try {
        const data = await vendorApi.lookups.companies()
        const list = toArray(data?.companies ?? data)
        setCompanies(list)
        const current = searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company: String(list[0].id) })
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load companies', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const loadTypes = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const res = await vendorApi.types.fetch(companyId)
      setTypes(toArray(res?.results ?? res))
    } catch (err) {
      showAlert(err.message || 'Failed to load vendor types', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, showAlert])

  useEffect(() => { loadTypes() }, [loadTypes])

  const companyOptions = useMemo(() => toOpt(companies, (c) => String(c.id), (c) => c.company_name), [companies])

  const saveType = async (e) => {
    e.preventDefault()
    try {
      await vendorApi.types.create(companyId, typeForm)
      showAlert('Vendor type created', 'success')
      setTypeModal(false); setTypeForm({ code: '', name: '', description: '', is_active: true })
      loadTypes()
    } catch (err) {
      showAlert(err.message || 'Create failed', 'danger')
    }
  }

  const openAttrs = async (type) => {
    try {
      const detail = await vendorApi.types.detail(type.id, companyId)
      setActiveType(detail)
      setAttrModal(true)
    } catch (err) {
      showAlert(err.message || 'Failed to load type', 'danger')
    }
  }

  const refreshActiveType = async () => {
    const detail = await vendorApi.types.detail(activeType.id, companyId)
    setActiveType(detail)
  }

  const addAttr = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...attrForm,
        options: attrForm.options ? attrForm.options.split(',').map((s) => s.trim()).filter(Boolean) : [],
      }
      await vendorApi.types.upsertAttribute(activeType.id, companyId, payload)
      showAlert('Attribute saved', 'success')
      setAttrForm({ key: '', label: '', data_type: 'TEXT', is_required: false, options: '', order: 0 })
      await refreshActiveType()
      loadTypes()
    } catch (err) {
      showAlert(err.message || 'Save failed', 'danger')
    }
  }

  const removeAttr = async (attributeId) => {
    try {
      await vendorApi.types.deleteAttribute(activeType.id, companyId, attributeId)
      await refreshActiveType()
      loadTypes()
    } catch (err) {
      showAlert(err.message || 'Delete failed', 'danger')
    }
  }

  const deleteType = async (type) => {
    if (!window.confirm(`Delete vendor type "${type.name}"?`)) return
    try {
      await vendorApi.types.remove(type.id, companyId)
      showAlert('Vendor type deleted', 'success')
      loadTypes()
    } catch (err) {
      showAlert(err.message || 'Delete failed', 'danger')
    }
  }

  if (initLoading) return <LoadingComponent subName="Vendor Management" title="Vendor Types" message="Loading companies…" />

  return (
    <div>
      <div className="p-3 border-bottom bg-light-subtle">
        <Row className="g-2 align-items-end">
          <Col md={4}>
            <Form.Label className="small text-muted mb-1">Company</Form.Label>
            <Form.Select value={companyId} onChange={(e) => patchUrl({ company: e.target.value })}>
              {companyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Form.Select>
          </Col>
          <Col md={8} className="text-end">
            <Button variant="primary" onClick={() => setTypeModal(true)} disabled={!companyId || !uiPermissions.canCreate}>+ New Type</Button>
          </Col>
        </Row>
      </div>

      <div className="p-3">
        {loading ? <div className="text-center py-4">Loading…</div> : (
          <Table hover responsive className="align-middle mb-0">
            <thead><tr><th>Code</th><th>Name</th><th>Attributes</th><th>System</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
            <tbody>
              {types.length === 0 && <tr><td colSpan={6} className="text-center text-muted py-4">No vendor types.</td></tr>}
              {types.map((t) => (
                <tr key={t.id}>
                  <td><Badge bg="secondary">{t.code}</Badge></td>
                  <td>{t.name}</td>
                  <td>{t.attribute_count ?? 0}</td>
                  <td>{t.is_system ? <Badge bg="info">System</Badge> : '—'}</td>
                  <td>{t.is_active ? <Badge bg="success">Active</Badge> : <Badge bg="danger">Inactive</Badge>}</td>
                  <td className="text-end">
                    <Button size="sm" variant="outline-primary" className="me-1" onClick={() => openAttrs(t)}>Attributes</Button>
                    <Button size="sm" variant="outline-danger" onClick={() => deleteType(t)} disabled={t.is_system}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>

      {/* Create type modal */}
      <Modal show={typeModal} onHide={() => setTypeModal(false)} centered>
        <Form onSubmit={saveType}>
          <Modal.Header closeButton><Modal.Title>New Vendor Type</Modal.Title></Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-2">
              <Form.Label>Code *</Form.Label>
              <Form.Control value={typeForm.code} onChange={(e) => setTypeForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} required placeholder="e.g. FABRICATOR" />
            </Form.Group>
            <Form.Group className="mb-2">
              <Form.Label>Name *</Form.Label>
              <Form.Control value={typeForm.name} onChange={(e) => setTypeForm((f) => ({ ...f, name: e.target.value }))} required />
            </Form.Group>
            <Form.Group>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={typeForm.description} onChange={(e) => setTypeForm((f) => ({ ...f, description: e.target.value }))} />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setTypeModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create</Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Attribute builder modal */}
      <Modal show={attrModal} onHide={() => setAttrModal(false)} size="lg" centered>
        <Modal.Header closeButton><Modal.Title>Attributes — {activeType?.name}</Modal.Title></Modal.Header>
        <Modal.Body>
          <Table size="sm">
            <thead><tr><th>Key</th><th>Label</th><th>Type</th><th>Required</th><th>Options</th><th></th></tr></thead>
            <tbody>
              {(activeType?.attributes || []).length === 0 && <tr><td colSpan={6} className="text-muted text-center py-2">No attributes yet.</td></tr>}
              {(activeType?.attributes || []).map((a) => (
                <tr key={a.id}>
                  <td><code>{a.key}</code></td>
                  <td>{a.label}</td>
                  <td>{a.data_type}</td>
                  <td>{a.is_required ? 'Yes' : '—'}</td>
                  <td className="small">{(a.options || []).join(', ')}</td>
                  <td className="text-end"><Button size="sm" variant="outline-danger" onClick={() => removeAttr(a.id)}>×</Button></td>
                </tr>
              ))}
            </tbody>
          </Table>

          <Form onSubmit={addAttr} className="border-top pt-3">
            <Row className="g-2">
              <Col md={3}><Form.Label className="small">Key *</Form.Label><Form.Control value={attrForm.key} onChange={(e) => setAttrForm((f) => ({ ...f, key: e.target.value }))} required placeholder="trade_license" /></Col>
              <Col md={3}><Form.Label className="small">Label *</Form.Label><Form.Control value={attrForm.label} onChange={(e) => setAttrForm((f) => ({ ...f, label: e.target.value }))} required /></Col>
              <Col md={2}>
                <Form.Label className="small">Type</Form.Label>
                <Form.Select value={attrForm.data_type} onChange={(e) => setAttrForm((f) => ({ ...f, data_type: e.target.value }))}>
                  {DATA_TYPES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                </Form.Select>
              </Col>
              <Col md={3}><Form.Label className="small">Options (comma-sep)</Form.Label><Form.Control value={attrForm.options} onChange={(e) => setAttrForm((f) => ({ ...f, options: e.target.value }))} disabled={!['SELECT', 'MULTISELECT'].includes(attrForm.data_type)} /></Col>
              <Col md={1} className="d-flex align-items-end"><Form.Check className="mb-2" label="Req" checked={attrForm.is_required} onChange={(e) => setAttrForm((f) => ({ ...f, is_required: e.target.checked }))} /></Col>
            </Row>
            <div className="mt-2 text-end"><Button size="sm" variant="primary" type="submit">Add Attribute</Button></div>
          </Form>
        </Modal.Body>
        <Modal.Footer><Button variant="secondary" onClick={() => setAttrModal(false)}>Close</Button></Modal.Footer>
      </Modal>
    </div>
  )
}

export default VendorTypeManagement
