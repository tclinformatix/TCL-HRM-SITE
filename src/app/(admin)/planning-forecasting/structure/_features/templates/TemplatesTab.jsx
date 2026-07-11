'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import SmartTableSection from '@/components/table/SmartTableSection'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { templateApi } from '../../utils/structureApi'

const ITEM_TYPES = [
  { value: 'summary', label: 'Summary' },
  { value: 'work_package', label: 'Work Package' },
  { value: 'activity', label: 'Activity' },
  { value: 'milestone', label: 'Milestone' },
]
const PAGE_SIZE = 10

const TemplatesTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('portfolio-templates')
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [page, setPage] = useState(1)

  const [selected, setSelected] = useState(null) // selected template (detail)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const createModal = useModal()
  const addItemModal = useModal()
  const deleteTplModal = useModal()
  const [deleting, setDeleting] = useState(false)

  // create template form
  const [tName, setTName] = useState('')
  const [tType, setTType] = useState('')
  const [creating, setCreating] = useState(false)

  // add item form
  const [iName, setIName] = useState('')
  const [iType, setIType] = useState('activity')
  const [iParent, setIParent] = useState('')
  const [iDuration, setIDuration] = useState('')
  const [iOffset, setIOffset] = useState('')
  const [iRole, setIRole] = useState('')
  const [addingItem, setAddingItem] = useState(false)

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const data = await templateApi.list(companyId)
      setTemplates(data?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load templates.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => { load() }, [load])

  const openDetail = useCallback(async (tpl) => {
    setSelected(tpl)
    setDetailLoading(true)
    try {
      const d = await templateApi.get(tpl.id)
      setDetail(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Failed to load template.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [])

  const items = useMemo(() => detail?.items || detail?.template_items || [], [detail])
  const itemOptions = useMemo(() => items.map((it) => ({ value: String(it.id), label: `${it.wbs_code ? it.wbs_code + ' ' : ''}${it.name}` })), [items])

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    if (!q) return templates
    return templates.filter((t) => (t.name || '').toLowerCase().includes(q))
  }, [templates, searchText])
  const paged = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page])
  const pagination = useMemo(() => ({ currentPage: page, totalPage: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), totalRecords: filtered.length }), [page, filtered.length])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!tName.trim()) return showToast('Name is required.', 'danger')
    setCreating(true)
    try {
      await templateApi.create({ company: companyId, name: tName.trim(), template_type: tType || null })
      showToast('Template created.', 'success')
      setTName(''); setTType('')
      createModal.hide()
      load()
    } catch (err) {
      showToast(err.message || 'Failed to create template.', 'danger')
    } finally {
      setCreating(false)
    }
  }

  const handleAddItem = async (e) => {
    e.preventDefault()
    if (!iName.trim()) return showToast('Item name is required.', 'danger')
    setAddingItem(true)
    try {
      await templateApi.addItem(selected.id, {
        name: iName.trim(),
        item_type: iType,
        parent_item: iParent || null,
        default_duration_days: iDuration === '' ? null : Number(iDuration),
        default_offset_days: iOffset === '' ? null : Number(iOffset),
        default_role: iRole || null,
      })
      showToast('Item added.', 'success')
      setIName(''); setIParent(''); setIDuration(''); setIOffset(''); setIRole('')
      addItemModal.hide()
      openDetail(selected)
    } catch (err) {
      showToast(err.message || 'Failed to add item.', 'danger')
    } finally {
      setAddingItem(false)
    }
  }

  const deleteItem = async (item) => {
    try {
      await templateApi.deleteItem(selected.id, item.id)
      showToast('Item removed.', 'success')
      openDetail(selected)
    } catch (err) {
      showToast(err.message || 'Failed to remove item.', 'danger')
    }
  }

  const confirmDeleteTpl = async () => {
    setDeleting(true)
    try {
      await templateApi.remove(selected.id)
      showToast('Template deleted.', 'success')
      deleteTplModal.hide()
      setSelected(null); setDetail(null)
      load()
    } catch (err) {
      showToast(err.message || 'Failed to delete template.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const columns = useMemo(
    () => [
      { key: 'name', label: 'Template', whiteSpace: 'normal', width: 240, render: (v) => <span className="fw-medium">{v || '—'}</span> },
      { key: 'template_type', label: 'Type', render: (v) => (v ? <Badge bg="light" className="text-dark border">{v}</Badge> : '—') },
      { key: 'is_active', label: 'Active', align: 'center', render: (v) => <Badge bg={v ? 'success' : 'secondary'}>{v ? 'Active' : 'Inactive'}</Badge> },
    ],
    [],
  )
  const actions = useMemo(
    () => [
      { key: 'open', label: 'Open', icon: 'solar:folder-open-broken', variant: 'soft-primary', visible: true, onClick: openDetail },
      { key: 'delete', label: 'Delete', icon: 'solar:trash-bin-trash-broken', variant: 'soft-danger', visible: can.delete, onClick: (r) => { setSelected(r); deleteTplModal.show() } },
    ],
    [openDetail, can.delete], // eslint-disable-line react-hooks/exhaustive-deps
  )

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Templates" />
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" disabled={!companyId} onClick={createModal.show}>New Template</AppButton>}
      </div>

      <Row>
        <Col lg={selected ? 6 : 12}>
          <SmartTableSection
            data={paged}
            columns={columns}
            actions={actions}
            can={can}
            pagination={pagination}
            tableLoading={loading}
            searchText={searchText}
            onSearchChange={(v) => { setSearchText(v); setPage(1) }}
            searchPlaceholder="Search templates…"
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            company={companyId}
            emptyText="No templates yet."
            selectCompanyText="Select a company first."
            onRowClick={openDetail}
          />
        </Col>

        {selected && (
          <Col lg={6}>
            <Card className="border">
              <CardBody>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <h6 className="mb-0 fw-semibold">{selected.name}</h6>
                    <small className="text-muted">Item tree</small>
                  </div>
                  <div className="d-flex gap-1">
                    {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={addItemModal.show}>Add Item</AppButton>}
                    <AppButton variant="soft-secondary" size="sm" icon="solar:close-circle-broken" onClick={() => { setSelected(null); setDetail(null) }} title="Close" />
                  </div>
                </div>

                {detailLoading ? (
                  <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading…</div>
                ) : items.length === 0 ? (
                  <InfoAlert variant="info" className="mb-0">No items yet. Add the first item to build the template tree.</InfoAlert>
                ) : (
                  <div className="d-flex flex-column gap-1">
                    {items.map((it) => (
                      <div key={it.id} className="d-flex align-items-center justify-content-between border rounded px-2 py-1">
                        <div className="d-flex align-items-center gap-2">
                          {it.wbs_code && <span className="font-monospace text-muted small">{it.wbs_code}</span>}
                          <span className="fw-medium fs-13">{it.name}</span>
                          <Badge bg="light" className="text-dark border">{it.item_type}</Badge>
                          {it.default_duration_days != null && <span className="text-muted small">{it.default_duration_days}d</span>}
                        </div>
                        {can.update && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" title="Remove" onClick={() => deleteItem(it)} />}
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>
        )}
      </Row>

      {/* Create Template */}
      <Modal show={createModal.open} onHide={createModal.hide} centered backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2"><IconifyIcon icon="solar:copy-broken" />Create Template</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleCreate}>
          <Modal.Body>
            <div className="mb-3">
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={tName} onChange={(e) => setTName(e.target.value)} placeholder="e.g. Standard Bridge" autoFocus />
            </div>
            <div>
              <Form.Label>Template Type</Form.Label>
              <Form.Control value={tType} onChange={(e) => setTType(e.target.value)} placeholder="e.g. construction (optional)" />
            </div>
          </Modal.Body>
          <Modal.Footer className="bg-light py-2">
            <Button variant="light" onClick={createModal.hide} disabled={creating}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={creating}>{creating ? (<><Spinner size="sm" className="me-2" />Creating…</>) : 'Create Template'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Add Item */}
      <Modal show={addItemModal.open} onHide={addItemModal.hide} centered backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2"><IconifyIcon icon="solar:add-square-broken" />Add Template Item</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleAddItem}>
          <Modal.Body>
            <div className="mb-3">
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={iName} onChange={(e) => setIName(e.target.value)} autoFocus />
            </div>
            <Row className="g-3">
              <Col md={6}><UniversalSearchableDropdown options={ITEM_TYPES} value={iType} label="Item Type" onChange={(e) => setIType(e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
              <Col md={6}><UniversalSearchableDropdown options={itemOptions} value={iParent} label="Parent Item" onChange={(e) => setIParent(e.target.value)} placeholder="None (top-level)" showIcon={false} /></Col>
              <Col md={4}><Form.Label>Duration (days)</Form.Label><Form.Control type="number" value={iDuration} onChange={(e) => setIDuration(e.target.value)} /></Col>
              <Col md={4}><Form.Label>Offset (days)</Form.Label><Form.Control type="number" value={iOffset} onChange={(e) => setIOffset(e.target.value)} /></Col>
              <Col md={4}><Form.Label>Default Role</Form.Label><Form.Control value={iRole} onChange={(e) => setIRole(e.target.value)} /></Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="bg-light py-2">
            <Button variant="light" onClick={addItemModal.hide} disabled={addingItem}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={addingItem}>{addingItem ? (<><Spinner size="sm" className="me-2" />Adding…</>) : 'Add Item'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <DeleteConfirmModal
        show={deleteTplModal.open}
        onHide={deleteTplModal.hide}
        onConfirm={confirmDeleteTpl}
        title="Delete Template"
        message="Are you sure you want to delete this template and its items?"
        itemName={selected?.name}
        submitting={deleting}
      />
    </>
  )
}

export default TemplatesTab
