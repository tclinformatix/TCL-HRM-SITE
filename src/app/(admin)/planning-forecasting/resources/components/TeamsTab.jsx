'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { teamApi, resourceApi } from '../utils/resourceApi'

const PAGE_SIZE = 10

const TeamsTab = ({ companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [detail, setDetail] = useState(null)
  const [resourceOptions, setResourceOptions] = useState([])
  const [deleting, setDeleting] = useState(false)
  const editModal = useModal()
  const deleteModal = useModal()
  const memberModal = useModal()
  const [memberResource, setMemberResource] = useState('')
  const [addingMember, setAddingMember] = useState(false)

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try { const data = await teamApi.list(companyId); setRows(data?.results || []) }
    catch (err) { showToast(err.message || 'Failed to load teams.', 'danger') } finally { setLoading(false) }
  }, [companyId])
  useEffect(() => { load() }, [load])
  useEffect(() => { if (companyId) resourceApi.list(companyId).then((d) => setResourceOptions((d?.results || []).map((r) => ({ value: String(r.id), label: `${r.name}${r.code ? ` (${r.code})` : ''}` })))).catch(() => {}) }, [companyId])

  const openDetail = useCallback(async (t) => {
    setSelected(t)
    try { const d = await teamApi.get(t.id); setDetail(d?.data || d) } catch (err) { showToast(err.message, 'danger') }
  }, [])

  const filtered = useMemo(() => { const q = search.trim().toLowerCase(); return q ? rows.filter((r) => (r.name || '').toLowerCase().includes(q)) : rows }, [rows, search])
  const paged = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page])
  const pagination = useMemo(() => ({ currentPage: page, totalPage: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), totalRecords: filtered.length }), [page, filtered.length])

  const confirmDelete = async () => {
    setDeleting(true)
    try { await teamApi.remove(selected.id); showToast('Team deleted.', 'success'); deleteModal.hide(); setSelected(null); setDetail(null); load() }
    catch (err) { showToast(err.message || 'Failed to delete.', 'danger') } finally { setDeleting(false) }
  }
  const addMember = async (e) => {
    e.preventDefault()
    if (!memberResource) return showToast('Select a resource.', 'danger')
    setAddingMember(true)
    try { await teamApi.addMember(detail.id, { resource: memberResource }); showToast('Member added.', 'success'); setMemberResource(''); memberModal.hide(); openDetail(detail) }
    catch (err) { showToast(err.message || 'Failed to add member.', 'danger') } finally { setAddingMember(false) }
  }
  const removeMember = async (m) => {
    try { await teamApi.removeMember(detail.id, m.id); showToast('Member removed.', 'success'); openDetail(detail) }
    catch (err) { showToast(err.message || 'Failed to remove member.', 'danger') }
  }

  const columns = useMemo(() => [
    { key: 'name', label: 'Team', whiteSpace: 'normal', width: 240, render: (v) => <span className="fw-medium">{v}</span> },
    { key: 'code', label: 'Code', render: (v) => (v ? <span className="font-monospace small">{v}</span> : '—') },
    { key: 'member_count', label: 'Members', align: 'center', render: (v, r) => v ?? r.members?.length ?? '—' },
    { key: 'is_active', label: 'Active', align: 'center', render: (v) => <Badge bg={v ? 'success' : 'secondary'}>{v ? 'Active' : 'Inactive'}</Badge> },
  ], [])
  const actions = useMemo(() => [
    { key: 'open', label: 'Members', icon: 'solar:users-group-rounded-broken', variant: 'soft-primary', visible: true, onClick: openDetail },
    { key: 'edit', label: 'Edit', icon: 'solar:pen-2-broken', variant: 'soft-secondary', visible: can.update, onClick: (r) => { setSelected(r); editModal.show() } },
    { key: 'delete', label: 'Delete', icon: 'solar:trash-bin-trash-broken', variant: 'soft-danger', visible: can.delete, onClick: (r) => { setSelected(r); deleteModal.show() } },
  ], [openDetail, can.update, can.delete]) // eslint-disable-line react-hooks/exhaustive-deps

  const members = detail?.members || []

  return (
    <Row>
      <Col lg={detail ? 7 : 12}>
        <div className="d-flex justify-content-end mb-2">
          {can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" disabled={!companyId} onClick={() => { setSelected(null); editModal.show() }}>New Team</AppButton>}
        </div>
        <SmartTableSection data={paged} columns={columns} actions={actions} pagination={pagination} tableLoading={loading} searchText={search} onSearchChange={(v) => { setSearch(v); setPage(1) }} searchPlaceholder="Search teams…" pageSize={PAGE_SIZE} onPageChange={setPage} company={companyId} onRowClick={openDetail} emptyText="No teams yet." selectCompanyText="Select a company first." />
      </Col>
      {detail && (
        <Col lg={5}>
          <Card className="border">
            <CardBody>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary" />{detail.name} · Members</h6>
                <div className="d-flex gap-1">
                  {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={memberModal.show}>Add</AppButton>}
                  <AppButton variant="soft-secondary" size="sm" icon="solar:close-circle-broken" onClick={() => { setDetail(null); setSelected(null) }} title="Close" />
                </div>
              </div>
              {members.length === 0 ? <span className="text-muted small">No members.</span> : (
                <div className="d-flex flex-column gap-1">
                  {members.map((m) => (
                    <div key={m.id} className="d-flex justify-content-between align-items-center border rounded px-2 py-1">
                      <div><span className="fw-medium fs-13">{m.resource_name || m.resource}</span>{m.resource_type && <Badge bg="light" className="text-dark border ms-2 text-capitalize">{m.resource_type}</Badge>}</div>
                      {can.update && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => removeMember(m)} />}
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      )}

      <TeamModal show={editModal.open} onHide={editModal.hide} companyId={companyId} record={selected} onSuccess={load} />
      <DeleteConfirmModal show={deleteModal.open} onHide={deleteModal.hide} onConfirm={confirmDelete} title="Delete Team" message="Delete this team?" itemName={selected?.name} submitting={deleting} />
      <Modal show={memberModal.open} onHide={memberModal.hide} centered backdrop="static">
        <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Add Team Member</Modal.Title></Modal.Header>
        <Form onSubmit={addMember}>
          <Modal.Body><UniversalSearchableDropdown options={resourceOptions} value={memberResource} label="Resource" onChange={(e) => setMemberResource(e.target.value)} placeholder="Select resource" required showIcon={false} /></Modal.Body>
          <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={memberModal.hide} disabled={addingMember}>Cancel</Button><Button variant="primary" type="submit" disabled={addingMember}>{addingMember ? (<><Spinner size="sm" className="me-2" />Adding…</>) : 'Add'}</Button></Modal.Footer>
        </Form>
      </Modal>
    </Row>
  )
}

const TeamModal = ({ show, onHide, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ name: record?.name || '', code: record?.code || '', is_active: record?.is_active ?? true }) }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { name: form.name.trim(), code: form.code || undefined, is_active: !!form.is_active }
      if (isEdit) await teamApi.update(record.id, body); else await teamApi.create({ company: companyId, ...body })
      showToast(`Team ${isEdit ? 'updated' : 'created'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save team.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Team' : 'Create Team'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Name <span className="text-danger">*</span></Form.Label><Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus /></Col>
            <Col md={4}><Form.Label>Code</Form.Label><Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" /></Col>
            <Col md={12} className="d-flex align-items-end"><Form.Check type="switch" id="team-active" label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default TeamsTab
