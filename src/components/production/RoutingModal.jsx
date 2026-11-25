'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Row, Table } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { Field, Section } from '@/components/sales/SalesDocumentModal'
import { showToast } from '@/utils/toast'
import { routingApi } from './productionApi'

const EMPTY = { name: '', item: '', is_active: true, remarks: '' }
const nextSequence = (ops) => (ops.length ? Math.max(...ops.map((o) => Number(o.sequence) || 0)) + 10 : 10)
const emptyOp = (ops) => ({ sequence: String(nextSequence(ops)), name: '', work_center: '', setup_hours: '0', run_hours_per_unit: '0', is_milestone: false })

/** Create / edit a routing and its operations (replaced on save). A routing an approved BOM uses is read-only. */
const RoutingModal = ({ show, onHide, companyId, routingId, onSaved }) => {
  const isEdit = Boolean(routingId)
  const [form, setForm] = useState(EMPTY)
  const [ops, setOps] = useState([])
  const [inUse, setInUse] = useState(false)
  const [lookups, setLookups] = useState({})
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    if (!show || !companyId) return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const [lookupRes, detailRes] = await Promise.all([routingApi.lookups(companyId), isEdit ? routingApi.detail(routingId) : null])
        if (cancelled) return
        setLookups(lookupRes?.data || {})
        const doc = detailRes?.data
        if (doc) {
          setForm({ name: doc.name, item: doc.item || '', is_active: doc.is_active, remarks: doc.remarks || '' })
          setOps(doc.operations.map((o) => ({ ...o, sequence: String(o.sequence), setup_hours: String(o.setup_hours), run_hours_per_unit: String(o.run_hours_per_unit) })))
          setInUse(doc.in_use)
        } else {
          setForm(EMPTY)
          setOps([emptyOp([])])
          setInUse(false)
        }
      } catch (err) {
        showToast(err.message || 'Failed to load routing', 'danger')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [show, companyId, routingId, isEdit])

  const setOp = (index, patch) => setOps((list) => list.map((o, i) => (i === index ? { ...o, ...patch } : o)))

  const handleSubmit = async () => {
    if (!form.name.trim()) return showToast('Name the routing.', 'warning')
    const rows = ops.filter((o) => o.work_center || o.name)
    if (!inUse) {
      if (!rows.length) return showToast('Add at least one operation.', 'warning')
      if (rows.some((o) => !o.name || !o.work_center || o.sequence === '')) return showToast('Every operation needs a sequence, a name and a work center.', 'warning')
    }
    const payload = { company: companyId, name: form.name, is_active: form.is_active, remarks: form.remarks }
    if (!inUse) {
      payload.item = form.item || null
      payload.operations = rows.map(({ sequence, name, work_center, setup_hours, run_hours_per_unit, is_milestone, description }) => ({
        sequence: Number(sequence), name, work_center, setup_hours: setup_hours || 0, run_hours_per_unit: run_hours_per_unit || 0, is_milestone: Boolean(is_milestone), description: description || '',
      }))
    }
    setSubmitting(true)
    try {
      const res = isEdit ? await routingApi.update(routingId, payload) : await routingApi.create(payload)
      showToast(res?.message || 'Saved', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const workCenters = (lookups.work_centers || []).map((w) => ({ value: String(w.id), label: `${w.name} (${w.code})` }))
  const items = (lookups.items || []).map((i) => ({ value: String(i.id), label: `${i.name} (${i.sku})` }))

  return (
    <AppModal show={show} onHide={onHide} title={isEdit ? 'Edit Routing' : 'New Routing'} size="xl"
      onSubmit={handleSubmit} submitLabel={isEdit ? 'Save Changes' : 'Create Routing'} submitting={submitting} loading={loading}>
      <Row className="g-3">
        <Section title="Routing" icon="solar:routing-2-broken" />
        <Field label="Name" required md={5}><Form.Control size="sm" value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="For Item" md={4} hint="Leave blank for a routing any item may use.">
          <UniversalSearchableDropdown options={items} value={form.item ? String(form.item) : ''} onChange={(e) => set('item', e.target.value)}
            placeholder="Any producible item" showIcon={false} disabled={inUse} />
        </Field>
        <Field label="Status" md={3}>
          <Form.Check type="switch" id="routing-active" label={form.is_active ? 'Active' : 'Inactive'} checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
        </Field>
        <Field label="Remarks" md={12}><Form.Control size="sm" as="textarea" rows={2} value={form.remarks} onChange={(e) => set('remarks', e.target.value)} /></Field>

        <Section title="Operations" icon="solar:list-check-broken" />
        {inUse && <Col xs={12}><div className="alert alert-warning fs-13 mb-0">An approved or pending BOM uses this routing, so its operations are fixed. Copy the routing to change them.</div></Col>}
        <Col xs={12}>
          <div className="table-responsive">
            <Table bordered size="sm" className="align-middle fs-13 mb-2">
              <thead className="table-light">
                <tr><th style={{ width: 90 }}>Seq.</th><th style={{ minWidth: 180 }}>Operation</th><th style={{ minWidth: 220 }}>Work Center</th><th style={{ width: 120 }}>Setup h</th><th style={{ width: 140 }}>Run h / unit</th><th style={{ width: 90 }} className="text-center">Milestone</th>{!inUse && <th style={{ width: 40 }} />}</tr>
              </thead>
              <tbody>
                {ops.map((op, i) => (
                  <tr key={i}>
                    <td><Form.Control size="sm" type="number" min="1" value={op.sequence} disabled={inUse} onChange={(e) => setOp(i, { sequence: e.target.value })} /></td>
                    <td><Form.Control size="sm" value={op.name} disabled={inUse} onChange={(e) => setOp(i, { name: e.target.value })} /></td>
                    <td>
                      <UniversalSearchableDropdown options={workCenters} value={op.work_center ? String(op.work_center) : ''} onChange={(e) => setOp(i, { work_center: e.target.value })}
                        placeholder="Select work center" showIcon={false} disabled={inUse} />
                    </td>
                    <td><Form.Control size="sm" type="number" min="0" step="0.001" value={op.setup_hours} disabled={inUse} onChange={(e) => setOp(i, { setup_hours: e.target.value })} /></td>
                    <td><Form.Control size="sm" type="number" min="0" step="0.000001" value={op.run_hours_per_unit} disabled={inUse} onChange={(e) => setOp(i, { run_hours_per_unit: e.target.value })} /></td>
                    <td className="text-center"><Form.Check checked={Boolean(op.is_milestone)} disabled={inUse} onChange={(e) => setOp(i, { is_milestone: e.target.checked })} aria-label="Milestone" /></td>
                    {!inUse && (
                      <td className="text-center">
                        <button type="button" className="btn btn-link text-danger p-0" aria-label="Remove operation" onClick={() => setOps((l) => l.filter((_, idx) => idx !== i))}>
                          <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          {!inUse && <AppButton size="sm" variant="soft-primary" icon="solar:add-circle-broken" onClick={() => setOps((l) => [...l, emptyOp(l)])}>Add Operation</AppButton>}
          <div className="text-muted fs-12 mt-2">Setup hours are charged once per production order; run hours per unit of output in the item&apos;s base unit.</div>
        </Col>
      </Row>
    </AppModal>
  )
}

export default RoutingModal
