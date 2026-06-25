'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { uomApi } from './utils/uomApi'
import UomFilters from './components/UomFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useUomTableConfig } from './hooks/useUomTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateUomModal from './modals/CreateUomModal'

const UomPage = () => {
  const [apiError, setApiError] = useState(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'unit-of-measurement': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('unit-of-measurement', 'view'),
      create: hasPermission('unit-of-measurement', 'create'),
      update: hasPermission('unit-of-measurement', 'update'),
      delete: hasPermission('unit-of-measurement', 'delete'),
      auditView: hasPermission('unit-of-measurement', 'audit-view'),
      auditViewModel: hasPermission('unit-of-measurement', 'audit-view-model'),
    }),
    [hasPermission],
  )

  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [uoms, setUoms] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedUom, setSelectedUom] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const fetchUoms = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await uomApi.list(companyId, size, pageNum, filters)
      setUoms(data.results || [])
      setPagination({
        currentPage: data.current_page ?? 1,
        totalPage: data.total_pages ?? 1,
        previousPage: data.previous,
        nextPage: data.next,
        totalRecords: data.count ?? 0,
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to fetch UOMs.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  // Load companies and initial state
  useEffect(() => {
    ; (async () => {
      try {
        const data = await uomApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl('company', targetCompanyId)
          }
        }
      } catch (err) {
        if (err.status === 404 || err.status === 500) {
          setApiError(err)
        } else {
          showToast(err.message || 'Failed to load companies.', 'danger')
        }
      } finally {
        setInitLoading(false)
      }
    })()
  }, [])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [searchTextFromUrl])

  // Fetch list with debouncing when parameters change
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchUoms(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchUoms, initLoading])

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setUoms([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      patchUrl({ company: id }, ['search', 'page'])
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    patchUrl({}, ['search', 'page'])
  }, [patchUrl])

  // Form Submission for Create UOM
  const handleCreateUom = async (data) => {
    setSubmitting(true)
    try {
      const res = await uomApi.create(data)
      showToast('UOM created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/unit-of-measurement/${res.id}?company=${company}`)
      } else {
        fetchUoms(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create UOM.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete UOM confirmation
  const handleDeleteUom = async () => {
    if (!selectedUom?.id) return
    setSubmitting(true)
    try {
      await uomApi.delete(selectedUom.id)
      showToast('UOM deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedUom(null)
      fetchUoms(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete UOM.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const { columns, actions, searchPlaceholder } = useUomTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/unit-of-measurement/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedUom(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedUom(row)
      deleteConfirmModal.show()
    },
  })

  if (apiError) {
    if (apiError.status === 404) {
      return <NotFound />
    }
    if (apiError.status === 500) {
      return (
        <ErrorPage
          error={apiError}
          reset={() => {
            setApiError(null)
            window.location.reload()
          }}
        />
      )
    }
  }

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="UOM"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="unit-of-measurement" requiredAction="view">
      <PageTitle title="Unit of Measurement" />
      <Row>
        <Col xl={12}>
          <UomFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            filters={{}}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
          />

          <SmartTableSection
            data={uoms}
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
            company={company}
            onRowClick={(row) => router.push(`/inventory-management/unit-of-measurement/${row.id}?company=${company}`)}
            emptyText="No Unit of Measurement Records Found."
            selectCompanyText="Select A Company To Load Unit of Measurement Records."
          />
        </Col>
      </Row>

      <CreateUomModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateUom}
        company={company}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedUom(null)
        }}
        onConfirm={handleDeleteUom}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this UOM?"
        itemName={selectedUom?.name}
        submitting={submitting}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={uomApi.getModelHistory}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedUom(null)
        }}
        fetchData={() => uomApi.getHistory(selectedUom?.id)}
        modelName={`UOM: ${selectedUom?.name}`}
      />
    </PageAccessGuard>
  )
}

export default UomPage
