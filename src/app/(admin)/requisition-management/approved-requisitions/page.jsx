'use client'

import PageTitle from '@/components/PageTitle'
import { Col, Row } from 'react-bootstrap'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useApprovedRequisitionsTableConfig } from './hooks/useApprovedRequisitionsTableConfig'

import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'

import ApprovedRequisitionFilters from './components/ApprovedRequisitionFilters'
import ApprovedRequisitionTableSection from './components/ApprovedRequisitionTableSection'
import ApprovedRequisitionStats from './components/ApprovedRequisitionStats'

import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { approvedRequisitionApi } from './utils/approvedRequisitionApi'
import { showToast } from '@/utils/toast'

// ─── Helpers ──────────────────────────────────────────────────────────────────
const SEARCH_KEYS = ['requisition_no', 'description']

const getTodayDateString = () => {
  const today = new Date()
  const yyyy = today.getFullYear()
  const mm = String(today.getMonth() + 1).padStart(2, '0')
  const dd = String(today.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

const ApprovedRequisitionsPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const initialPageRef = useRef(toPositiveInt(searchParams.get('page'), 1))
  const initialPageSizeRef = useRef(toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE))

  // ── Permissions ───────────────────────────────────────────────────────────
  const {
    loading: permissionsLoading,
    hasPermission,
  } = usePagePermissions('approved-requisitions', ['view', 'audit-view', 'audit-view-model'])

  const can = useMemo(
    () => ({
      view: hasPermission('view'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const patchUrl = useUrlFilter()

  // ── Search ────────────────────────────────────────────────────────────────
  const [searchText, setSearchText] = useState(searchParams.get('search') || '')
  const searchTimerRef = useRef(null)
  const activeBackendSearch = useRef('')
  const requisitionsRef = useRef([])

  // ── Pagination ────────────────────────────────────────────────────────────
  const [pageSize, setPageSize] = useState(initialPageSizeRef.current)
  const pageSizeRef = useRef(initialPageSizeRef.current)

  // ── Table ─────────────────────────────────────────────────────────────────
  const [requisitions, setRequisitions] = useState([])
  const [statistics, setStatistics] = useState(null)
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)

  useEffect(() => {
    requisitionsRef.current = requisitions
  }, [requisitions])

  const displayRequisitions = useMemo(() => {
    if (!searchText) return requisitions
    const q = searchText.toLowerCase()
    const filtered = requisitions.filter((row) =>
      SEARCH_KEYS.some((k) =>
        String(row[k] ?? '')
          .toLowerCase()
          .includes(q),
      ),
    )
    return filtered.length > 0 ? filtered : requisitions
  }, [requisitions, searchText])

  // ── Loading flags ─────────────────────────────────────────────────────────
  const [initLoading, setInitLoading] = useState(true)

  // ── Modals ────────────────────────────────────────────────────────────────
  const [selected, setSelected] = useState(null)
  const historyModal = useModal()
  const recordHistory = useModal()

  // ── Tab Title ─────────────────────────────────────────────────────────────
  useEffect(() => {
    document.title = 'Approved Requisitions - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [])

  // ── Active Filters from URL ───────────────────────────────────────────────
  const urlFilters = useMemo(
    () => ({
      approval_date_from: searchParams.get('approval_date_from') || '',
      approval_date_to: searchParams.get('approval_date_to') || getTodayDateString(),
    }),
    [searchParams],
  )

  // ── Fetch Requisitions ────────────────────────────────────────────────────
  const fetchApprovedRequisitions = useCallback(
    async (page, size, search, filters) => {
      setTableLoading(true)
      try {
        const data = await approvedRequisitionApi.get(size, page, search || undefined, filters)
        const resolvedPage = data.current_page ?? page ?? 1
        const pg = data.pagination || {}
        setRequisitions(data.results || [])
        setStatistics(data.statistics || null)
        setPagination({
          currentPage: resolvedPage,
          totalPage: pg.total_pages ?? 1,
          previousPage: pg.previous_page ?? null,
          nextPage: pg.next_page ?? null,
          totalRecords: pg.total_count ?? data.count ?? 0,
        })
        patchUrl({
          page: String(resolvedPage),
          page_size: String(size),
          search: search || undefined,
          ...filters,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch approved requisitions.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [patchUrl],
  )

  // ── Bootstrap Initial Load ────────────────────────────────────────────────
  useEffect(() => {
    ;(async () => {
      try {
        const initialSearch = searchParams.get('search') || ''
        const urlDateTo = searchParams.get('approval_date_to')
        const todayStr = getTodayDateString()

        let targetFilters = { ...urlFilters }
        if (!urlDateTo) {
          targetFilters.approval_date_to = todayStr

          // Sync URL single source of truth
          const params = new URLSearchParams(searchParams.toString())
          params.set('approval_date_to', todayStr)
          router.replace(`${pathname}?${params.toString()}`)
        }

        await fetchApprovedRequisitions(initialPageRef.current, initialPageSizeRef.current, initialSearch, targetFilters)
      } catch (err) {
        showToast(err.message || 'Failed to load approved requisitions.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Debounced backend search fallback ─────────────────────────────────────
  useEffect(() => {
    clearTimeout(searchTimerRef.current)

    if (!searchText) {
      if (activeBackendSearch.current !== '') {
        activeBackendSearch.current = ''
        fetchApprovedRequisitions(1, pageSizeRef.current, '', urlFilters)
      }
      return
    }

    const q = searchText.toLowerCase()
    const clientHasMatch = requisitionsRef.current.some((row) =>
      SEARCH_KEYS.some((k) =>
        String(row[k] ?? '')
          .toLowerCase()
          .includes(q),
      ),
    )

    if (clientHasMatch) return

    searchTimerRef.current = setTimeout(() => {
      activeBackendSearch.current = searchText
      fetchApprovedRequisitions(1, pageSizeRef.current, searchText, urlFilters)
    }, 500)

    return () => clearTimeout(searchTimerRef.current)
  }, [searchText, fetchApprovedRequisitions, urlFilters]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handlePageSizeChange = useCallback(
    (size) => {
      setPageSize(size)
      pageSizeRef.current = size
      activeBackendSearch.current = ''
      setSearchText('')
      fetchApprovedRequisitions(1, size, '', urlFilters)
    },
    [fetchApprovedRequisitions, urlFilters],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      const newFilters = { ...urlFilters, [key]: value }
      activeBackendSearch.current = ''
      setSearchText('')
      fetchApprovedRequisitions(1, pageSizeRef.current, '', newFilters)
    },
    [fetchApprovedRequisitions, urlFilters],
  )

  const handleClearFilters = useCallback(() => {
    setSearchText('')
    activeBackendSearch.current = ''
    const todayStr = getTodayDateString()
    const defaultFilters = {
      approval_date_from: '',
      approval_date_to: todayStr,
    }
    fetchApprovedRequisitions(1, pageSizeRef.current, '', defaultFilters)
  }, [fetchApprovedRequisitions])

  // ── Table Configuration Columns & Actions ──────────────────────────────────
  const { columns, actions } = useApprovedRequisitionsTableConfig({
    can,
    setSelected,
    recordHistory,
  })

  // ── Guard ─────────────────────────────────────────────────────────────────
  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Requisition Management"
        title="Approved Requisitions"
        message={permissionsLoading ? 'Checking Permissions…' : 'Loading…'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="approved-requisitions" requiredAction="view">
      <>
        <PageTitle subName="Requisition Management" title="Approved Requisitions" />

        <Row>
          <Col xl={12}>
            {/* ── Filters ─────────────────────────────────────── */}
            <ApprovedRequisitionFilters
              filters={urlFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={historyModal.show}
            />

            {/* ── Statistics Summary ──────────────────────────── */}
            <ApprovedRequisitionStats stats={statistics} />

            {/* ── Table Section ────────────────────────────────── */}
            <ApprovedRequisitionTableSection
              data={displayRequisitions}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(page) => fetchApprovedRequisitions(page, pageSizeRef.current, activeBackendSearch.current, urlFilters)}
              onRowClick={(row) => router.push(`/requisition-management/requisition-details/${row.id}`)}
            />
          </Col>
        </Row>

        {/* ── Modals ──────────────────────────────────────────── */}
        <HistoryViewModal
          show={historyModal.open}
          fetchData={approvedRequisitionApi.getHistory}
          onHide={historyModal.hide}
        />

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => approvedRequisitionApi.getHistory(selected?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelected(null)
          }}
          modelName="Requisition"
        />

        <style jsx global>{`
          .entity-list-row:hover .requisition-no-link {
            text-decoration: underline;
            text-decoration-thickness: 1px;
            text-underline-offset: 2px;
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default ApprovedRequisitionsPage
