'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'

import { purchaseOrderApi } from './utils/purchaseOrderApi'
import PurchaseOrderFilters from './components/PurchaseOrderFilters'
import PurchaseOrderTableSection from './components/PurchaseOrderTableSection'
import { usePurchaseOrderTableConfig } from './hooks/usePurchaseOrderTableConfig'
import CreatePurchaseOrderModal from './components/CreatePurchaseOrderModal'

const PurchaseOrdersPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions(
    'purchase-order',
    ['view', 'create', 'update', 'audit-view', 'audit-view-model', 'submit', 'cancel', 'resubmit']
  )

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
      submit: hasPermission('submit'),
      resubmit: hasPermission('resubmit'),
      cancel: hasPermission('cancel'),
    }),
    [hasPermission]
  )

  // Query Params
  const status = searchParams.get('status') || ''
  const supplier = searchParams.get('supplier') || ''
  const rfq = searchParams.get('rfq') || ''
  const raisedForPo = searchParams.get('raised_for_po') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const poCreationType = searchParams.get('po_creation_type') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Filter Options State
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [statusOptions, setStatusOptions] = useState([])
  const [supplierOptions, setSupplierOptions] = useState([])
  const [rfqOptions, setRfqOptions] = useState([])
  const [raisedForPoOptions, setRaisedForPoOptions] = useState([])

  // Records and Listing State
  const [purchaseOrders, setPurchaseOrders] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [searchText, setSearchText] = useState(searchTextFromUrl)
  
  const [selectedRecord, setSelectedRecord] = useState(null)

  const recordHistory = useModal()
  const historyModal = useModal()
  const createModal = useModal()

  const [initialMode, setInitialMode] = useState('')
  const [initialSourceId, setInitialSourceId] = useState('')
  const [initialSourceLabel, setInitialSourceLabel] = useState('')

  const companyName = useMemo(
    () => companies.find((item) => String(item.id) === String(company))?.company_name ?? '',
    [companies, company]
  )

  useEffect(() => {
    document.title = companyName
      ? `Purchase Orders - ${companyName} - NEXORA`
      : 'Purchase Orders - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  useEffect(() => {
    if (searchParams.get('create') === 'true' && can.create) {
      const mode = searchParams.get('mode') || ''
      const sourceId = searchParams.get('source_id') || ''
      const sourceLabel = searchParams.get('source_label') || ''
      setInitialMode(mode)
      setInitialSourceId(sourceId)
      setInitialSourceLabel(sourceLabel)
      createModal.show()
      patchUrl({}, ['create', 'mode', 'source_id', 'source_label'])
    }
  }, [searchParams, can.create, patchUrl, createModal])

  // Fetch PO List
  const fetchPurchaseOrders = useCallback(
    async (compId, pageNum, size, filters = {}) => {
      if (!compId) return
      setTableLoading(true)
      try {
        const data = await purchaseOrderApi.list(compId, size, pageNum, filters)
        setPurchaseOrders(data.results || [])
        setPagination({
          currentPage: data.pagination?.current_page ?? 1,
          totalPage: data.pagination?.total_pages ?? 1,
          previousPage: data.pagination?.has_previous ? (data.pagination?.current_page - 1) : null,
          nextPage: data.pagination?.has_next ? (data.pagination?.current_page + 1) : null,
          totalRecords: data.pagination?.total_count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch purchase orders.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    []
  )

  // Fetch options for selected company
  const loadCompanyUtils = useCallback(async (compId) => {
    if (!compId) {
      setSupplierOptions([])
      setRfqOptions([])
      setRaisedForPoOptions([])
      return
    }

    try {
      const data = await purchaseOrderApi.getUtils({ company_id: compId })

      // Map suppliers
      const rawSuppliers = data?.suppliers || []
      setSupplierOptions(
        rawSuppliers.map((s) => ({
          value: String(s.id),
          label: s.supplier_name,
        }))
      )

      // Map rfqs
      const rawRfqs = data?.rfq || []
      setRfqOptions(
        rawRfqs.map((r) => ({
          value: String(r.id),
          label: r.rfq_no || r.rfq_code || r.name || r.title || String(r.id),
        }))
      )

      // Map raised for POs
      const rawRaisedForPos = data?.raised_for_po || []
      setRaisedForPoOptions(
        rawRaisedForPos.map((r) => ({
          value: String(r.id),
          label: r.requisition_no,
        }))
      )
    } catch (err) {
      setSupplierOptions([])
      setRfqOptions([])
      setRaisedForPoOptions([])
      showToast(err.message || 'Failed to load options for company.', 'danger')
    }
  }, [])

  // Initial load
  useEffect(() => {
    ;(async () => {
      try {
        const data = await purchaseOrderApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        // Map status options
        const rawStatuses = data?.purchase_order_status || {}
        setStatusOptions(
          Object.entries(rawStatuses).map(([key, val]) => ({
            value: key,
            label: String(val),
          }))
        )

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company_id') || searchParams.get('company')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadCompanyUtils(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl('company_id', targetCompanyId)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to initialize companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Company selection handler
  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setPurchaseOrders([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadCompanyUtils(id)
      patchUrl({ company_id: id }, ['status', 'supplier', 'rfq', 'raised_for_po', 'date_from', 'date_to', 'po_creation_type', 'search', 'page'])
    },
    [loadCompanyUtils, patchUrl]
  )

  // Filter change handlers
  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl]
  )

  const handleResetFilter = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['status', 'supplier', 'rfq', 'raised_for_po', 'date_from', 'date_to', 'po_creation_type', 'search', 'page'])
  }, [patchUrl])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (supplier) filters.supplier = supplier
    if (rfq) filters.rfq = rfq
    if (raisedForPo) filters.raised_for_po = raisedForPo
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (poCreationType) filters.po_creation_type = poCreationType
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, supplier, rfq, raisedForPo, dateFrom, dateTo, poCreationType, searchTextFromUrl])

  const canResetFilter = useMemo(
    () => Boolean(status || supplier || rfq || raisedForPo || dateFrom || dateTo || poCreationType || searchTextFromUrl),
    [status, supplier, rfq, raisedForPo, dateFrom, dateTo, poCreationType, searchTextFromUrl]
  )

  // Fetch list on filter / pagination changes
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchPurchaseOrders(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchPurchaseOrders, initLoading])

  // Sync Search Query parameter
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handlePageSizeChange = useCallback(
    (size) => {
      patchUrl({ page_size: String(size), page: '1' })
    },
    [patchUrl]
  )

  const companyOptions = useMemo(
    () => companies.map((c) => ({ value: String(c.id), label: c.company_name })),
    [companies]
  )

  const handleViewDetails = useCallback(
    (row) => {
      router.push(`/procurement-management/purchase-order/${row.id}?company_id=${company}`)
    },
    [router, company]
  )

  // Table Configuration Hook
  const { columns, actions } = usePurchaseOrderTableConfig({
    can,
    setSelectedRecord,
    recordHistory,
    onView: handleViewDetails,
  })

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Purchase Orders"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Configuration...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="purchase-order" requiredAction="view">
      <>
        <PageTitle subName="Procurement" title="Purchase Orders" />

        <Row>
          <Col xl={12}>
            <PurchaseOrderFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusOptions}
              supplierOptions={supplierOptions}
              rfqOptions={rfqOptions}
              raisedForPoOptions={raisedForPoOptions}
              filters={{
                status,
                supplier,
                rfq,
                raised_for_po: raisedForPo,
                date_from: dateFrom,
                date_to: dateTo,
                po_creation_type: poCreationType,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              onClearFilters={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={historyModal.show}
            />

            <PurchaseOrderTableSection
              data={purchaseOrders}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(page) => patchUrl({ page: String(page) })}
              company={company}
              onRowClick={handleViewDetails}
              rowClassName={() => 'entity-list-row cursor-pointer'}
            />
          </Col>
        </Row>

        <HistoryViewModal
          show={historyModal.open}
          fetchData={() => purchaseOrderApi.getPoModelHistory()}
          onHide={historyModal.hide}
          modelName="Purchase Order History"
        />

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => purchaseOrderApi.getPoHistory(selectedRecord?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelectedRecord(null)
          }}
          modelName="Purchase Order"
        />

        <CreatePurchaseOrderModal
          show={createModal.open}
          onHide={() => {
            createModal.hide()
            setInitialMode('')
            setInitialSourceId('')
            setInitialSourceLabel('')
          }}
          companyId={company}
          initialCreationType={initialMode}
          initialRaisedForPoId={initialSourceId}
          initialRaisedForPoLabel={initialSourceLabel}
          onSuccess={(newPo) => {
            setInitialMode('')
            setInitialSourceId('')
            setInitialSourceLabel('')
            if (newPo?.id) {
              router.push(`/procurement-management/purchase-order/${newPo.id}?company_id=${company}`)
            } else {
              fetchPurchaseOrders(company, page, pageSize, activeFilters)
            }
          }}
        />
      </>
    </PageAccessGuard>
  )
}

export default PurchaseOrdersPage
