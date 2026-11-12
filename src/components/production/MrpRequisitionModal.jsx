'use client'

import { useEffect, useState } from 'react'
import { Form, Row, Table } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { Field, Section } from '@/components/sales/SalesDocumentModal'
import { showToast } from '@/utils/toast'
import { mrpApi } from './productionApi'

const EMPTY = { project: '', cost_center: '', to_store: '', from_store: '', required_by_date: '', priority: 'MEDIUM', remarks: '' }
const qty = (v) => Number(v || 0).toFixed(3)

/** One draft requisition for the chosen purchase lines; the planner picks the project and cost center each time. */
const MrpRequisitionModal = ({ show, onHide, run, lines = [], onSaved }) => {
  const [form, setForm] = useState(EMPTY)
  const [lookups, setLookups] = useState({ warehouses: [], projects: [], priorities: [] })
  const [costCenters, setCostCenters] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const company = run?.company

  useEffect(() => {
    if (!show || !company) return
    setForm({ ...EMPTY, to_store: run?.warehouse ? String(run.warehouse) : '' })
    mrpApi.lookups(company).then((res) => setLookups(res?.data || {}))
      .catch((err) => showToast(err.message || 'Failed to load lookups', 'danger'))
  }, [show, company, run?.warehouse])

  useEffect(() => {
    setCostCenters([])
    if (!form.project) return
    mrpApi.lookups(company, form.project).then((res) => {
      const list = res?.data?.cost_centers || []
      setCostCenters(list)
      setForm((f) => ({ ...f, cost_center: list.length === 1 ? String(list[0].id) : '' }))
    }).catch((err) => showToast(err.message || 'Failed to load cost centers', 'danger'))
  }, [company, form.project])

  const handleSubmit = async () => {
    if (!form.project || !form.cost_center || !form.to_store) return showToast('Project, cost center and receiving store are required.', 'warning')
    setSubmitting(true)
    try {
      const res = await mrpApi.createRequisition(run.id, { ...form, lines: lines.map((l) => l.id) })
      showToast(res?.message || 'Requisition created', 'success')
      onSaved?.(res?.data)
    } catch (err) {
      showToast(err.message || 'Create failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const stores = (lookups.warehouses || []).map((w) => ({ value: String(w.id), label: `${w.code} - ${w.name}` }))
  return (
    <AppModal show={show} onHide={onHide} title={`Create Requisition — ${run?.run_no || ''}`} size="lg"
      onSubmit={handleSubmit} submitLabel="Create Draft Requisition" submitting={submitting}>
      <Row className="g-3">
        <Section title="Requisition" icon="solar:clipboard-list-broken" />
        <Field label="Project" required md={6}>
          <UniversalSearchableDropdown options={(lookups.projects || []).map((p) => ({ value: p.project_code, label: `${p.project_code} - ${p.project_name}` }))}
            value={form.project} onChange={(e) => set('project', e.target.value)} placeholder="Select project" showIcon={false} />
        </Field>
        <Field label="Cost Center" required md={6} hint={form.project && !costCenters.length ? 'This project has no cost center.' : undefined}>
          <UniversalSearchableDropdown options={costCenters.map((c) => ({ value: String(c.id), label: c.cost_center_name }))}
            value={form.cost_center} onChange={(e) => set('cost_center', e.target.value)} placeholder="Select cost center" showIcon={false} disabled={!form.project} />
        </Field>
        <Field label="Receiving Store" required md={6}>
          <UniversalSearchableDropdown options={stores} value={form.to_store} onChange={(e) => set('to_store', e.target.value)} placeholder="Select store" showIcon={false} />
        </Field>
        <Field label="Issue From Store" md={6} hint="Empty means buy from a vendor.">
          <UniversalSearchableDropdown options={stores} value={form.from_store} onChange={(e) => set('from_store', e.target.value)} placeholder="Buy from vendor" showIcon={false} />
        </Field>
        <Field label="Required By" md={4}><Form.Control size="sm" type="date" min={new Date().toISOString().slice(0, 10)} value={form.required_by_date} onChange={(e) => set('required_by_date', e.target.value)} /></Field>
        <Field label="Priority" md={4}>
          <UniversalSearchableDropdown options={(lookups.priorities || []).map((p) => ({ value: p, label: p.charAt(0) + p.slice(1).toLowerCase() }))}
            value={form.priority} onChange={(e) => set('priority', e.target.value)} showIcon={false} />
        </Field>
        <Field label="Remarks" md={4}><Form.Control size="sm" value={form.remarks} onChange={(e) => set('remarks', e.target.value)} /></Field>
        <Section title={`Items (${lines.length})`} icon="solar:box-broken" />
        <div className="col-12">
          <Table bordered size="sm" className="fs-13 mb-0">
            <thead className="table-light"><tr><th>Item</th><th className="text-end">Short</th><th className="text-end">To Request</th><th>Order By</th></tr></thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id}>
                  <td>{l.item_name} <span className="text-muted fs-11">{l.item_sku}</span></td>
                  <td className="text-end font-monospace">{qty(l.net_shortage)} {l.uom_symbol}</td>
                  <td className="text-end font-monospace">{qty(l.suggested_quantity)} {l.uom_symbol}</td>
                  <td>{l.order_by || l.need_by || '—'}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="text-muted fs-12 mt-2">Requested in each item&apos;s purchase unit at its last purchase price; submit it for approval in Requisitions.</div>
        </div>
      </Row>
    </AppModal>
  )
}

export default MrpRequisitionModal
