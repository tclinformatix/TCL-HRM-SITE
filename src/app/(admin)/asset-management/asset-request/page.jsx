'use client'

import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import { usePagePermissions } from '@/hooks/usePermissions'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Col, Row } from 'react-bootstrap'
import AssetRequestTableSection from './components/AssetRequestTableSection'
import AssetRequestFilters from './components/AssetRequestFilters'
import { assetRequestApi } from './utils/assetRequestApi'
import LoadingComponent from '@/components/LoadingComponent'
import { useModal } from '@/hooks/useModalView'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import AssetRequestModal from './modals/AssetRequestModal'

function AssetRequestPage() {
  const [companies, setCompanies] = useState([])
  const [categories, setCategories] = useState([])
  const [subCategories, setSubCategories] = useState([])
  const [projects, setProjects] = useState([])
  const [requestTypes, setRequestTypes] = useState([])
  const [durationTypes, setDurationTypes] = useState([])
  const [statuses, setStatuses] = useState([])

  const [company, setCompany] = useState('')
  const [category, setCategory] = useState('')
  const [subCategory, setSubCategory] = useState('')
  const [projectCode, setProjectCode] = useState('')
  const [status, setStatus] = useState('')
  const [durationType, setDurationType] = useState('')
  const [initLoading, setInitLoading] = useState(true)
  const [requestType, setRequestType] = useState('')
  const [requests, setRequests] = useState([])
  const [tableLoading, setTableLoading] = useState(false)
  const [pageSize, setPageSize] = useState(20)
  const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 })
  const [searchInput, setSearchInput] = useState('')

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const toOpt = (arr, valFn, labelFn) => arr.map((item) => ({ value: String(valFn(item)), label: String(labelFn(item)) }))

  const handleCompanyChange = (value) => {
    setCompany(value)
    setCategory('')
    setSubCategory('')
    setProjectCode('')
    setStatus('')
    setDurationType('')
    setRequestType('')

    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('company', value)
    else params.delete('company')

    params.delete('category')
    params.delete('sub_category')
    params.delete('project_code')
    params.delete('status')
    params.delete('duration_type')
    params.delete('request_type')

    router.replace(`${pathname}?${params.toString()}`)
    loadUtils(value)
  }

  const handleSubCategoryChange = (value) => {
    setSubCategory(value)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('sub_category', value)
    else params.delete('sub_category')
    router.replace(`${pathname}?${params.toString()}`)
  }

  const handleProjectCodeChange = (value) => {
    setProjectCode(value)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('project_code', value)
    else params.delete('project_code')
    router.replace(`${pathname}?${params.toString()}`)
  }

  const handleStatusChange = (value) => {
    setStatus(value)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('status', value)
    else params.delete('status')
    router.replace(`${pathname}?${params.toString()}`)
  }

  const handleDurationTypeChange = (value) => {
    setDurationType(value)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('duration_type', value)
    else params.delete('duration_type')
    router.replace(`${pathname}?${params.toString()}`)
  }

  const handleCreateAssetRequest = () => {
    setSelected(null)
    setModalMode('create')
    setModalError('')
    assetRequestModal.show()
  }

  const handleSaveAssetRequest = async (payload) => {
    setSubmitting(true)
    setModalError('')

    try {
      await assetRequestApi.create(payload)
      showAlert('Asset request submitted successfully.', 'success')
      assetRequestModal.hide()
      await fetchRequests(company, 1, pageSize, {
        category_id: category,
        sub_category_id: subCategory,
        project_code: projectCode,
        status,
        duration_type: durationType,
        request_type: requestType,
      })
    } catch (err) {
      setModalError(err.message || 'Failed to submit asset request.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOpenHistory = () => {
    historyModal.show()
  }

  const handleDeleteConfirm = async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      await assetRequestApi.delete(selected.id)
      showAlert('Asset request deleted successfully.', 'success')
      deleteConfirmModal.hide()
      fetchRequests(company, pagination.currentPage, pageSize, {
        category_id: category,
        sub_category_id: subCategory,
        project_code: projectCode,
        status: status,
        duration_type: durationType,
        request_type: requestType,
        search: searchInput,
      })
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset request.')
    } finally {
      setDeleting(false)
    }
  }

  const handleResetFilter = () => {
    setCategory('')
    setSubCategory('')
    setProjectCode('')
    setStatus('')
    setDurationType('')
    setRequestType('')
    setSearchInput('')
    const params = new URLSearchParams(searchParams.toString())
    params.delete('category')
    params.delete('sub_category')
    params.delete('project_code')
    params.delete('status')
    params.delete('duration_type')
    params.delete('request_type')
    params.delete('search')
    router.replace(`${pathname}?${params.toString()}`)
    loadUtils(company)
  }

  const handleRequestTypeChange = (value) => {
    setRequestType(value)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('request_type', value)
    else params.delete('request_type')
    router.replace(`${pathname}?${params.toString()}`)
  }

  const handleCategoryChange = (value) => {
    setCategory(value)
    setSubCategory('')
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('category', value)
    else params.delete('category')
    params.delete('sub_category')
    router.replace(`${pathname}?${params.toString()}`)
    loadUtils(company, value)
  }

  const showAlert = useCallback((message, type) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
  }, [])

  const fetchRequests = useCallback(
    async (compId, page, size, filters) => {
      if (!compId) return
      setTableLoading(true)
      try {
        const data = await assetRequestApi.get(compId, size, page, filters)
        setRequests(data.results || [])
        setPagination({
          currentPage: data.current_page || 1,
          totalPage: data.total_pages || 1,
          totalRecords: data.count || 0,
          next: data.next,
          previous: data.previous,
        })
      } catch (err) {
        showAlert(err.message || 'Failed to fetch asset requests.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [showAlert],
  )

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetRequestApi.getUtils(null)
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          // URL as source of truth
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)

          const initialSearch = ''

          // Set initial filter states from URL
          setCategory(searchParams.get('category') || '')
          setSubCategory(searchParams.get('sub_category') || '')
          setProjectCode(searchParams.get('project_code') || '')
          setStatus(searchParams.get('status') || '')
          setDurationType(searchParams.get('duration_type') || '')
          setRequestType(searchParams.get('request_type') || '')

          await Promise.all([loadUtils(targetCompanyId), loadRequestTypes()])

          setPageSize(Number(searchParams.get('page_size')) || 20)
          setSearchInput('')

          // Sync URL if needed
          if (!urlCompanyId) {
            const params = new URLSearchParams(searchParams.toString())
            params.set('company', targetCompanyId)
            router.replace(`${pathname}?${params.toString()}`)
          }
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [filtersVersion, setFiltersVersion] = useState(0)

  useEffect(() => {
    if (!company || initLoading) return

    fetchRequests(company, pagination.currentPage, pageSize, {
      category_id: category,
      sub_category_id: subCategory,
      project_code: projectCode,
      status: status,
      duration_type: durationType,
      request_type: requestType,
      search: searchInput,
    })
  }, [
    company,
    pagination.currentPage,
    pageSize,
    category,
    subCategory,
    projectCode,
    status,
    durationType,
    requestType,
    filtersVersion,
    initLoading,
    searchInput,
    fetchRequests,
  ])

  const searchTimerRef = useRef(null)
  useEffect(() => {
    if (initLoading) return
    clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => {
      setFiltersVersion((v) => v + 1)
      setPagination((p) => ({ ...p, currentPage: 1 }))
    }, 500)
    return () => clearTimeout(searchTimerRef.current)
  }, [searchInput, initLoading])

  const loadUtils = useCallback(
    async (companyId, catId = null) => {
      if (!companyId) {
        setCategories([])
        setSubCategories([])
        setProjects([])
        setStatuses([])
        setDurationTypes([])
        return
      }
      try {
        const data = await assetRequestApi.getUtils(companyId, catId)
        setCategories(data.categories || [])
        setSubCategories(data.sub_categories || [])
        setProjects(data.projects || [])

        // Transform objects to arrays if they are objects
        const statusList = typeof data.status === 'object' ? Object.entries(data.status).map(([id, name]) => ({ id, name })) : data.status || []
        setStatuses(statusList)

        const durationList =
          typeof data.duration_type === 'object' ? Object.entries(data.duration_type).map(([id, name]) => ({ id, name })) : data.duration_type || []
        setDurationTypes(durationList)
      } catch (err) {
        setCategories([])
        setSubCategories([])
        setProjects([])
        setStatuses([])
        setDurationTypes([])
        showAlert(err.message || 'Failed to load asset request options.', 'danger')
      }
    },
    [showAlert],
  )

  const loadRequestTypes = useCallback(async () => {
    try {
      const data = await assetRequestApi.getUtils(null)
      const types = Object.entries(data.request_type || {}).map(([key, val]) => ({
        id: key,
        name: val,
      }))
      setRequestTypes(types)
    } catch (err) {
      setRequestTypes([])
      showAlert(err.message || 'Failed to load request types.', 'danger')
    }
  }, [showAlert])

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-request', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      view: hasPermission('view'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const [modalMode, setModalMode] = useState('view')
  const [modalError, setModalError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [selected, setSelected] = useState(null)

  const assetRequestModal = useModal()
  const deleteConfirmModal = useModal()
  const historyModal = useModal()
  const recordHistoryModal = useModal()

  const [alert, setAlert] = useState({ show: false, message: '', type: '' })

  const companyOptions = useMemo(
    () =>
      toOpt(
        companies,
        (c) => c.id,
        (c) => c.company_name,
      ),
    [companies],
  )

  const categoryOptions = useMemo(
    () =>
      toOpt(
        categories,
        (c) => c.id,
        (c) => c.name,
      ),
    [categories],
  )

  const requestTypeOptions = useMemo(
    () =>
      toOpt(
        requestTypes,
        (c) => c.id,
        (c) => c.name,
      ),
    [requestTypes],
  )

  const subCategoryOptions = useMemo(
    () =>
      toOpt(
        subCategories,
        (c) => c.id,
        (c) => c.sub_category_name,
      ),
    [subCategories],
  )

  const projectCodeOptions = useMemo(
    () =>
      toOpt(
        projects,
        (p) => p.project_code,
        (p) => p.project_name,
      ),
    [projects],
  )

  const statusOptions = useMemo(
    () =>
      toOpt(
        statuses,
        (s) => s.id,
        (s) => s.name,
      ),
    [statuses],
  )

  const durationTypeOptions = useMemo(
    () =>
      toOpt(
        durationTypes,
        (d) => d.id,
        (d) => d.name,
      ),
    [durationTypes],
  )

  const getStatusBadge = (status) => {
    const lower = String(status).toLowerCase()
    if (['approved', 'issued', 'allocated', 'returned'].includes(lower)) return 'success'
    if (['pending approval', 'submitted', 'return requested', 'modification required'].includes(lower)) return 'warning'
    if (['rejected', 'damaged', 'lost'].includes(lower)) return 'danger'
    return 'secondary'
  }

  const columns = useMemo(
    () => [
      {
        key: 'id',
        label: 'ID',
        render: (val) => <span className="fw-semibold text-primary">#{val}</span>,
      },
      {
        key: 'requester',
        label: 'Requester',
        render: (val) => (
          <div>
            <div className="entity-name-link fw-medium text-dark">{val?.employee_name || 'N/A'}</div>
            <div className="small text-muted">{val?.employee_id}</div>
          </div>
        ),
      },
      {
        key: 'request_type',
        label: 'Type',
        render: (val) => (
          <Badge bg="info" className="bg-opacity-10 text-info fw-normal fs-12">
            {val}
          </Badge>
        ),
      },
      {
        key: 'project',
        label: 'Project',
        render: (val) => val || <span className="text-muted small">N/A</span>,
      },
      {
        key: 'sub_category',
        label: 'Sub Category',
        render: (val) => <div className="fw-medium text-dark">{val || 'N/A'}</div>,
      },
      {
        key: 'description',
        label: 'Description',
        render: (val) => (
          <div className="small text-muted text-truncate" style={{ maxWidth: '200px' }} title={val}>
            {val || '—'}
          </div>
        ),
      },
      {
        key: 'quantity',
        label: 'Qty',
        align: 'center',
        render: (val) => <span className="badge bg-light text-dark border">{val}</span>,
      },
      {
        key: 'required_date',
        label: 'Required Date',
        render: (val) => <div className="fs-13">{val ? new Date(val).toLocaleDateString() : 'N/A'}</div>,
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => (
          <Badge bg={getStatusBadge(val)} className="px-2 py-1">
            {val}
          </Badge>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        onClick: (item) => router.push(`/asset-management/asset-request/${item.id}?company=${company}`),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (item) => {
          setSelected(item)
          setDeleteError('')
          deleteConfirmModal.show()
        },
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (item) => {
          setSelected(item)
          recordHistoryModal.show()
        },
      },
    ],
    [company, router, can, deleteConfirmModal, recordHistoryModal],
  )

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Asset Request" title="Asset Request" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="asset-request" requiredAction="view">
      <>
        <PageTitle subName="Asset Request" title="Asset Request" />
        {alert.show && (
          <Row>
            <Col xl={12}>
              <Alert variant={alert.type} dismissible onClose={() => setAlert((prev) => ({ ...prev, show: false }))}>
                {alert.message}
              </Alert>
            </Col>
          </Row>
        )}

        <Row>
          <Col xl={12}>
            <AssetRequestFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              disabled={assetRequestModal.open}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              requestType={requestType}
              requestTypeOptions={requestTypeOptions}
              onRequestTypeChange={handleRequestTypeChange}
              onCreateAssetRequest={handleCreateAssetRequest}
              onOpenHistory={handleOpenHistory}
              categoryOptions={categoryOptions}
              category={category}
              onCategoryChange={handleCategoryChange}
              subCategoryOptions={subCategoryOptions}
              subCategory={subCategory}
              onSubCategoryChange={handleSubCategoryChange}
              projectCodeOptions={projectCodeOptions}
              projectCode={projectCode}
              onProjectCodeChange={handleProjectCodeChange}
              statusOptions={statusOptions}
              status={status}
              onStatusChange={handleStatusChange}
              durationTypeOptions={durationTypeOptions}
              durationType={durationType}
              onDurationTypeChange={handleDurationTypeChange}
              onResetFilter={handleResetFilter}
            />

            <AssetRequestModal
              show={assetRequestModal.open}
              onHide={assetRequestModal.hide}
              onSave={handleSaveAssetRequest}
              submitting={submitting}
              error={modalError}
              company={company}
              companyName={companyOptions.find((item) => item.value === company)?.label || ''}
              categoryOptions={categories}
              subCategoryOptions={subCategories}
              projectOptions={projects}
              requestTypeOptions={requestTypes}
              durationTypeOptions={durationTypes}
              employeeOptions={[]}
              mode={modalMode}
              initialData={selected}
            />

            <AssetRequestTableSection
              data={requests}
              columns={columns}
              actions={actions}
              loading={tableLoading}
              pagination={pagination}
              onPageChange={(page) => {
                setPagination((p) => ({ ...p, currentPage: page }))
                const params = new URLSearchParams(searchParams.toString())
                params.set('page', String(page))
                router.replace(`${pathname}?${params.toString()}`)
              }}
              pageSize={pageSize}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setPagination((p) => ({ ...p, currentPage: 1 }))
                const params = new URLSearchParams(searchParams.toString())
                params.set('page_size', String(size))
                params.set('page', '1')
                router.replace(`${pathname}?${params.toString()}`)
              }}
              searchInput={searchInput}
              onSearchChange={setSearchInput}
              company={company}
              searchDisabled={assetRequestModal.open}
              hideSearch={assetRequestModal.open}
              onRowClick={(row) => router.push(`/asset-management/asset-request/${row.id}?company=${company}`)}
              rowClassName={() => 'entity-list-row'}
            />
          </Col>
        </Row>

        <DeleteConfirmModal
          show={deleteConfirmModal.open}
          onHide={deleteConfirmModal.hide}
          onConfirm={handleDeleteConfirm}
          title="Delete Asset Request"
          message="Are you sure you want to delete this asset request?"
          itemName={selected?.description}
          submitting={deleting}
          error={deleteError}
        />

        <RecordHistoryModal
          show={recordHistoryModal.open}
          onHide={recordHistoryModal.hide}
          fetchData={() => assetRequestApi.getHistory(selected?.id)}
          modelName="Asset Request"
        />

        <HistoryViewModal show={historyModal.open} onHide={historyModal.hide} fetchData={assetRequestApi.getHistory} />
      </>
    </PageAccessGuard>
  )
}

export default AssetRequestPage
