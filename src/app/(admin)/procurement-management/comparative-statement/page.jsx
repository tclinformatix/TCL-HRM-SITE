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

import { comparativeStatementApi } from './utils/comparativeStatementApi'
import ComparativeStatementFilters from './components/ComparativeStatementFilters'
import ComparativeStatementTableSection from './components/ComparativeStatementTableSection'
import { useComparativeStatementTableConfig } from './hooks/useComparativeStatementTableConfig'
import CreateComparativeStatementModal from './components/CreateComparativeStatementModal'

const ComparativeStatementsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions(
    'comparative-statement',
    ['view', 'create', 'update', 'audit-view', 'audit-view-model', 'submit', 'resubmit']
  )

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission]
  )

  // Query Params
  const rfq = searchParams.get('rfq') || ''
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
  const [statusOptions, setStatusOptions] = useState([])

  // Records state
  const [statements, setStatements] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedRecord, setSelectedRecord] = useState(null)

  const recordHistory = useModal()
  const historyModal = useModal()
  const createModal = useModal()

  // Fetch Comparative Statements List
  const fetchStatements = useCallback(
    async (compId, pageNum, size, filters = {}) => {
      if (!compId) return
      setTableLoading(true)
      try {
        const data = await comparativeStatementApi.list(compId, size, pageNum, filters)
        setStatements(data.results || [])
        setPagination({
          currentPage: data.pagination?.current_page ?? 1,
          totalPage: data.pagination?.total_pages ?? 1,
          previousPage: data.pagination?.has_previous ? (data.pagination?.current_page - 1) : null,
          nextPage: data.pagination?.has_next ? (data.pagination?.current_page + 1) : null,
          totalRecords: data.pagination?.total_count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch Comparative Statements.', 'danger')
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
      return
    }

    try {
      const data = await comparativeStatementApi.getUtils({ company_id: compId })

      // Map rfqs
      const rawRfqs = data?.request_for_quotations || []
      setRfqOptions(
        rawRfqs.map((r) => ({
          value: String(r.id),
          label: r.rfq_no,
        }))
      )
    } catch (err) {
      setRfqOptions([])
      showToast(err.message || 'Failed to load options for company.', 'danger')
    }
  }, [])

  // Initial load
  useEffect(() => {
    ;(async () => {
      try {
        const data = await comparativeStatementApi.getUtils()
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
      setStatements([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadCompanyUtils(id)
      patchUrl({ company_id: id }, ['rfq', 'status', 'date_from', 'date_to', 'search', 'page'])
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
    patchUrl({}, ['rfq', 'status', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (rfq) filters.rfq = rfq
    if (status) filters.status = status
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [rfq, status, dateFrom, dateTo, searchTextFromUrl])

  const canResetFilter = useMemo(
    () => Boolean(rfq || status || dateFrom || dateTo || searchTextFromUrl),
    [rfq, status, dateFrom, dateTo, searchTextFromUrl]
  )

  // Fetch list on filter / pagination changes
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchStatements(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchStatements, initLoading])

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
      router.push(`/procurement-management/comparative-statement/${row.id}?company_id=${company}`)
    },
    [router, company]
  )

  // Table Configuration Hook
  const { columns, actions } = useComparativeStatementTableConfig({
    can,
    setSelectedRecord,
    recordHistory,
    onView: handleViewDetails,
  })

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Comparative Statement"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Configuration...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="comparative-statement" requiredAction="view">
      <>
        <PageTitle subName="Procurement" title="Comparative Statement" />

        <Row>
          <Col xl={12}>
            <ComparativeStatementFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              rfqOptions={rfqOptions}
              statusOptions={statusOptions}
              filters={{
                rfq,
                status,
                date_from: dateFrom,
                date_to: dateTo,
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

            <ComparativeStatementTableSection
              data={statements}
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
          fetchData={() =>
            comparativeStatementApi.getModelHistory
              ? comparativeStatementApi.getModelHistory()
              : Promise.resolve([])
          }
          onHide={historyModal.hide}
          modelName="Comparative Statement Model History"
        />

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() =>
            comparativeStatementApi.getHistory
              ? comparativeStatementApi.getHistory(selectedRecord?.id)
              : Promise.resolve([])
          }
          onHide={() => {
            recordHistory.hide()
            setSelectedRecord(null)
          }}
          modelName="Comparative Statement"
        />

        <CreateComparativeStatementModal
          show={createModal.open}
          onHide={createModal.hide}
          companyId={company}
          onSuccess={(newCS) => {
            if (newCS?.id) {
              router.push(`/procurement-management/comparative-statement/${newCS.id}?company_id=${company}`)
            } else {
              fetchStatements(company, page, pageSize, activeFilters)
            }
          }}
        />
      </>
    </PageAccessGuard>
  )
}

export default ComparativeStatementsPage
