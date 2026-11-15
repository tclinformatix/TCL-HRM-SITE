'use client'

import { useEffect, useState } from 'react'
import { Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { Field, Section } from '@/components/sales/SalesDocumentModal'
import { showToast } from '@/utils/toast'
import { workCenterApi } from './productionApi'
import { DEFAULT_WORKING_DAYS, WEEKDAYS, WORK_CENTER_KINDS, toggleWorkingDay, weeklyHours } from './productionHelpers'

const EMPTY = { name: '', kind: 'MACHINE', parent: '', warehouse: '', cost_center: '', capacity_per_hour: '', capacity_uom: '', hours_per_day: '8', working_days: DEFAULT_WORKING_DAYS, is_active: true, remarks: '' }
const opts = (rows, label) => (rows || []).map((r) => ({ value: String(r.id), label: label(r) }))

/** Create / edit a work center (its rates are managed on the detail page). */
const WorkCenterModal = ({ show, onHide, companyId, workCenterId, onSaved }) => {
  const isEdit = Boolean(workCenterId)
  const [form, setForm] = useState(EMPTY)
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
        const [lookupRes, detailRes] = await Promise.all([workCenterApi.lookups(companyId), isEdit ? workCenterApi.detail(workCenterId) : null])
        if (cancelled) return
        setLookups(lookupRes?.data || {})
        const doc = detailRes?.data
        setForm(doc ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, doc[k] ?? EMPTY[k]])) : EMPTY)
      } catch (err) {
        showToast(err.message || 'Failed to load work center', 'danger')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [show, companyId, workCenterId, isEdit])

  const handleSubmit = async () => {
    if (!form.name.trim()) return showToast('Name the work center.', 'warning')
    if (!form.cost_center) return showToast('Choose the cost center its spend is booked to.', 'warning')
    if (!form.working_days?.length) return showToast('Pick at least one working day.', 'warning')
    const payload = {
      ...form,
      company: companyId,
      parent: form.parent || null,
      warehouse: form.warehouse || null,
      capacity_per_hour: form.capacity_per_hour === '' ? null : form.capacity_per_hour,
      capacity_uom: form.capacity_uom || null,
    }
    setSubmitting(true)
    try {
      const res = isEdit ? await workCenterApi.update(workCenterId, payload) : await workCenterApi.create(payload)
      showToast(res?.message || 'Saved', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const dd = (key, list, placeholder) => (
    <UniversalSearchableDropdown options={list} value={form[key] ? String(form[key]) : ''} onChange={(e) => set(key, e.target.value)}
      placeholder={placeholder} showIcon={false} />
  )
  const parents = opts((lookups.parents || []).filter((p) => String(p.id) !== String(workCenterId)), (p) => `${p.name} (${p.code})`)

  return (
    <AppModal show={show} onHide={onHide} title={isEdit ? 'Edit Work Center' : 'New Work Center'} size="lg"
      onSubmit={handleSubmit} submitLabel={isEdit ? 'Save Changes' : 'Create Work Center'} submitting={submitting} loading={loading}>
      <Row className="g-3">
        <Section title="Work Center" icon="solar:settings-minimalistic-broken" />
        <Field label="Name" required md={6}><Form.Control size="sm" value={form.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Kind" required md={3}>{dd('kind', WORK_CENTER_KINDS, 'Kind')}</Field>
        <Field label="Inside" md={3} hint="The plant a line or machine sits in.">{dd('parent', parents, 'None')}</Field>
        <Field label="Cost Center" required md={6} hint="Where the plant's actual spend is booked.">
          {dd('cost_center', opts(lookups.cost_centers, (c) => c.cost_center_name), 'Select cost center')}
        </Field>
        <Field label="Warehouse" md={6} hint="Store components come from and output goes to.">
          {dd('warehouse', opts(lookups.warehouses, (w) => `${w.name} (${w.code})`), 'Select warehouse')}
        </Field>
        <Section title="Capacity" icon="solar:chart-2-broken" />
        <Field label="Output per Hour" md={4}>
          <Form.Control size="sm" type="number" min="0" step="0.001" value={form.capacity_per_hour ?? ''} onChange={(e) => set('capacity_per_hour', e.target.value)} />
        </Field>
        <Field label="Capacity Unit" md={4}>{dd('capacity_uom', opts(lookups.uoms, (u) => `${u.name} (${u.symbol})`), 'Unit')}</Field>
        <Field label="Hours per Day" md={4}>
          <Form.Control size="sm" type="number" min="0" max="24" step="0.5" value={form.hours_per_day} onChange={(e) => set('hours_per_day', e.target.value)} />
        </Field>
        <Field label="Working Days" md={12}
          hint={`Available hours = hours per day × these days — ${weeklyHours(form.hours_per_day, form.working_days || [])} h in a normal week. Used by the utilisation report.`}>
          <div className="d-flex flex-wrap gap-3">
            {WEEKDAYS.map((d) => (
              <Form.Check key={d.value} inline type="checkbox" id={`wc-day-${d.value}`} label={d.label}
                checked={(form.working_days || []).includes(d.value)}
                onChange={() => set('working_days', toggleWorkingDay(form.working_days || [], d.value))} />
            ))}
          </div>
        </Field>
        <Field label="Remarks" md={9}><Form.Control size="sm" as="textarea" rows={2} value={form.remarks} onChange={(e) => set('remarks', e.target.value)} /></Field>
        <Field label="Status" md={3}>
          <Form.Check type="switch" id="wc-active" label={form.is_active ? 'Active' : 'Inactive'} checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
        </Field>
      </Row>
    </AppModal>
  )
}

export default WorkCenterModal
