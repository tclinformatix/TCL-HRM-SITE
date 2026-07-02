'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import { useSkillTableConfig } from '../hooks/useSkillTableConfig'
import { skillApi } from '../utils/resourceApi'

const PAGE_SIZE = 10

const SkillsTab = ({ companyId, can }) => {
  const { can: moduleCan } = useModulePermissions('resource-skill')
  const activeCan = useMemo(() => ({ ...moduleCan, ...can }), [moduleCan, can])

  const [detail, setDetail] = useState(null)

  // 1. Fetch Paginated List
  const {
    dataList: skills,
    pagination,
    loading: tableLoading,
    fetchList: fetchSkills,
  } = useFetchList(
    (compId, size, pageNum, activeFilters) => {
      return skillApi.list(compId, {
        page: pageNum,
        page_size: size,
        search: activeFilters.search || undefined,
      })
    },
    {
      errorMessage: 'Failed to fetch skills.',
    }
  )

  // 2. Sync Filters and Pagination with URL
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: [],
    urlCompanyKey: 'company_id',
    defaultPageSize: PAGE_SIZE,
  })

  // 3. Fetch list when parameters change
  useEffect(() => {
    if (companyId) {
      fetchSkills(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchSkills])

  const editModal = useModal()
  const detailsModal = useModal()

  // 4. Row/Model Actions
  const recordActions = useRecordActions({
    modelName: 'Skill',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: skillApi.remove,
    historyApiFn: skillApi.history,
    modelHistoryApiFn: skillApi.modelHistory,
    onDeleteSuccess: () => {
      setDetail(null)
      detailsModal.hide()
      fetchSkills(companyId, pageNo, pageSize, activeFilters)
    },
  })

  const loadDetail = useCallback(async (id) => {
    try {
      const d = await skillApi.get(id)
      const data = d?.data || d
      setDetail(data)
      return data
    } catch (err) {
      showToast(err.message || 'Failed to load skill details.', 'danger')
      throw err
    }
  }, [])

  const openDetails = useCallback(async (s) => {
    recordActions.setSelectedRecord(s)
    try {
      await loadDetail(s.id)
      detailsModal.show()
    } catch (err) {
      // handled
    }
  }, [recordActions, loadDetail, detailsModal])

  // 5. Config for TableColumns and RowActions
  const { columns, actions, searchPlaceholder } = useSkillTableConfig({
    can: activeCan,
    onView: openDetails,
    onEdit: (row) => {
      recordActions.setSelectedRecord(row)
      editModal.show()
    },
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <>
      <div className="d-flex justify-content-end mb-2 gap-2">
        {activeCan.create && (
          <AppButton
            variant="primary"
            size="sm"
            onClick={() => {
              recordActions.setSelectedRecord(null)
              editModal.show()
            }}
            icon="solar:add-circle-broken"
            disabled={!companyId || tableLoading}
          >
            New Skill
          </AppButton>
        )}

        {activeCan.auditViewModel && (
          <ModelHistoryButton
            show={activeCan.auditViewModel}
            onClick={recordActions.modelHistoryModal.show}
            disabled={!companyId || tableLoading}
          />
        )}
      </div>

      <SmartTableSection
        data={skills}
        columns={columns}
        actions={actions}
        searchPlaceholder={searchPlaceholder}
        pagination={pagination}
        tableLoading={tableLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        pageSize={pageSize}
        onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={companyId}
        onRowClick={openDetails}
        emptyText="No Skills Found."
        selectCompanyText="Select A Company To Load Skills."
      />

      {/* Skill Details Modal */}
      {detail && (
        <Modal
          show={detailsModal.open}
          onHide={() => {
            setDetail(null)
            recordActions.setSelectedRecord(null)
            detailsModal.hide()
          }}
          centered
          backdrop="static"
          size="md"
        >
          <Modal.Header className="d-flex justify-content-between align-items-center">
            <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:document-text-broken" />
              Skill Details · {detail.name}
            </Modal.Title>
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:close-circle-broken"
              onClick={() => {
                setDetail(null)
                recordActions.setSelectedRecord(null)
                detailsModal.hide()
              }}
              title="Close"
            />
          </Modal.Header>
          <Modal.Body className="p-3">
            <h6 className="fs-14 fw-semibold text-dark mb-3 pb-1 border-bottom d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:document-text-broken" className="text-muted fs-16" />
              Skill Information
            </h6>
            <div className="d-flex flex-column gap-3">
              <Row className="gy-3">
                <Col xs={6}>
                  <span className="text-muted fs-12 mb-1 d-block select-none">Skill Name</span>
                  <span className="text-dark fw-semibold fs-13">{detail.name || '—'}</span>
                </Col>
                <Col xs={6}>
                  <span className="text-muted fs-12 mb-1 d-block select-none">Code</span>
                  <span className="text-dark fw-semibold fs-13 font-monospace">{detail.code || '—'}</span>
                </Col>
                <Col xs={6}>
                  <span className="text-muted fs-12 mb-1 d-block select-none">Category</span>
                  <span className="text-dark fw-semibold fs-13">{detail.category || '—'}</span>
                </Col>
                <Col xs={6}>
                  <span className="text-muted fs-12 mb-1 d-block select-none">Status</span>
                  <Badge bg={detail.is_active ? 'success' : 'secondary'} className="fw-semibold">
                    {detail.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </Col>
                <Col xs={12}>
                  <span className="text-muted fs-12 mb-1 d-block select-none">Description</span>
                  <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{detail.description || '—'}</span>
                </Col>
              </Row>
            </div>
          </Modal.Body>
        </Modal>
      )}

      <SkillModal
        show={editModal.open}
        onHide={() => {
          editModal.hide()
          recordActions.setSelectedRecord(null)
        }}
        companyId={companyId}
        record={recordActions.selectedRecord}
        onSuccess={() => fetchSkills(companyId, pageNo, pageSize, activeFilters)}
      />

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  )
}

const SkillModal = ({ show, onHide, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        name: record?.name || '',
        code: record?.code || '',
        category: record?.category || '',
        description: record?.description || '',
        is_active: record?.is_active ?? true,
      })
    }
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      if (isEdit) {
        const body = {
          name: form.name.trim(),
          category: form.category || null,
          description: form.description || null,
          is_active: !!form.is_active,
        }
        await skillApi.update(record.id, body)
      } else {
        const body = {
          company: companyId,
          name: form.name.trim(),
          code: form.code || undefined,
          category: form.category || null,
          description: form.description || null,
          is_active: !!form.is_active,
        }
        await skillApi.create(body)
      }
      showToast(`Skill ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save skill.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Skill' : 'Create Skill'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <Form.Label>Code</Form.Label>
              <Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" disabled={isEdit} />
            </Col>
            <Col md={8}>
              <Form.Label>Category</Form.Label>
              <Form.Control value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="e.g. Civil" />
            </Col>
            <Col md={4} className="d-flex align-items-end pb-2">
              <Form.Check type="switch" id="sk-active" label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>{isEdit ? 'Save' : 'Create'}</AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default SkillsTab
