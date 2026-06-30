'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import StatusBadge from '@/components/planning/StatusBadge'
import { resourceApi } from '../utils/resourceApi'

const PAGE_SIZE = 10
const RESOURCE_TYPES = [
  { value: 'personnel', label: 'Personnel' }, { value: 'machine', label: 'Machine' }, { value: 'vehicle', label: 'Vehicle' },
  { value: 'asset', label: 'Asset' }, { value: 'tool', label: 'Tool' }, { value: 'material', label: 'Material' },
  { value: 'consumable', label: 'Consumable' }, { value: 'contractor', label: 'Contractor' }, { value: 'vendor', label: 'Vendor' },
]
const STATUS_OPTS = [
  { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }, { value: 'bench', label: 'Bench' },
  { value: 'maintenance', label: 'Maintenance' }, { value: 'retired', label: 'Retired' },
]
const TYPE_FILTER = RESOURCE_TYPES

const ResourcesTab = ({ companyId, can }) => {
  const router = useRouter()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const editModal = useModal()
  const deleteModal = useModal()

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const data = await resourceApi.list(companyId, { resource_type: typeFilter || undefined })
      setRows(data?.results || [])
    } catch (err) { showToast(err.message || 'Failed to load resources.', 'danger') } finally { setLoading(false) }
  }, [companyId, typeFilter])
  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return q ? rows.filter((r) => (r.name || '').toLowerCase().includes(q) || (r.code || '').toLowerCase().includes(q)) : rows
  }, [rows, search])
  const paged = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page])
  const pagination = useMemo(() => ({ currentPage: page, totalPage: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), totalRecords: filtered.length }), [page, filtered.length])

  const openDetail = useCallback((r) => router.push(`/planning-forecasting/resources/${r.id}?company_id=${companyId}`), [router, companyId])

  const confirmDelete = async () => {
    setDeleting(true)
    try { await resourceApi.remove(selected.id); showToast('Resource deleted.', 'success'); deleteModal.hide(); setSelected(null); load() }
    catch (err) { showToast(err.message || 'Failed to delete.', 'danger') } finally { setDeleting(false) }
  }

  const columns = useMemo(() => [
    { key: 'name', label: 'Resource', whiteSpace: 'normal', width: 240, render: (v, r) => (<div className="d-flex flex-column"><span className="fw-medium">{v}</span>{r.code && <small className="text-muted font-monospace">{r.code}</small>}</div>) },
    { key: 'resource_type', label: 'Type', render: (v) => <Badge bg="light" className="text-dark border text-capitalize">{v}</Badge> },
    { key: 'employee_name', label: 'Employee', render: (v) => v || '—' },
    { key: 'capacity_per_day', label: 'Cap/day', align: 'end', render: (v) => v ?? '—' },
    { key: 'status', label: 'Status', align: 'center', render: (v) => <StatusBadge value={v} /> },
  ], [])
  const actions = useMemo(() => [
    { key: 'view', label: 'Open', icon: 'solar:arrow-right-up-broken', variant: 'soft-primary', visible: true, onClick: openDetail },
    { key: 'edit', label: 'Edit', icon: 'solar:pen-2-broken', variant: 'soft-secondary', visible: can.update, onClick: (r) => { setSelected(r); editModal.show() } },
    { key: 'delete', label: 'Delete', icon: 'solar:trash-bin-trash-broken', variant: 'soft-danger', visible: can.delete, onClick: (r) => { setSelected(r); deleteModal.show() } },
  ], [openDetail, can.update, can.delete]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="d-flex justify-content-between align-items-end mb-2 gap-2">
        <div style={{ maxWidth: 220 }} className="w-100">
          <UniversalSearchableDropdown options={TYPE_FILTER} value={typeFilter} label="Type" onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }} placeholder="All types" showIcon={false} />
        </div>
        {can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" disabled={!companyId} onClick={() => { setSelected(null); editModal.show() }}>New Resource</AppButton>}
      </div>
      <SmartTableSection data={paged} columns={columns} actions={actions} pagination={pagination} tableLoading={loading} searchText={search} onSearchChange={(v) => { setSearch(v); setPage(1) }} searchPlaceholder="Search resources…" pageSize={PAGE_SIZE} onPageChange={setPage} company={companyId} onRowClick={openDetail} emptyText="No resources yet." selectCompanyText="Select a company first." />
      <ResourceModal show={editModal.open} onHide={editModal.hide} companyId={companyId} record={selected} onSuccess={load} />
      <DeleteConfirmModal show={deleteModal.open} onHide={deleteModal.hide} onConfirm={confirmDelete} title="Delete Resource" message="Delete this resource?" itemName={selected?.name} submitting={deleting} />
    </>
  )
}

const ResourceModal = ({ show, onHide, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    if (!show) return
    setForm({ resource_type: record?.resource_type || 'machine', name: record?.name || '', code: record?.code || '', status: record?.status || 'active', capacity_per_day: record?.capacity_per_day ?? '', is_consumable: record?.is_consumable ?? false })
  }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { resource_type: form.resource_type, name: form.name.trim(), code: form.code || undefined, status: form.status, capacity_per_day: form.capacity_per_day === '' ? null : Number(form.capacity_per_day), is_consumable: !!form.is_consumable }
      if (isEdit) await resourceApi.update(record.id, body)
      else await resourceApi.create({ company: companyId, reference_source: 'internal', ...body })
      showToast(`Resource ${isEdit ? 'updated' : 'created'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save resource.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Resource' : 'Create Resource'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Name <span className="text-danger">*</span></Form.Label><Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus /></Col>
            <Col md={4}><Form.Label>Code</Form.Label><Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" /></Col>
            <Col md={6}><UniversalSearchableDropdown options={RESOURCE_TYPES} value={form.resource_type} label="Type" onChange={(e) => set('resource_type', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><UniversalSearchableDropdown options={STATUS_OPTS} value={form.status} label="Status" onChange={(e) => set('status', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><Form.Label>Capacity / day (hrs)</Form.Label><Form.Control type="number" value={form.capacity_per_day} onChange={(e) => set('capacity_per_day', e.target.value)} /></Col>
            <Col md={6} className="d-flex align-items-end"><Form.Check type="switch" id="res-consumable" label="Consumable" checked={!!form.is_consumable} onChange={(e) => set('is_consumable', e.target.checked)} /></Col>
          </Row>
          {form.resource_type === 'personnel' && <Form.Text muted>Personnel resources need an employee snapshot — use “register from source” (HRM) in a later pass.</Form.Text>}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ResourcesTab
