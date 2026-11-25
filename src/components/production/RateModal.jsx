'use client'

import { useEffect, useState } from 'react'
import { Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { Field } from '@/components/sales/SalesDocumentModal'
import { showToast } from '@/utils/toast'
import { workCenterApi } from './productionApi'
import { RATE_BASES, money, rateTotal } from './productionHelpers'

const EMPTY = { valid_from: '', rate_basis: 'PER_HOUR', labour_rate: '0', machine_rate: '0', overhead_rate: '0', remarks: '' }

/** Add a rate (from a date) or correct an existing one. */
const RateModal = ({ show, onHide, workCenterId, rate, onSaved }) => {
  const [form, setForm] = useState(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  useEffect(() => {
    if (!show) return
    setForm(rate ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, String(rate[k] ?? '')])) : { ...EMPTY, valid_from: new Date().toISOString().slice(0, 10) })
  }, [show, rate])

  const handleSubmit = async () => {
    if (!form.valid_from) return showToast('Give the date the rate starts.', 'warning')
    setSubmitting(true)
    try {
      const res = rate ? await workCenterApi.updateRate(workCenterId, rate.id, form) : await workCenterApi.addRate(workCenterId, form)
      showToast(res?.message || 'Saved', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const unit = form.rate_basis === 'PER_UNIT' ? 'per unit' : 'per hour'
  const amount = (key, label) => (
    <Field label={`${label} (${unit})`} md={4}>
      <Form.Control size="sm" type="number" min="0" step="0.001" value={form[key]} onChange={(e) => set(key, e.target.value)} />
    </Field>
  )

  return (
    <AppModal show={show} onHide={onHide} title={rate ? 'Edit Rate' : 'New Rate'} size="lg" onSubmit={handleSubmit}
      submitLabel={rate ? 'Save Changes' : 'Add Rate'} submitting={submitting}>
      <Row className="g-3">
        <Field label="Valid From" required md={4}><Form.Control size="sm" type="date" value={form.valid_from} onChange={(e) => set('valid_from', e.target.value)} /></Field>
        <Field label="Charged" required md={4}>
          <UniversalSearchableDropdown options={RATE_BASES} value={form.rate_basis} onChange={(e) => set('rate_basis', e.target.value)} showIcon={false} />
        </Field>
        <Field label="Total" md={4}><div className="form-control form-control-sm bg-light font-monospace">{money(rateTotal(form))} {unit}</div></Field>
        {amount('labour_rate', 'Labour')}
        {amount('machine_rate', 'Machine')}
        {amount('overhead_rate', 'Overhead')}
        <Field label="Remarks" md={12}><Form.Control size="sm" value={form.remarks} onChange={(e) => set('remarks', e.target.value)} /></Field>
        <div className="text-muted fs-12">A rate applies from its date until the next rate starts. Per-hour rates are charged on setup + run hours; per-unit rates on the quantity produced.</div>
      </Row>
    </AppModal>
  )
}

export default RateModal
