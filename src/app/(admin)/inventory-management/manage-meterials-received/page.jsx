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
import { grnApi } from './utils/grnApi'
import GrnFilters from './components/GrnFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useGrnTableConfig } from './hooks/useGrnTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateGrnModal from './modals/CreateGrnModal'

const GrnPage = () => {
  const [apiError, setApiError] = useState(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'manage-meterials-received': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('manage-meterials-received', 'view'),
      create: hasPermission('manage-meterials-received', 'create'),
      update: hasPermission('manage-meterials-received', 'update'),
      delete: hasPermission('manage-meterials-received', 'delete'),
      auditView: hasPermission('manage-meterials-received', 'audit-view'),
      auditViewModel: hasPermission('manage-meterials-received', 'audit-view-model'),
      submit: hasPermission('manage-meterials-received', 'submit'),
    }),
    [hasPermission],
  )

  // URL States
  const status = searchParams.get('status') || ''
  const purchaseOrder = searchParams.get('purchase_order') || ''
  const warehouse = searchParams.get('warehouse') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const isReversed = searchParams.get('is_reversed') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Data States
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [grnList, setGrnList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  // Filter Dropdowns
  const [grnStatuses, setGrnStatuses] = useState({})
  const [purchaseOrders, setPurchaseOrders] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [currencies, setCurrencies] = useState([])
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedGrn, setSelectedGrn] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Modals
  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const fetchGrnList = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await grnApi.list(companyId, size, pageNum, filters)
      setGrnList(data.results || [])
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to fetch Materials Received records.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setGrnStatuses({})
      setPurchaseOrders([])
      setWarehouses([])
      setCurrencies([])
      return
    }

    try {
      const utils = await grnApi.getUtils(companyId)
      setGrnStatuses(utils?.goods_receipt_note_status || {})
      setPurchaseOrders(Array.isArray(utils?.purchase_orders) ? utils.purchase_orders : [])
      setWarehouses(Array.isArray(utils?.warehouse) ? utils.warehouse : [])
      setCurrencies(Array.isArray(utils?.currency) ? utils.currency : [])
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    }
  }, [])

  // Load companies and initial state
  useEffect(() => {
    ; (async () => {
      try {
        const data = await grnApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadOptions(targetCompanyId)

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
    if (status) filters.status = status
    if (purchaseOrder) filters.purchase_order = purchaseOrder
    if (warehouse) filters.warehouse = warehouse
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (isReversed) filters.is_reversed = isReversed
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, purchaseOrder, warehouse, dateFrom, dateTo, isReversed, searchTextFromUrl])

  // Fetch list with debouncing when parameters change
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchGrnList(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchGrnList, initLoading])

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
      setGrnList([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, ['status', 'purchase_order', 'warehouse', 'date_from', 'date_to', 'is_reversed', 'search', 'page'])
    },
    [patchUrl, loadOptions],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    patchUrl({}, ['status', 'purchase_order', 'warehouse', 'date_from', 'date_to', 'is_reversed', 'search', 'page'])
  }, [patchUrl])

  // Form Submission for Create GRN
  const handleCreateGrn = async (data) => {
    setSubmitting(true)
    try {
      const res = await grnApi.create(data)
      const grnData = res?.data || res
      showToast('Materials Received record created successfully.', 'success')
      createModal.hide()
      if (grnData && grnData.id) {
        router.push(`/inventory-management/manage-meterials-received/${grnData.id}?company=${company}`)
      } else {
        fetchGrnList(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Materials Received record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete GRN confirmation
  const handleDeleteGrn = async () => {
    if (!selectedGrn?.id) return
    setSubmitting(true)
    try {
      await grnApi.delete(selectedGrn.id)
      showToast('Materials Received record deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedGrn(null)
      fetchGrnList(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt or useMemo
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const statusOptions = useMemo(() => {
    return Object.entries(grnStatuses || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [grnStatuses])

  const poOptions = useMemo(() => {
    return purchaseOrders.map((po) => ({
      value: po.id,
      label: po.po_no,
    }))
  }, [purchaseOrders])

  const warehouseOptions = useMemo(() => {
    return warehouses.map((w) => ({
      value: w.id,
      label: `${w.code || ''} - ${w.name || ''}`,
    }))
  }, [warehouses])

  const currencyOptions = useMemo(() => {
    return currencies.map((cur) => ({
      value: cur.id,
      label: `${cur.code} - ${cur.name}`,
    }))
  }, [currencies])

  const { columns, actions, searchPlaceholder } = useGrnTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/manage-meterials-received/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedGrn(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedGrn(row)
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
        title="Materials Received"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="manage-meterials-received" requiredAction="view">
      <PageTitle title="Materials Received Management" />
      <Row>
        <Col xl={12}>
          <GrnFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            statusOptions={statusOptions}
            poOptions={poOptions}
            warehouseOptions={warehouseOptions}
            filters={{
              status,
              purchase_order: purchaseOrder,
              warehouse,
              date_from: dateFrom,
              date_to: dateTo,
              is_reversed: isReversed,
            }}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
          />

          <SmartTableSection
            data={grnList}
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
            onRowClick={(row) => router.push(`/inventory-management/manage-meterials-received/${row.id}?company=${company}`)}
            emptyText="No Materials Received Records Found."
            selectCompanyText="Select A Company To Load Materials Received Records."
          />
        </Col>
      </Row>

      <CreateGrnModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateGrn}
        companyId={company}
        purchaseOrderOptions={poOptions}
        warehouseOptions={warehouseOptions}
        currencyOptions={currencyOptions}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedGrn(null)
        }}
        onConfirm={handleDeleteGrn}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this Materials Received record?"
        itemName={selectedGrn?.grn_no}
        submitting={submitting}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={grnApi.getModelHistory}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedGrn(null)
        }}
        fetchData={() => grnApi.getHistory(selectedGrn?.id)}
        modelName={`Materials Received: ${selectedGrn?.grn_no}`}
      />
    </PageAccessGuard>
  )
}

export default GrnPage
