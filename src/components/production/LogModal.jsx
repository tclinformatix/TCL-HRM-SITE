'use client'

import { useEffect, useState } from 'react'
import { Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { Field, Section } from '@/components/sales/SalesDocumentModal'
import { showToast } from '@/utils/toast'
import { operationLogApi } from './productionApi'

const today = () => new Date().toISOString().slice(0, 10)
const EMPTY = { operation: '', log_date: '', labour_hours: '', machine_hours: '', output_quantity: '', remarks: '' }

/** Log hours and output on an operation; the ERP absorbs conversion at the work center's rate on the date. */
const LogModal = ({ show, onHide, order, onSaved }) => {
  const [form, setForm] = useState(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    if (show) setForm({ ...EMPTY, log_date: today(), operation: order?.operations?.[0]?.id || '' })
  }, [show, order])

  const operation = order?.operations?.find((o) => o.id === form.operation)

  const handleSubmit = async () => {
    if (!form.operation) return showToast('Choose the operation.', 'warning')
    if (![form.labour_hours, form.machine_hours, form.output_quantity].some((v) => Number(v) > 0)) return showToast('Enter hours or output.', 'warning')
    setSubmitting(true)
    try {
      const res = await operationLogApi.create({ order: order.id, ...form })
      showToast(res?.message || 'Logged', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const number = (key) => <Form.Control size="sm" type="number" min="0" step="0.01" value={form[key]} onChange={(e) => set(key, e.target.value)} />
  return (
    <AppModal show={show} onHide={onHide} title={`Log Operation — ${order?.order_no || ''}`} size="lg"
      onSubmit={handleSubmit} submitLabel="Post Log" submitting={submitting}>
      <Row className="g-3">
        <Section title="Operation Log" icon="solar:clock-circle-broken" />
        <Field label="Operation" required md={8} hint={operation ? `${operation.work_center_name} · planned ${Number(operation.planned_hours)} h, logged ${Number(operation.actual_labour_hours)} h labour so far` : undefined}>
          <UniversalSearchableDropdown options={(order?.operations || []).map((o) => ({ value: o.id, label: `${o.sequence} · ${o.name} @ ${o.work_center_name}` }))}
            value={form.operation} onChange={(e) => set('operation', e.target.value)} placeholder="Select operation" showIcon={false} />
        </Field>
        <Field label="Date" required md={4}><Form.Control size="sm" type="date" max={today()} value={form.log_date} onChange={(e) => set('log_date', e.target.value)} /></Field>
        <Field label="Labour Hours" md={4}>{number('labour_hours')}</Field>
        <Field label="Machine Hours" md={4}>{number('machine_hours')}</Field>
        <Field label={`Output (${order?.uom_symbol || ''})`} md={4} hint="Per-unit work centers charge on this.">{number('output_quantity')}</Field>
        <Field label="Remarks" md={12}><Form.Control size="sm" value={form.remarks} onChange={(e) => set('remarks', e.target.value)} /></Field>
      </Row>
      <div className="text-muted fs-12 mt-2">
        Per-hour rates charge labour on labour hours, machine on machine hours and overhead on machine hours (labour hours when no machine ran).
      </div>
    </AppModal>
  )
}

export default LogModal
