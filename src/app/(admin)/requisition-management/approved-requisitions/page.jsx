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
import RequisitionTableSection from '../components/RequisitionTableSection'
import ApprovedRequisitionStats from './components/ApprovedRequisitionStats'

import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { approvedRequisitionApi } from './utils/approvedRequisitionApi'
import { showToast } from '@/utils/toast'
import { raisedRequisitionApi } from '../../procurement-management/raised-requisitions-for-purchase/utils/raisedRequisitionApi'
import RaiseForPoModal from './modals/RaiseForPoModal'

// ─── Helpers ──────────────────────────────────────────────────────────────────
const SEARCH_KEYS = ['requisition_no', 'description']

const getTodayDateString = () => {
  const today = new Date()
  const yyyy = today.getFullYear()
  const mm = String(today.getMonth() + 1).padStart(2, '0')
  const dd = String(today.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} 23:59:59`
}

const ApprovedRequisitionsPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const initialPageRef = useRef(toPositiveInt(searchParams.get('page'), 1))
  const initialPageSizeRef = useRef(toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE))

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, hasPermission } = usePagePermissions('approved-requisitions', ['view', 'audit-view', 'audit-view-model'])
  const { loading: raisedPermissionsLoading, hasPermission: hasRaisedPermission } = usePagePermissions('raised-requisitions-for-purchase', ['create'])

  const can = useMemo(
    () => ({
      view: hasPermission('view'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
      raiseForPo: hasRaisedPermission('create'),
    }),
    [hasPermission, hasRaisedPermission],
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
  const [managementUtils, setManagementUtils] = useState(null)
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [requisitions, setRequisitions] = useState([])
  const [statistics, setStatistics] = useState(null)
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)

  useEffect(() => {
    requisitionsRef.current = requisitions
  }, [requisitions])

  const [projectOptions, setProjectOptions] = useState([])
  const [priorityOptions, setPriorityOptions] = useState([])

  const companyName = useMemo(() => {
    return companies.find((c) => String(c.id) === String(company))?.company_name || ''
  }, [companies, company])

  const loadFilterOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const data = await approvedRequisitionApi.getManagementUtils(companyId)
      const projects = data.projects || []
      setProjectOptions(
        projects.map((p) => ({
          value: p.project_code,
          label: p.project_name || p.project_code,
        })),
      )
    } catch {
      // silent
    }
  }, [])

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
  const raiseForPoModal = useModal()
  const [raisingForPo, setRaisingForPo] = useState(false)
  const [raiseForPoError, setRaiseForPoError] = useState('')

  // ── Tab Title ─────────────────────────────────────────────────────────────
  useEffect(() => {
    document.title = companyName ? `Approved Requisitions - ${companyName} - NEXORA` : 'Approved Requisitions - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  // ── Active Filters from URL ───────────────────────────────────────────────
  const urlFilters = useMemo(
    () => ({
      approval_date_from: searchParams.get('approval_date_from') || '',
      approval_date_to: searchParams.get('approval_date_to') || getTodayDateString(),
      company: searchParams.get('company') || '',
      project: searchParams.get('project') || '',
      priority: searchParams.get('priority') || '',
      raised_for_po: searchParams.get('raised_for_po') || '',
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
        const utilsData = await approvedRequisitionApi.getManagementUtils()
        setManagementUtils(utilsData)

        const companyList = utilsData.companies || []
        setCompanies(companyList)

        const priorityOpts = Object.entries(utilsData.requisition_priority || {}).map(([value, label]) => ({ value, label }))
        setPriorityOptions(priorityOpts)

        let targetCompanyId = searchParams.get('company') || searchParams.get('company_id')
        if (companyList.length > 0) {
          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = String(companyList[0].id)
          }
          setCompany(targetCompanyId)
        }

        const initialSearch = searchParams.get('search') || ''
        const urlDateTo = searchParams.get('approval_date_to')
        const todayStr = getTodayDateString()

        let targetFilters = {
          approval_date_from: searchParams.get('approval_date_from') || '',
          approval_date_to: urlDateTo || todayStr,
          company: targetCompanyId || undefined,
          project: searchParams.get('project') || undefined,
          priority: searchParams.get('priority') || undefined,
          raised_for_po: searchParams.get('raised_for_po') || undefined,
        }

        // Sync URL parameters
        const params = new URLSearchParams(searchParams.toString())
        if (!urlDateTo) {
          params.set('approval_date_to', todayStr)
        }
        if (targetCompanyId && !searchParams.get('company')) {
          params.set('company', targetCompanyId)
        }
        router.replace(`${pathname}?${params.toString()}`)

        await fetchApprovedRequisitions(initialPageRef.current, initialPageSizeRef.current, initialSearch, targetFilters)
        await loadFilterOptions(targetCompanyId)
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

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setRequisitions([])
      setStatistics(null)
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      activeBackendSearch.current = ''

      const newFilters = {
        company: id,
        approval_date_from: '',
        approval_date_to: getTodayDateString(),
        project: '',
        priority: '',
      }

      await loadFilterOptions(id)
      fetchApprovedRequisitions(1, pageSizeRef.current, '', newFilters)
      patchUrl({ company: id, page: '1' }, ['approval_date_from', 'approval_date_to', 'project', 'priority', 'search'])
    },
    [fetchApprovedRequisitions, patchUrl, loadFilterOptions],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      if (key === 'approval_date_from' || key === 'approval_date_to') {
        const now = new Date()

        // 1. Can't be in the future
        if (value) {
          const selectedDate = new Date(value.replace(' ', 'T'))
          if (selectedDate > now) {
            showToast('Approval date cannot be in the future.', 'danger')
            return
          }
        }

        // 2. From date can't exceed To date
        if (key === 'approval_date_from' && value && urlFilters.approval_date_to) {
          const fromDate = new Date(value.replace(' ', 'T'))
          const toDate = new Date(urlFilters.approval_date_to.replace(' ', 'T'))
          if (fromDate > toDate) {
            showToast('From date cannot exceed To date.', 'danger')
            return
          }
        }
        if (key === 'approval_date_to' && value && urlFilters.approval_date_from) {
          const fromDate = new Date(urlFilters.approval_date_from.replace(' ', 'T'))
          const toDate = new Date(value.replace(' ', 'T'))
          if (fromDate > toDate) {
            showToast('From date cannot exceed To date.', 'danger')
            return
          }
        }
      }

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
      company,
      project: '',
      priority: '',
      raised_for_po: '',
    }
    fetchApprovedRequisitions(1, pageSizeRef.current, '', defaultFilters)
  }, [fetchApprovedRequisitions, company])

  const handleRaiseForPo = useCallback(
    async (payload) => {
      setRaisingForPo(true)
      setRaiseForPoError('')
      try {
        const result = await raisedRequisitionApi.create(payload)
        raiseForPoModal.hide()
        setSelected(null)
        showToast('Successfully raised requisition for Purchase Order.', 'success')
        if (result?.id) {
          router.push(`/procurement-management/raised-requisitions-for-purchase/${result.id}?company_id=${company}&from=approved-requisitions`)
        } else {
          fetchApprovedRequisitions(pagination.currentPage, pageSizeRef.current, activeBackendSearch.current, urlFilters)
        }
      } catch (err) {
        setRaiseForPoError(err.message || 'Failed to raise requisition for Purchase Order.')
      } finally {
        setRaisingForPo(false)
      }
    },
    [pagination.currentPage, urlFilters, fetchApprovedRequisitions, raiseForPoModal, router, company],
  )

  // ── Table Configuration Columns & Actions ──────────────────────────────────
  const { columns, actions } = useApprovedRequisitionsTableConfig({
    can,
    setSelected,
    recordHistory,
    raiseForPoModal,
  })

  const combinedPermissionsLoading = permissionsLoading || raisedPermissionsLoading

  // ── Guard ─────────────────────────────────────────────────────────────────
  if (combinedPermissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Requisition Management"
        title="Approved Requisitions"
        message={combinedPermissionsLoading ? 'Checking Permissions…' : 'Loading…'}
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
              companyOptions={companies.map((c) => ({ value: String(c.id), label: c.company_name }))}
              company={company}
              onCompanyChange={handleCompanyChange}
              projectOptions={projectOptions}
              priorityOptions={priorityOptions}
            />

            {/* ── Statistics Summary ──────────────────────────── */}
            <ApprovedRequisitionStats
              stats={statistics}
              isApprovedOnly={true}
              onProjectClick={(projectCode) => handleFilterChange('project', projectCode)}
              onPriorityClick={(priorityCode) => handleFilterChange('priority', priorityCode)}
              onRaisedForPOClick={(val) => handleFilterChange('raised_for_po', val)}
            />

            {/* ── Table Section ────────────────────────────────── */}
            <RequisitionTableSection
              title="Approved Requisitions"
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
              onRowClick={(row) => router.push(`/requisition-management/requisition-details/${row.id}?from=approved`)}
              emptyText={searchText ? `No approved requisitions match "${searchText}".` : 'No approved requisitions found for the selected filters.'}
            />
          </Col>
        </Row>

        {/* ── Modals ──────────────────────────────────────────── */}
        <RaiseForPoModal
          show={raiseForPoModal.open}
          onHide={() => {
            raiseForPoModal.hide()
            setSelected(null)
            setRaiseForPoError('')
          }}
          onSave={handleRaiseForPo}
          requisition={selected}
          submitting={raisingForPo}
          error={raiseForPoError}
        />

        <HistoryViewModal show={historyModal.open} fetchData={approvedRequisitionApi.getHistory} onHide={historyModal.hide} />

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
