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
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'

import { supplierQuotationApi } from './utils/supplierQuotationApi'
import SupplierQuotationFilters from './components/SupplierQuotationFilters'
import SupplierQuotationTableSection from './components/SupplierQuotationTableSection'
import { useSupplierQuotationTableConfig } from './hooks/useSupplierQuotationTableConfig'

const SupplierQuotationsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions(
    'supplier-quotation',
    ['view', 'audit-view']
  )

  const can = useMemo(
    () => ({
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission]
  )

  // Query Params
  const rfq = searchParams.get('rfq') || ''
  const supplier = searchParams.get('supplier') || ''
  const status = searchParams.get('status') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Options State
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [rfqOptions, setRfqOptions] = useState([])
  const [supplierOptions, setSupplierOptions] = useState([])
  const [statusOptions, setStatusOptions] = useState([])

  // Records state
  const [quotations, setQuotations] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedRecord, setSelectedRecord] = useState(null)

  const recordHistory = useModal()
  const historyModal = useModal()

  const companyName = useMemo(
    () => companies.find((item) => String(item.id) === String(company))?.company_name ?? '',
    [companies, company]
  )

  useEffect(() => {
    document.title = companyName
      ? `Supplier Quotations - ${companyName} - NEXORA`
      : 'Supplier Quotations - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  // Fetch Quotations List
  const fetchQuotations = useCallback(
    async (compId, pageNum, size, filters = {}) => {
      if (!compId) return
      setTableLoading(true)
      try {
        const data = await supplierQuotationApi.list(compId, size, pageNum, filters)
        setQuotations(data.results || [])
        setPagination({
          currentPage: data.pagination?.current_page ?? 1,
          totalPage: data.pagination?.total_pages ?? 1,
          previousPage: data.pagination?.has_previous ? (data.pagination?.current_page - 1) : null,
          nextPage: data.pagination?.has_next ? (data.pagination?.current_page + 1) : null,
          totalRecords: data.pagination?.total_count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch supplier quotations.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    []
  )

  // Fetch options for selected company
  const loadCompanyUtils = useCallback(async (compId) => {
    if (!compId) {
      setRfqOptions([])
      setSupplierOptions([])
      return
    }

    try {
      const data = await supplierQuotationApi.getUtils({ company_id: compId })

      // Map rfqs
      const rawRfqs = data?.rfqs || []
      setRfqOptions(
        rawRfqs.map((r) => ({
          value: String(r.id),
          label: r.rfq_no,
        }))
      )

      // Map suppliers
      const rawSuppliers = data?.suppliers || []
      setSupplierOptions(
        rawSuppliers.map((s) => ({
          value: String(s.id),
          label: s.supplier_name,
        }))
      )
    } catch (err) {
      setRfqOptions([])
      setSupplierOptions([])
      showToast(err.message || 'Failed to load options for company.', 'danger')
    }
  }, [])

  // Initial load
  useEffect(() => {
    ;(async () => {
      try {
        const data = await supplierQuotationApi.getUtils()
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
      setQuotations([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadCompanyUtils(id)
      patchUrl({ company_id: id }, ['rfq', 'supplier', 'status', 'date_from', 'date_to', 'search', 'page'])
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
    patchUrl({}, ['rfq', 'supplier', 'status', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (rfq) filters.rfq = rfq
    if (supplier) filters.supplier = supplier
    if (status) filters.status = status
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [rfq, supplier, status, dateFrom, dateTo, searchTextFromUrl])

  const canResetFilter = useMemo(
    () => Boolean(rfq || supplier || status || dateFrom || dateTo || searchTextFromUrl),
    [rfq, supplier, status, dateFrom, dateTo, searchTextFromUrl]
  )

  // Fetch list on filter / pagination changes
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchQuotations(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchQuotations, initLoading])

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
      router.push(`/procurement-management/supplier-quotation/${row.id}?company_id=${company}`)
    },
    [router, company]
  )

  // Table Configuration Hook
  const { columns, actions } = useSupplierQuotationTableConfig({
    can,
    setSelectedRecord,
    recordHistory,
    onView: handleViewDetails,
  })

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Supplier Quotation"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Configuration...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="supplier-quotation" requiredAction="view">
      <>
        <PageTitle subName="Procurement" title="Supplier Quotation" />

        <Row>
          <Col xl={12}>
            <SupplierQuotationFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              rfqOptions={rfqOptions}
              supplierOptions={supplierOptions}
              statusOptions={statusOptions}
              filters={{
                rfq,
                supplier,
                status,
                date_from: dateFrom,
                date_to: dateTo,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              onClearFilters={handleResetFilter}
              canResetFilter={canResetFilter}
              canAuditViewModel={can.auditView}
              onOpenHistory={historyModal.show}
            />

            <SupplierQuotationTableSection
              data={quotations}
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
          fetchData={() => supplierQuotationApi.getModelHistory()}
          onHide={historyModal.hide}
          modelName="Supplier Quotation Model History"
        />

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => supplierQuotationApi.getHistory(selectedRecord?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelectedRecord(null)
          }}
          modelName="Supplier Quotation"
        />
      </>
    </PageAccessGuard>
  )
}

export default SupplierQuotationsPage
