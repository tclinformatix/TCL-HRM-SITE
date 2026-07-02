'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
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

  // 4. Row/Model Actions
  const recordActions = useRecordActions({
    modelName: 'Skill',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: skillApi.remove,
    onDeleteSuccess: () => {
      fetchSkills(companyId, pageNo, pageSize, activeFilters)
    },
  })

  // 5. Config for TableColumns and RowActions
  const { columns, actions, searchPlaceholder } = useSkillTableConfig({
    can: activeCan,
    onEdit: (row) => {
      recordActions.setSelectedRecord(row)
      editModal.show()
    },
    onDelete: recordActions.deleteConfirmModal.show,
  })

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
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
        emptyText="No Skills Found."
        selectCompanyText="Select A Company To Load Skills."
      />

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
      const body = {
        name: form.name.trim(),
        code: form.code || undefined,
        category: form.category,
        description: form.description,
        is_active: !!form.is_active,
      }
      if (isEdit) {
        await skillApi.update(record.id, body)
      } else {
        await skillApi.create({ company: companyId, ...body })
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
              <Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" />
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
