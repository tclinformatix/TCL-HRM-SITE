'use client'

import { useEffect, useState } from 'react'
import { Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { Field, Section } from '@/components/sales/SalesDocumentModal'
import { showToast } from '@/utils/toast'
import { mrpApi } from './productionApi'

const today = () => new Date().toISOString().slice(0, 10)
const EMPTY = { as_of: '', horizon_date: '', warehouse: '', include_reorder_level: false, remarks: '' }

/** Net open demand against stock and incoming supply; the run is saved with its shortage lines. */
const MrpRunModal = ({ show, onHide, company, onSaved }) => {
  const [form, setForm] = useState(EMPTY)
  const [warehouses, setWarehouses] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    if (!show || !company) return
    setForm({ ...EMPTY, as_of: today() })
    mrpApi.lookups(company)
      .then((res) => setWarehouses(res?.data?.warehouses || []))
      .catch((err) => showToast(err.message || 'Failed to load warehouses', 'danger'))
  }, [show, company])

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const res = await mrpApi.run({ company, ...form })
      showToast(res?.message || 'MRP run complete', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'MRP run failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal show={show} onHide={onHide} title="Run MRP" size="lg" onSubmit={handleSubmit} submitLabel="Run MRP" submitting={submitting}>
      <Row className="g-3">
        <Section title="Planning Run" icon="solar:routing-2-broken" />
        <Field label="Run Date" required md={4}><Form.Control size="sm" type="date" value={form.as_of} onChange={(e) => set('as_of', e.target.value)} /></Field>
        <Field label="Horizon" md={4} hint="Demand dated after this is left out.">
          <Form.Control size="sm" type="date" min={form.as_of} value={form.horizon_date} onChange={(e) => set('horizon_date', e.target.value)} />
        </Field>
        <Field label="Warehouse" md={4} hint="Empty plans the whole company.">
          <UniversalSearchableDropdown options={warehouses.map((w) => ({ value: String(w.id), label: `${w.code} - ${w.name}` }))}
            value={form.warehouse} onChange={(e) => set('warehouse', e.target.value)} placeholder="All warehouses" showIcon={false} />
        </Field>
        <Field label="Remarks" md={8}><Form.Control size="sm" value={form.remarks} onChange={(e) => set('remarks', e.target.value)} /></Field>
        <Field label=" " md={4}>
          <Form.Check type="switch" id="mrp-reorder" label="Top up to minimum stock levels" checked={form.include_reorder_level}
            onChange={(e) => set('include_reorder_level', e.target.checked)} />
        </Field>
      </Row>
      <div className="text-muted fs-12 mt-2">
        Demand: open sales order lines, components of open production orders and (optionally) minimum stock levels. Supply: stock available to
        promise, open production orders and open requisitions. Producible shortages are exploded through their BOM level by level.
      </div>
    </AppModal>
  )
}

export default MrpRunModal
