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

import { rfqApi } from './utils/rfqApi'
import RfqFilters from './components/RfqFilters'
import RfqTableSection from './components/RfqTableSection'
import { useRfqTableConfig } from './hooks/useRfqTableConfig'
import CreateRfqModal from './components/CreateRfqModal'

const RfqsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions(
    'request-for-quotation',
    ['view', 'create', 'update', 'audit-view', 'submit', 'cancel', 'publish']
  )

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
      cancel: hasPermission('cancel'),
      publish: hasPermission('publish'),
    }),
    [hasPermission]
  )

  // Query Params
  const status = searchParams.get('status') || ''
  const supplier = searchParams.get('supplier') || ''
  const raisedRequisitionForPo = searchParams.get('raised_requisition_for_po') || ''
  const po = searchParams.get('po') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Filter Options State
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [statusOptions, setStatusOptions] = useState([])
  const [supplierOptions, setSupplierOptions] = useState([])
  const [raisedRequisitionOptions, setRaisedRequisitionOptions] = useState([])
  const [purchaseOrderOptions, setPurchaseOrderOptions] = useState([])

  // Records and Listing State
  const [rfqs, setRfqs] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedRecord, setSelectedRecord] = useState(null)

  const recordHistory = useModal()
  const historyModal = useModal()
  const createModal = useModal()

  const companyName = useMemo(
    () => companies.find((item) => String(item.id) === String(company))?.company_name ?? '',
    [companies, company]
  )

  useEffect(() => {
    document.title = companyName
      ? `Request For Quotation (RFQ) - ${companyName} - NEXORA`
      : 'Request For Quotation (RFQ) - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  // Fetch RFQs List
  const fetchRfqs = useCallback(
    async (compId, pageNum, size, filters = {}) => {
      if (!compId) return
      setTableLoading(true)
      try {
        const data = await rfqApi.list(compId, size, pageNum, filters)
        setRfqs(data.results || [])
        setPagination({
          currentPage: data.pagination?.current_page ?? 1,
          totalPage: data.pagination?.total_pages ?? 1,
          previousPage: data.pagination?.has_previous ? (data.pagination?.current_page - 1) : null,
          nextPage: data.pagination?.has_next ? (data.pagination?.current_page + 1) : null,
          totalRecords: data.pagination?.total_count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch RFQs.', 'danger')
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
      setRaisedRequisitionOptions([])
      setPurchaseOrderOptions([])
      return
    }

    try {
      const data = await rfqApi.getUtils({ company_id: compId })

      // Map suppliers
      const rawSuppliers = data?.suppliers || []
      setSupplierOptions(
        rawSuppliers.map((s) => ({
          value: String(s.id),
          label: s.supplier_name,
        }))
      )

      // Map raised requisitions for PO
      const rawRequisitions = data?.raised_requisitions_for_po || []
      setRaisedRequisitionOptions(
        rawRequisitions.map((r) => ({
          value: String(r.id),
          label: r.requisition_no,
        }))
      )

      // Map purchase orders
      const rawPOs = data?.purchase_orders || []
      setPurchaseOrderOptions(
        rawPOs.map((p) => ({
          value: String(p.id),
          label: p.po_no || p.po_number || String(p.id),
        }))
      )
    } catch (err) {
      setSupplierOptions([])
      setRaisedRequisitionOptions([])
      setPurchaseOrderOptions([])
      showToast(err.message || 'Failed to load options for company.', 'danger')
    }
  }, [])

  // Initial load
  useEffect(() => {
    ;(async () => {
      try {
        const data = await rfqApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        // Map status options
        const rawStatuses = data?.status || {}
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
      setRfqs([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadCompanyUtils(id)
      patchUrl({ company_id: id }, ['status', 'supplier', 'raised_requisition_for_po', 'po', 'date_from', 'date_to', 'search', 'page'])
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
    patchUrl({}, ['status', 'supplier', 'raised_requisition_for_po', 'po', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (supplier) filters.supplier = supplier
    if (raisedRequisitionForPo) filters.raised_requisition_for_po = raisedRequisitionForPo
    if (po) filters.po = po
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, supplier, raisedRequisitionForPo, po, dateFrom, dateTo, searchTextFromUrl])

  const canResetFilter = useMemo(
    () => Boolean(status || supplier || raisedRequisitionForPo || po || dateFrom || dateTo || searchTextFromUrl),
    [status, supplier, raisedRequisitionForPo, po, dateFrom, dateTo, searchTextFromUrl]
  )

  // Fetch list on filter / pagination changes
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchRfqs(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchRfqs, initLoading])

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
      router.push(`/procurement-management/request-for-quotation/${row.id}?company_id=${company}`)
    },
    [router, company]
  )

  // Table Configuration Hook
  const { columns, actions } = useRfqTableConfig({
    can,
    setSelectedRecord,
    recordHistory,
    onView: handleViewDetails,
  })

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Request For Quotation (RFQ)"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Configuration...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="request-for-quotation" requiredAction="view">
      <>
        <PageTitle subName="Procurement" title="Request For Quotation (RFQ)" />

        <Row>
          <Col xl={12}>
            <RfqFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusOptions}
              supplierOptions={supplierOptions}
              raisedRequisitionOptions={raisedRequisitionOptions}
              purchaseOrderOptions={purchaseOrderOptions}
              filters={{
                status,
                supplier,
                raised_requisition_for_po: raisedRequisitionForPo,
                po,
                date_from: dateFrom,
                date_to: dateTo,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              onClearFilters={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditView}
              onOpenHistory={historyModal.show}
            />

            <RfqTableSection
              data={rfqs}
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
          fetchData={() => rfqApi.getModelHistory()}
          onHide={historyModal.hide}
          modelName="RFQ Model History"
        />

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => rfqApi.getHistory(selectedRecord?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelectedRecord(null)
          }}
          modelName="RFQ"
        />

        <CreateRfqModal
          show={createModal.open}
          onHide={createModal.hide}
          companyId={company}
          onSuccess={(newRfq) => {
            if (newRfq?.id) {
              router.push(`/procurement-management/request-for-quotation/${newRfq.id}?company_id=${company}`)
            } else {
              fetchRfqs(company, page, pageSize, activeFilters)
            }
          }}
        />

        <style jsx global>{`
          tr:hover .rfq-no-link {
            text-decoration: underline !important;
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default RfqsPage