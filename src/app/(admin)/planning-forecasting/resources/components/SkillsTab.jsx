'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { skillApi } from '../utils/resourceApi'

const PAGE_SIZE = 10

const SkillsTab = ({ companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const editModal = useModal()
  const deleteModal = useModal()

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const data = await skillApi.list(companyId)
      setRows(data?.results || [])
    } catch (err) { showToast(err.message || 'Failed to load skills.', 'danger') } finally { setLoading(false) }
  }, [companyId])
  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return q ? rows.filter((r) => (r.name || '').toLowerCase().includes(q) || (r.category || '').toLowerCase().includes(q)) : rows
  }, [rows, search])
  const paged = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page])
  const pagination = useMemo(() => ({ currentPage: page, totalPage: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), totalRecords: filtered.length }), [page, filtered.length])

  const confirmDelete = async () => {
    setDeleting(true)
    try { await skillApi.remove(selected.id); showToast('Skill deleted.', 'success'); deleteModal.hide(); setSelected(null); load() }
    catch (err) { showToast(err.message || 'Failed to delete.', 'danger') } finally { setDeleting(false) }
  }

  const columns = useMemo(() => [
    { key: 'name', label: 'Skill', whiteSpace: 'normal', width: 240, render: (v) => <span className="fw-medium">{v}</span> },
    { key: 'category', label: 'Category', render: (v) => v || '—' },
    { key: 'code', label: 'Code', render: (v) => (v ? <span className="font-monospace small">{v}</span> : '—') },
    { key: 'is_active', label: 'Active', align: 'center', render: (v) => <Badge bg={v ? 'success' : 'secondary'}>{v ? 'Active' : 'Inactive'}</Badge> },
  ], [])
  const actions = useMemo(() => [
    { key: 'edit', label: 'Edit', icon: 'solar:pen-2-broken', variant: 'soft-primary', visible: can.update, onClick: (r) => { setSelected(r); editModal.show() } },
    { key: 'delete', label: 'Delete', icon: 'solar:trash-bin-trash-broken', variant: 'soft-danger', visible: can.delete, onClick: (r) => { setSelected(r); deleteModal.show() } },
  ], [can.update, can.delete]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" disabled={!companyId} onClick={() => { setSelected(null); editModal.show() }}>New Skill</AppButton>}
      </div>
      <SmartTableSection data={paged} columns={columns} actions={actions} pagination={pagination} tableLoading={loading} searchText={search} onSearchChange={(v) => { setSearch(v); setPage(1) }} searchPlaceholder="Search skills…" pageSize={PAGE_SIZE} onPageChange={setPage} company={companyId} emptyText="No skills yet." selectCompanyText="Select a company first." />
      <SkillModal show={editModal.open} onHide={editModal.hide} companyId={companyId} record={selected} onSuccess={load} />
      <DeleteConfirmModal show={deleteModal.open} onHide={deleteModal.hide} onConfirm={confirmDelete} title="Delete Skill" message="Delete this skill?" itemName={selected?.name} submitting={deleting} />
    </>
  )
}

const SkillModal = ({ show, onHide, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ name: record?.name || '', code: record?.code || '', category: record?.category || '', description: record?.description || '', is_active: record?.is_active ?? true }) }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { name: form.name.trim(), code: form.code || undefined, category: form.category, description: form.description, is_active: !!form.is_active }
      if (isEdit) await skillApi.update(record.id, body); else await skillApi.create({ company: companyId, ...body })
      showToast(`Skill ${isEdit ? 'updated' : 'created'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save skill.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Skill' : 'Create Skill'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Name <span className="text-danger">*</span></Form.Label><Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus /></Col>
            <Col md={4}><Form.Label>Code</Form.Label><Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" /></Col>
            <Col md={8}><Form.Label>Category</Form.Label><Form.Control value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="e.g. Civil" /></Col>
            <Col md={4} className="d-flex align-items-end"><Form.Check type="switch" id="sk-active" label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} /></Col>
            <Col md={12}><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default SkillsTab
