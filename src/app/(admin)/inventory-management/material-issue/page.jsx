'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Col, Row, Modal, Form } from 'react-bootstrap'
import { useSearchParams, useRouter } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { toPositiveInt } from '@/utils/query'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import { showToast } from '@/utils/toast'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

import { materialIssueApi } from './utils/materialIssueApi'
import MaterialIssueFilters from './components/MaterialIssueFilters'
import MaterialIssueTable from './components/MaterialIssueTable'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

const MaterialIssuePage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const [initLoading, setInitLoading] = useState(true)
  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')

  // Permission settings
  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'material-issue': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  })

  const can = useMemo(() => ({
    view: hasPermission('material-issue', 'view'),
    create: hasPermission('material-issue', 'create'),
    update: hasPermission('material-issue', 'update'),
    delete: hasPermission('material-issue', 'delete'),
    auditView: hasPermission('material-issue', 'audit-view'),
    auditViewModel: hasPermission('material-issue', 'audit-view-model'),
  }), [hasPermission])

  // Filters state from URL
  const status = searchParams.get('status') || ''
  const warehouse = searchParams.get('warehouse') || ''
  const project = searchParams.get('project') || ''
  const requisition = searchParams.get('requisition') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const isReversed = searchParams.get('is_reversed') || ''
  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Dropdown states
  const [companies, setCompanies] = useState([])
  const [projects, setProjects] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [requisitions, setRequisitions] = useState([])
  const [costCenters, setCostCenters] = useState([])
  const [statuses, setStatuses] = useState({})

  // Data List & Pagination
  const [dataList, setDataList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  // History modals
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const [selectedRecord, setSelectedRecord] = useState(null)

  // Creation modals
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showCreateFromReqModal, setShowCreateFromReqModal] = useState(false)
  const [createSubmitting, setCreateSubmitting] = useState(false)

  // Row delete states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [recordToDelete, setRecordToDelete] = useState(null)
  const [deleteSubmitting, setDeleteSubmitting] = useState(false)

  // Creation form states
  const [formWarehouse, setFormWarehouse] = useState('')
  const [formProject, setFormProject] = useState('')
  const [formCostCenter, setFormCostCenter] = useState('')
  const [formRequisition, setFormRequisition] = useState('')
  const [formIssueDate, setFormIssueDate] = useState(() => new Date().toISOString().split('T')[0])
  const [formPurpose, setFormPurpose] = useState('')
  const [formRemarks, setFormRemarks] = useState('')

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  // Sync company from URL
  useEffect(() => {
    const urlCompanyId = searchParams.get('company')
    if (urlCompanyId && urlCompanyId !== selectedCompany) {
      setSelectedCompany(urlCompanyId)
    }
  }, [searchParams, selectedCompany])

  // Sync state back to company param
  useEffect(() => {
    const urlCompanyId = searchParams.get('company')
    if (urlCompanyId !== selectedCompany) {
      if (selectedCompany) {
        patchUrl('company', selectedCompany)
      } else {
        patchUrl({}, ['company'])
      }
    }
  }, [selectedCompany, searchParams, patchUrl])

  // Fetch initial config
  useEffect(() => {
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils()
        setCompanies(utils?.companies || [])
        setStatuses(utils?.material_issue_status || {})

        const current = searchParams.get('company')
        if (current && utils?.companies?.some((c) => String(c.id) === String(current))) {
          setSelectedCompany(current)
        } else if (utils?.companies?.length > 0) {
          setSelectedCompany(String(utils.companies[0].id))
        }
      } catch (err) {
        showToast(err.message || 'Failed to load initial configuration', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch projects list once per company
  useEffect(() => {
    if (!selectedCompany) {
      setProjects([])
      return
    }
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(selectedCompany)
        setProjects(utils?.projects || [])
      } catch (err) {
        showToast(err.message || 'Failed to load projects', 'danger')
      }
    })()
  }, [selectedCompany])

  // Fetch sub-options dynamically
  useEffect(() => {
    if (!selectedCompany) {
      setWarehouses([])
      setRequisitions([])
      setCostCenters([])
      return
    }

    const activeProject = showCreateModal || showCreateFromReqModal ? formProject : project
    const activeRequisition = showCreateModal || showCreateFromReqModal ? formRequisition : requisition

    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(selectedCompany, activeProject, activeRequisition)
        setWarehouses(utils?.warehouses || [])
        setCostCenters(utils?.cost_centers || [])
        if (!activeRequisition) {
          setRequisitions(utils?.requisitions || [])
        }
      } catch (err) {
        showToast(err.message || 'Failed to load options', 'danger')
      }
    })()
  }, [selectedCompany, project, requisition, showCreateModal, showCreateFromReqModal, formProject, formRequisition])

  // List fetch
  const fetchList = useCallback(async (companyId, pageNum, size, activeFilters) => {
    if (!companyId) {
      setDataList([])
      setPagination(EMPTY_PAGINATION)
      return
    }
    setTableLoading(true)
    try {
      const data = await materialIssueApi.list(companyId, size, pageNum, activeFilters)
      setDataList(data.results || [])
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      showToast(err.message || 'Failed to fetch material issue records.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (warehouse) filters.warehouse = warehouse
    if (project) filters.project = project
    if (requisition) filters.requisition = requisition
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (isReversed) filters.is_reversed = isReversed
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, warehouse, project, requisition, dateFrom, dateTo, isReversed, searchTextFromUrl])

  useEffect(() => {
    if (!selectedCompany) return
    const debounce = setTimeout(() => {
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    }, 350)
    return () => clearTimeout(debounce)
  }, [selectedCompany, pageNo, pageSize, activeFilters, fetchList])

  const handleFilterChange = useCallback((key, value) => {
    patchUrl({ [key]: value, page: '1' })
  }, [patchUrl])

  const handleClearFilters = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['status', 'warehouse', 'project', 'requisition', 'date_from', 'date_to', 'is_reversed', 'search', 'page'])
  }, [patchUrl])

  const handleCompanyChange = useCallback((value) => {
    setSelectedCompany(value)
    setSearchText('')
    patchUrl({ company: value }, ['status', 'warehouse', 'project', 'requisition', 'date_from', 'date_to', 'is_reversed', 'search', 'page'])
  }, [patchUrl])

  const handleRowClick = useCallback((row) => {
    if (!row || !row.id) return
    router.push(`/inventory-management/material-issue/${row.id}?company=${selectedCompany}`)
  }, [router, selectedCompany])

  // Mapping options for dropdown components
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses)
  const projectOptions = useOpt(projects, 'project_code', 'project_name')
  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)
  const requisitionOptions = useOpt(requisitions, 'id', 'requisition_no')
  const costCenterOptions = useOpt(costCenters, 'id', 'cost_center_name')

  // Open modals & auto-fill from active filters
  const handleCreateClick = (type) => {
    // Preset values from filters where possible
    setFormWarehouse(warehouse || '')
    setFormProject(project || '')
    setFormRequisition(requisition || '')
    setFormCostCenter('')
    setFormPurpose('')
    setFormRemarks('')
    setFormIssueDate(new Date().toISOString().split('T')[0])

    if (type === 'free-form') {
      setShowCreateModal(true)
    } else if (type === 'from-requisition') {
      setShowCreateFromReqModal(true)
    }
  }

  // Handle Free-Form Submission
  const handleFreeFormSubmit = async (e) => {
    e.preventDefault()
    if (!formWarehouse) {
      showToast('Warehouse is required.', 'warning')
      return
    }

    setCreateSubmitting(true)
    try {
      const payload = {
        warehouse_id: formWarehouse,
        project_code: formProject || undefined,
        cost_center_id: formCostCenter || undefined,
        requisition_id: formRequisition || undefined,
        issue_date: formIssueDate,
        purpose: formPurpose || undefined,
        remarks: formRemarks || undefined,
        lines: [],
      }
      const res = await materialIssueApi.create(payload)
      showToast('Material Issue created successfully.', 'success')
      setShowCreateModal(false)
      if (res?.data?.id || res?.id) {
        router.push(`/inventory-management/material-issue/${res?.data?.id || res?.id}?company=${selectedCompany}`)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Material Issue.', 'danger')
    } finally {
      setCreateSubmitting(false)
    }
  }

  // Handle Seeded Requisition Submission
  const handleSeededSubmit = async (e) => {
    e.preventDefault()
    if (!formRequisition) {
      showToast('Requisition is required.', 'warning')
      return
    }

    setCreateSubmitting(true)
    try {
      const payload = {
        requisition_id: formRequisition,
        issue_date: formIssueDate,
        purpose: formPurpose || undefined,
      }
      const res = await materialIssueApi.createFromRequisition(payload)
      showToast('Material Issue seeded from requisition successfully.', 'success')
      setShowCreateFromReqModal(false)
      if (res?.data?.id || res?.id) {
        router.push(`/inventory-management/material-issue/${res?.data?.id || res?.id}?company=${selectedCompany}`)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Material Issue from requisition.', 'danger')
    } finally {
      setCreateSubmitting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!recordToDelete) return
    setDeleteSubmitting(true)
    try {
      await materialIssueApi.deleteIssue(recordToDelete.id)
      showToast('Material Issue deleted successfully.', 'success')
      setShowDeleteConfirm(false)
      setRecordToDelete(null)
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete Material Issue.', 'danger')
    } finally {
      setDeleteSubmitting(false)
    }
  }

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Inventory" title="Material Issue" message="Initializing module…" />
  }

  return (
    <PageAccessGuard featureName="material-issue" requiredAction="view">
      <PageTitle title="Material Issue" />

      <Row>
        <Col xl={12}>
          <div className="d-flex flex-column gap-3">
            <MaterialIssueFilters
              filters={{ status, warehouse, project, requisition, date_from: dateFrom, date_to: dateTo, is_reversed: isReversed }}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              company={selectedCompany}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              projectOptions={projectOptions}
              warehouseOptions={warehouseOptions}
              requisitionOptions={requisitionOptions}
              statusOptions={statusOptions}
              canCreate={can.create}
              onCreateClick={handleCreateClick}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={modelHistoryModal.show}
            />

            {!selectedCompany && (
              <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-1 small d-flex align-items-start">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
                <span>Select a company to view and manage its material issues.</span>
              </div>
            )}

            <MaterialIssueTable
              dataList={dataList}
              loading={tableLoading}
              emptyText={selectedCompany ? 'No material issues found matching filters.' : 'Select a company to load material issues.'}
              onView={handleRowClick}
              onHistory={(row) => {
                setSelectedRecord(row)
                recordHistoryModal.show()
              }}
              onDelete={(row) => {
                setRecordToDelete(row)
                setShowDeleteConfirm(true)
              }}
              can={{ auditView: can.auditView, delete: can.delete }}
              pagination={pagination}
              pageNo={pageNo}
              pageSize={pageSize}
              patchUrl={patchUrl}
              searchText={searchText}
              setSearchText={setSearchText}
              company={selectedCompany}
            />
          </div>
        </Col>
      </Row>

      {/* Model History Modal */}
      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={materialIssueApi.getModelHistory}
        modelName="Material Issue"
      />

      {/* Row/Record History Modal */}
      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedRecord(null)
        }}
        fetchData={() => materialIssueApi.getHistory(selectedRecord?.id)}
        modelName={`Material Issue: ${selectedRecord?.issue_no || ''}`}
      />

      {/* Create Free-Form Modal */}
      <Modal show={showCreateModal} onHide={() => !createSubmitting && setShowCreateModal(false)} backdrop="static" centered>
        <Form onSubmit={handleFreeFormSubmit}>
          <Modal.Header closeButton={!createSubmitting}>
            <Modal.Title className="fs-16 fw-semibold">Create Material Issue</Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-3">
            <Row className="gy-3">
              <Col xs={12}>
                <UniversalSearchableDropdown
                  options={projectOptions}
                  value={formProject}
                  onChange={(e) => setFormProject(e.target.value)}
                  label="Project"
                  placeholder="Select Project"
                  showIcon={false}
                />
              </Col>
              <Col xs={12}>
                <UniversalSearchableDropdown
                  options={warehouseOptions}
                  value={formWarehouse}
                  onChange={(e) => setFormWarehouse(e.target.value)}
                  label="Warehouse"
                  placeholder="Select Warehouse"
                  showIcon={false}
                  required
                  disabled={!formProject}
                />
              </Col>
              <Col xs={12}>
                <UniversalSearchableDropdown
                  options={costCenterOptions}
                  value={formCostCenter}
                  onChange={(e) => setFormCostCenter(e.target.value)}
                  label="Cost Center"
                  placeholder="Select Cost Center"
                  showIcon={false}
                  disabled={!formProject}
                />
              </Col>
              <Col xs={12}>
                <UniversalSearchableDropdown
                  options={requisitionOptions}
                  value={formRequisition}
                  onChange={(e) => setFormRequisition(e.target.value)}
                  label="Requisition (Optional Seed)"
                  placeholder="Select Requisition"
                  showIcon={false}
                  disabled={!formProject}
                />
              </Col>
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="fs-12 text-muted mb-1">Issue Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={formIssueDate}
                    onChange={(e) => setFormIssueDate(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="fs-12 text-muted mb-1">Purpose</Form.Label>
                  <Form.Control
                    type="text"
                    value={formPurpose}
                    onChange={(e) => setFormPurpose(e.target.value)}
                    placeholder="Enter purpose of issue"
                  />
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="fs-12 text-muted mb-1">Remarks</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={formRemarks}
                    onChange={(e) => setFormRemarks(e.target.value)}
                    placeholder="Enter comments/remarks"
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="py-2">
            <AppButton
              variant="outline-secondary"
              size="sm"
              onClick={() => setShowCreateModal(false)}
              disabled={createSubmitting}
            >
              Cancel
            </AppButton>
            <AppButton
              variant="primary"
              size="sm"
              type="submit"
              disabled={createSubmitting}
            >
              {createSubmitting ? 'Creating...' : 'Create'}
            </AppButton>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Create From Requisition Modal */}
      <Modal show={showCreateFromReqModal} onHide={() => !createSubmitting && setShowCreateFromReqModal(false)} backdrop="static" centered>
        <Form onSubmit={handleSeededSubmit}>
          <Modal.Header closeButton={!createSubmitting}>
            <Modal.Title className="fs-16 fw-semibold">Create From Requisition</Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-3">
            <Row className="gy-3">
              <Col xs={12}>
                <UniversalSearchableDropdown
                  options={requisitionOptions}
                  value={formRequisition}
                  onChange={(e) => setFormRequisition(e.target.value)}
                  label="Requisition"
                  placeholder="Select Requisition"
                  showIcon={false}
                  required
                />
              </Col>
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="fs-12 text-muted mb-1">Issue Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={formIssueDate}
                    onChange={(e) => setFormIssueDate(e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="fs-12 text-muted mb-1">Purpose</Form.Label>
                  <Form.Control
                    type="text"
                    value={formPurpose}
                    onChange={(e) => setFormPurpose(e.target.value)}
                    placeholder="Enter purpose of issue"
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="py-2">
            <AppButton
              variant="outline-secondary"
              size="sm"
              onClick={() => setShowCreateFromReqModal(false)}
              disabled={createSubmitting}
            >
              Cancel
            </AppButton>
            <AppButton
              variant="primary"
              size="sm"
              type="submit"
              disabled={createSubmitting}
            >
              {createSubmitting ? 'Seeding...' : 'Seed & Create'}
            </AppButton>
          </Modal.Footer>
        </Form>
      </Modal>
      {/* Delete Confirmation Modal */}
      <ActionConfirmModal
        show={showDeleteConfirm}
        onHide={() => {
          setShowDeleteConfirm(false)
          setRecordToDelete(null)
        }}
        onConfirm={handleConfirmDelete}
        actionName="Delete"
        variant="danger"
        message={`Are you sure you want to permanently delete material issue "${recordToDelete?.issue_no || ''}"?`}
        submitting={deleteSubmitting}
      />
    </PageAccessGuard>
  )
}

export default MaterialIssuePage
