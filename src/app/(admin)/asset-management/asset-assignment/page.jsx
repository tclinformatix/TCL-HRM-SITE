'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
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
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const removeModal = useModal()
  const historyModal = useModal()
  const recordHistoryModal = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-assignment', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const can = useMemo(
    () => ({
      view: hasPermission('view'),
      create: hasPermission('create'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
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
  const [createSubmitting, setCreateSubmitting] = useState(false)
  const [createError, setCreateError] = useState('')
  const [selected, setSelected] = useState(null)
  const [removeError, setRemoveError] = useState('')
  const [removing, setRemoving] = useState(false)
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
  const requestOptions = useOpt(approvedRequests, 'id', (item) => `#${item.id} - ${item.description || 'N/A'}`)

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
  const handleOpenHistory = useCallback(() => historyModal.show(), [historyModal])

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
        await assetAssignmentApi.create(payload)
        setShowCreateModal(false)
        showToast('Asset assignment created successfully.', 'success')
        await fetchAssignments(company, pagination.currentPage, pageSize, activeFilters)
      } catch (err) {
        setCreateError(err.message || 'Failed to create asset assignment.')
      } finally {
        setCreateSubmitting(false)
      }
    },
    [activeFilters, company, fetchAssignments, pageSize, pagination.currentPage],
  )

  const handleRemoveConfirm = useCallback(async () => {
    if (!selected) return

    setRemoving(true)
    setRemoveError('')
    try {
      await assetAssignmentApi.remove(selected.pk ?? selected.id)
      showToast('Asset assignment removed successfully.', 'success')
      removeModal.hide()
      setSelected(null)
      await fetchAssignments(company, pagination.currentPage, pageSize, activeFilters)
    } catch (err) {
      setRemoveError(err.message || 'Failed to remove asset assignment.')
    } finally {
      setRemoving(false)
    }
  }, [selected, removeModal, fetchAssignments, company, pagination.currentPage, pageSize, activeFilters])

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
            <div className="entity-name-link fw-semibold text-dark">{value || '—'}</div>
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

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        visible: can.view,
        onClick: (row) => window.location.assign(`/asset-management/asset-assignment/${row.pk ?? row.id}?company=${company}`),
      },
      {
        key: 'remove',
        label: 'Remove',
        icon: 'solar:minus-circle-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (row) => {
          setSelected(row)
          setRemoveError('')
          removeModal.show()
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (row) => {
          setSelected(row)
          recordHistoryModal.show()
        },
      },
    ],
    [can, company, removeModal, recordHistoryModal],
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
              disabled={showCreateModal}
            />

            <AssetAssignmentTableSection
              data={assignments}
              columns={columns}
              actions={actions}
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
              searchDisabled={showCreateModal}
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

        <DeleteConfirmModal
          show={removeModal.open}
          onHide={removeModal.hide}
          onConfirm={handleRemoveConfirm}
          title="Remove Asset Assignment"
          message="Are you sure you want to remove this asset assignment?"
          itemName={selected?.asset_name || selected?.asset_code || ''}
          submitting={removing}
          error={removeError}
          confirmLabel="Remove"
          confirmVariant="danger"
        />

        <RecordHistoryModal
          show={recordHistoryModal.open}
          onHide={recordHistoryModal.hide}
          fetchData={() => assetAssignmentApi.getHistory(selected?.pk ?? selected?.id)}
          modelName="Asset Assignment"
        />

        <HistoryViewModal show={historyModal.open} onHide={historyModal.hide} fetchData={assetAssignmentApi.getModelHistory} />
      </>
    </PageAccessGuard>
  )
}

export default AssetAssignmentPage
