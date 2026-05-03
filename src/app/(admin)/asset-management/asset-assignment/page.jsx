'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Col, Modal, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'
import useOpt from '@/hooks/useOpt'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import { assetCategoryApi } from '../asset-category/utils/assetCategoryApi'
import { assetAssignmentApi } from './utils/assetAssignmentApi'
import AssetAssignmentFilters from './components/AssetAssignmentFilters'
import AssetAssignmentTableSection from './components/AssetAssignmentTableSection'
import AssetAssignmentCreateModal from './modals/AssetAssignmentCreateModal'
import { EMPTY_PAGINATION } from '@/utils/pagination'

const AssetAssignmentPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-assignment', ['view', 'create', 'audit-view-model'])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const [initLoading, setInitLoading] = useState(true)
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [statuses, setStatuses] = useState([])
  const [status, setStatus] = useState(searchParams.get('status') || '')
  const [assignments, setAssignments] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [pageSize, setPageSize] = useState(20)
  const [searchText, setSearchText] = useState(searchParams.get('search') || '')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [createSubmitting, setCreateSubmitting] = useState(false)
  const [createError, setCreateError] = useState('')
  const [assets, setAssets] = useState([])
  const [employees, setEmployees] = useState([])
  const [locations, setLocations] = useState([])
  const [projects, setProjects] = useState([])
  const [approvedRequests, setApprovedRequests] = useState([])

  const loadStatusUtils = useCallback(async (companyId) => {
    if (!companyId) {
      setStatuses([])
      setAssets([])
      setEmployees([])
      setLocations([])
      setProjects([])
      setApprovedRequests([])
      return
    }

    try {
      const data = await assetAssignmentApi.getUtils(companyId)
      const statusEntries = Object.entries(data.status || {})
      setStatuses(statusEntries.map(([value, label]) => ({ id: value, name: label })))
      setAssets(data.assets || [])
      setEmployees(data.employees || [])
      setLocations(data.locations || [])
      setProjects(data.projects || [])
      setApprovedRequests(data.approved_asset_request || [])
    } catch (err) {
      setStatuses([])
      setAssets([])
      setEmployees([])
      setLocations([])
      setProjects([])
      setApprovedRequests([])
      showToast(err.message || 'Failed to load assignment options.', 'danger')
    }
  }, [])

  const loadCompanies = useCallback(async () => {
    try {
      const data = await assetCategoryApi.getUtils(null)
      const companyList = data.companies || []
      setCompanies(companyList)

      if (companyList.length > 0) {
        const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
        let targetCompanyId = urlCompanyId

        if (!targetCompanyId || !companyList.some((item) => String(item.id) === String(targetCompanyId))) {
          targetCompanyId = companyList[0].id.toString()
        }

        setCompany(targetCompanyId)

        if (String(urlCompanyId || '') !== String(targetCompanyId || '')) {
          patchUrl('company', targetCompanyId)
        }

        await loadStatusUtils(targetCompanyId)
      }
    } catch (err) {
      setCompanies([])
      setStatuses([])
      showToast(err.message || 'Failed to load asset assignment filters.', 'danger')
    } finally {
      setInitLoading(false)
    }
  }, [loadStatusUtils, patchUrl, searchParams])

  useEffect(() => {
    loadCompanies()
  }, [loadCompanies])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses, 'id', 'name')
  const assetOptions = useOpt(assets, 'asset_pk', (item) => `${item.asset_name} (${item.asset_code})`)
  const operatorOptions = useOpt(employees, 'employee_id', 'employee_full_name')
  const locationOptions = useOpt(locations, 'id', 'location_name')
  const projectOptions = useOpt(projects, 'project_code', 'project_name')
  const requestOptions = useOpt(approvedRequests, 'id', (item) => `#${item.id} - ${item.requester?.employee_name}`)

  const canResetFilter = useMemo(() => Boolean(String(status || '').trim()), [status])

  const handleCompanyChange = useCallback(
    async (value) => {
      setCompany(value)
      setStatus('')
      patchUrl({ company: value }, ['status'])
      await loadStatusUtils(value)
    },
    [loadStatusUtils, patchUrl],
  )

  const handleStatusChange = useCallback(
    (value) => {
      setStatus(value)
      patchUrl('status', value)
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(() => {
    setStatus('')
    setSearchText('')
    patchUrl({}, ['status'])
  }, [patchUrl])

  const handleOpenCreate = useCallback(() => setShowCreateModal(true), [])
  const handleOpenHistory = useCallback(() => setShowHistoryModal(true), [])

  const fetchAssignments = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetAssignmentApi.getList({ companyId, pageSize: size, page, filters })
        setAssignments(data.results || [])
        setPagination({
          currentPage: data.current_page || 1,
          totalPage: data.total_pages || 1,
          totalRecords: data.count || 0,
          nextPage: data.next,
          previousPage: data.previous,
        })
        patchUrl({
          page: String(data.current_page || 1),
          page_size: String(size),
          company: companyId,
          status: filters.status || '',
          search: filters.search || '',
        })
      } catch (err) {
        setAssignments([])
        setPagination(EMPTY_PAGINATION)
        showToast(err.message || 'Failed to load asset assignments.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [patchUrl],
  )
  const activeFilters = useMemo(() => {
    const filters = {}
    const trimmedSearch = String(searchText || '').trim()
    if (status) filters.status = status
    if (trimmedSearch) filters.search = trimmedSearch
    return filters
  }, [searchText, status])

  const handleCreateAssignment = useCallback(
    async (payload) => {
      setCreateSubmitting(true)
      setCreateError('')

      try {
        const response = await assetAssignmentApi.create(payload)
        const newId = response?.pk || response?.id
        setShowCreateModal(false)
        showToast('Asset assignment created successfully.', 'success')

        if (newId) {
          router.push(`/asset-management/asset-assignment/${newId}?company=${company}`)
        } else {
          await fetchAssignments(company, pagination.currentPage, pageSize, activeFilters)
        }
      } catch (err) {
        setCreateError(err.message || 'Failed to create asset assignment.')
      } finally {
        setCreateSubmitting(false)
      }
    },
    [activeFilters, company, fetchAssignments, pageSize, pagination.currentPage, router],
  )

  useEffect(() => {
    if (!company || initLoading) return

    const timer = setTimeout(() => {
      fetchAssignments(company, 1, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(timer)
  }, [company, pageSize, activeFilters, fetchAssignments, initLoading])

  const columns = useMemo(
    () => [
      {
        key: 'asset_name',
        label: 'Asset',
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark">{value || '—'}</div>
            <small className="text-muted">{record?.asset_code || '—'}</small>
          </div>
        ),
      },
      { key: 'assigned_from', label: 'Assigned From' },
      { key: 'assigned_to', label: 'Assigned To' },
      {
        key: 'asset_assignment_status',
        label: 'Status',
        render: (value) => <span className="fw-semibold text-dark">{value || '—'}</span>,
      },
      {
        key: 'operator_information',
        label: 'Operator',
        render: (_, record) => record?.operator_information?.employee_full_name || record?.operator_information?.employee_id || '—',
      },
    ],
    [],
  )

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Assignments"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-assignment" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Assignments" />
        <Row>
          <Col xl={12}>
            <AssetAssignmentFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusOptions}
              status={status}
              onStatusChange={handleStatusChange}
              onResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateAssignment={handleOpenCreate}
              onOpenHistory={handleOpenHistory}
            />

            <AssetAssignmentTableSection
              data={assignments}
              columns={columns}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={(size) => {
                setPageSize(size)
                fetchAssignments(company, 1, size, activeFilters)
              }}
              onPageChange={(page) => fetchAssignments(company, page, pageSize, activeFilters)}
              company={company}
              onRowClick={(row) => window.location.assign(`/asset-management/asset-assignment/${row.pk ?? row.id}?company=${company}`)}
              rowClassName={() => 'entity-list-row'}
              emptyAction={
                can.create
                  ? {
                      label: 'Create Assignment',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: handleOpenCreate,
                    }
                  : null
              }
            />
          </Col>
        </Row>

        <AssetAssignmentCreateModal
          show={showCreateModal}
          onHide={() => {
            setShowCreateModal(false)
            setCreateError('')
          }}
          onSave={handleCreateAssignment}
          submitting={createSubmitting}
          error={createError}
          companyName={companyOptions.find((item) => item.value === company)?.label || ''}
          assetOptions={assetOptions}
          operatorOptions={operatorOptions}
          locationOptions={locationOptions}
          projectOptions={projectOptions}
          requestOptions={requestOptions}
          approvedRequests={approvedRequests}
        />

        <Modal show={showHistoryModal} onHide={() => setShowHistoryModal(false)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Assignment History</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="mb-0">Assignment history modal placeholder. We will connect the history data next.</p>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowHistoryModal(false)}>
              Close
            </Button>
          </Modal.Footer>
        </Modal>
      </>
    </PageAccessGuard>
  )
}

export default AssetAssignmentPage
