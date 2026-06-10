'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Button, Form, InputGroup } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'

import { voucherApi, voucherUtilsApi } from './utils/voucherApi'
import JournalEntryModal from './modals/JournalEntryModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import { useModal } from '@/hooks/useModalView'
import { useVoucherTableConfig } from './hooks/useVoucherTableConfig'
import VoucherFilters from './components/VoucherFilters'

import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import { toPositiveInt } from '@/utils/query'

const DEFAULT_FILTERS = { status: '', journal_id: '', start_date: '', end_date: '', search: '' }

// ─── Custom Hooks ─────────────────────────────────────────────────────────────

/** Debounces a value by `delay` ms. */
const useDebounce = (value, delay = 500) => {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

// ─── Main Page Component ──────────────────────────────────────────────────────

const JournalManagementPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
    'voucher-management',
    ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'override', 'export', 'submit', 'resubmit']
  )

  const uiPermissions = useMemo(() => ({
    canView:           hasPermission('view'),
    canCreate:         hasPermission('create'),
    canUpdate:         hasPermission('update'),
    canDelete:         hasPermission('delete'),
    canAuditView:      hasPermission('audit-view'),
    canAuditViewModel: hasPermission('audit-view-model'),
    canApprove:        hasPermission('approve'),
    canReject:         hasPermission('reject'),
    canOverride:       hasPermission('override'),
    canExport:         hasPermission('export'),
    canSubmit:         hasPermission('submit'),
    canResubmit:       hasPermission('resubmit'),
    isSuperUser,
  }), [hasPermission, isSuperUser])

  // ── State ─────────────────────────────────────────────────────────────────
  const [entries, setEntries] = useState([])
  const [companies, setCompanies] = useState([])
  const [statuses, setStatuses] = useState([])
  const [journals, setJournals] = useState([])
  const [company, setCompany] = useState(() => searchParams.get('company') || searchParams.get('company_id') || '')
  const [filters, setFilters] = useState(() => ({
    status: searchParams.get('status') || '',
    journal_id: searchParams.get('journal_id') || '',
    start_date: searchParams.get('start_date') || '',
    end_date: searchParams.get('end_date') || '',
    search: searchParams.get('search') || '',
  }))

  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [pageSize, setPageSize] = useState(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE))
  const [entry, setEntry] = useState(null) // currently selected row
  const [modalMode, setModalMode] = useState('create')
  const [loading, setLoading] = useState(false)
  const [utilsLoading, setUtilsLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [exportingId, setExportingId] = useState(null)
  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '') // raw; debounced → filters.search

  // Modal visibility
  const entryModal = useModal()
  const deleteModal = useModal()
  const historyModal = useModal()
  const recordHistory = useModal()
  const submitModal = useModal()
  const resubmitModal = useModal()

  const debouncedSearch = useDebounce(searchInput)

  // ── Sync debounced search → filters ──────────────────────────────────────
  useEffect(() => {
    setFilters((f) => ({ ...f, search: debouncedSearch }))
  }, [debouncedSearch])

  // ── Sync searchParams to company and filters state on mount / load ────────
  useEffect(() => {
    const status = searchParams.get('status') || ''
    const journal_id = searchParams.get('journal_id') || ''
    const start_date = searchParams.get('start_date') || ''
    const end_date = searchParams.get('end_date') || ''
    const search = searchParams.get('search') || ''
    const urlCompanyId = searchParams.get('company') || searchParams.get('company_id') || ''

    if (urlCompanyId) {
      setCompany((prev) => (urlCompanyId !== prev ? urlCompanyId : prev))
    }

    setFilters((f) => {
      if (
        f.status !== status ||
        f.journal_id !== journal_id ||
        f.start_date !== start_date ||
        f.end_date !== end_date ||
        f.search !== search
      ) {
        return { status, journal_id, start_date, end_date, search }
      }
      return f
    })
    setSearchInput((prev) => (search !== prev ? search : prev))
  }, [searchParams])

  // ── Fetch entries on company or filter change ─────────────────────────────
  useEffect(() => {
    if (company) {
      fetchEntries(company, 1, pageSize, filters)
    }
  }, [company, filters]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load journals whenever company changes ───────────────────────────────
  useEffect(() => {
    if (company) {
      loadJournals(company)
    }
  }, [company])

  // ── Sync filters to URL query parameters ───────────────────────────────────
  useEffect(() => {
    const params = new URLSearchParams()
    if (company) params.set('company', company)
    if (filters.status) params.set('status', filters.status)
    if (filters.journal_id) params.set('journal_id', filters.journal_id)
    if (filters.start_date) params.set('start_date', filters.start_date)
    if (filters.end_date) params.set('end_date', filters.end_date)
    if (filters.search) params.set('search', filters.search)
    if (pagination.currentPage > 1) params.set('page', String(pagination.currentPage))
    if (pageSize !== DEFAULT_PAGE_SIZE) params.set('page_size', String(pageSize))

    const currentParams = new URLSearchParams(window.location.search)
    if (params.toString() !== currentParams.toString()) {
      router.replace(`${pathname}?${params.toString()}`)
    }
  }, [company, filters, pagination.currentPage, pageSize, pathname, router])

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    loadUtils()
  }, [])

  const showModalError = (errorMessage) => {
    showToast(errorMessage, 'danger')
  }

  // ─── API ──────────────────────────────────────────────────────────────────

  const loadUtils = async () => {
    setUtilsLoading(true)
    try {
      const data = await voucherUtilsApi.getJournalUtils()
      setStatuses(data.journal_entry_statuses || [])
      const list = data.companies || []
      setCompanies(list)
      
      // URL as source of truth
      const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
      let targetCompanyId = urlCompanyId

      if (!targetCompanyId || !list.some(c => String(c.id) === String(targetCompanyId))) {
        if (list.length > 0) {
          targetCompanyId = list[0].id.toString()
        }
      }

      if (targetCompanyId) {
        setCompany(targetCompanyId)
      }
    } catch (error) {
      console.error(error)
      showToast(error?.message || 'Failed to load filter options', 'danger')
    } finally {
      setUtilsLoading(false)
    }
  }

  const loadJournals = async (companyId) => {
    try {
      const data = await voucherUtilsApi.getCompanyCurrencies(companyId)
      setJournals(Array.isArray(data.company_journals) ? data.company_journals : [])
    } catch {
      showToast('Failed to load journals', 'danger')
    }
  }

  const loadEntryDeatils = useCallback(
    async (entryId) => {
      setLoading(true)
      try {
        setEntry(await voucherApi.get(entryId))
      } catch (err) {
        showToast(err.message || 'Failed to load entry', 'danger')
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  const fetchEntries = async (companyId, pageNo = 1, size = pageSize, activeFilters = filters) => {
    if (!companyId) return
    setLoading(true)
    try {
      const data = await voucherApi.getAll(companyId, { ...activeFilters, pageNo, pageSize: size })

      setEntries(data.results || [])
      setPagination({
        currentPage: data.current_page || 1,
        totalPage: data.total_pages || 1,
        previousPage: data.previous,
        nextPage: data.next,
        totalRecords: data.count || 0,
      })
    } catch (err) {
      showToast(err.message || 'Failed to fetch voucher entries', 'danger')
    } finally {
      setLoading(false)
    }
  }

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const handleCompanyChange = (id) => {
    setCompany(id)
    setFilters(DEFAULT_FILTERS)
    setSearchInput('')
    setJournals([])
    if (!id) {
      setEntries([])
    }
  }

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }))

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS)
    setSearchInput('')
  }

  // Open modals helpers
  const openModal = useCallback(
    (mode, row = null) => {
      setEntry(row)
      if (row) loadEntryDeatils(row.id)
      setModalMode(mode)
      entryModal.show()
    },
    [entryModal, loadEntryDeatils],
  )

  const handleSave = async (data) => {
    setSubmitting(true)
    try {
      if (modalMode === 'create') {
        const newVoucher = await voucherApi.create(data)
        if (newVoucher.id) router.replace(`/accounting/voucher-details/${newVoucher.id}/?comp=${company}`)
        showToast('Voucher entry created successfully')
      } else {
        await voucherApi.update(entry.id, data)
        showToast('Voucher entry updated successfully')
      }
      entryModal.hide()
      fetchEntries(company, pagination.currentPage, pageSize)
    } catch (err) {
      showModalError(err.message || 'Failed to save voucher entry')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAction = useCallback(
    async (action) => {
      if (!entry) return

      const apiCall = { submit: () => voucherApi.submitJournal(entry.id), resubmit: () => voucherApi.resubmit(entry.id) }[action] //object lookup pattern
      const label = { submit: 'posted', resubmit: 'resubmitted' }[action]

      setSubmitting(true)
      try {
        await apiCall()
        showToast(`Voucher entry ${label} successfully`)
        fetchEntries(company, pagination.currentPage, pageSize)
        submitModal.hide()
        resubmitModal.hide()
        setEntry(null)
      } catch (err) {
        showToast(err.message || `Failed to ${action} voucher entry`, 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [company, pagination.currentPage, pageSize, entry, submitModal, resubmitModal],
  )

  const handleDeleteConfirm = async () => {
    if (!entry) return
    setSubmitting(true)
    try {
      const msg = await voucherApi.archive(entry.id)
      showToast(msg?.message || 'Voucher entry archived successfully', 'success')
      deleteModal.hide()
      setEntry(null)
      fetchEntries(company, pagination.currentPage, pageSize)
    } catch (err) {
      showToast(err?.message || 'Failed to archive voucher entry', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleExport = async (vou) => {
    if (!vou) return
    setExportingId(vou.id)
    try {
      const blob = await voucherApi.getExport(vou.id)
      const url = window.URL.createObjectURL(blob)

      window.open(url, '_blank')

      showToast(`Voucher report opened in a new tab`, 'success')
    } catch (error) {
      showToast(error?.message || 'Failed to export voucher', 'danger')
    } finally {
      setExportingId(null)
    }
  }

  // ── On row click: navigate to lines page with IDs in URL ────────────────
  const handleRecordClick = useCallback((entryId, companyId) => {
    window.open(`/accounting/voucher-details/${entryId}/?comp=${companyId}`, '_blank')
  }, [])

  // ─── Options (using useOpt Hook) ──────────────────────────────────────────

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses, (s) => s.toUpperCase(), (s) => s)
  const journalOptions = useOpt(journals, 'id', (j) => `${j.name} (${j.code})`)

  // ─── Derived ──────────────────────────────────────────────────────────────

  const canResetFilter = useMemo(() => {
    return Boolean(filters.journal_id || filters.start_date || filters.end_date || filters.status || searchInput)
  }, [filters.journal_id, filters.start_date, filters.end_date, filters.status, searchInput])

  const { columns, actions } = useVoucherTableConfig({
    uiPermissions,
    exportingId,
    setEntry,
    submitModal,
    deleteModal,
    recordHistory,
    handleExport,
  })

  if (permissionsLoading) {
    return <LoadingComponent pageTitle="Voucher Management" pageSubName="Accounting" message="Checking permissions..." />
  }

  if (utilsLoading) {
    return <LoadingComponent pageTitle="Voucher Management" pageSubName="Accounting" message="Loading filters…" />
  }

  return (
    <PageAccessGuard featureName="voucher-management" requiredAction="view">
      <>
        <PageTitle subName="Accounting" title="Voucher Management" />

        <Row>
          <Col xl={12}>
            <VoucherFilters
              company={company}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              filters={filters}
              onFilterChange={setFilter}
              journalOptions={journalOptions}
              statusOptions={statusOptions}
              onResetFilter={clearFilters}
              canResetFilter={canResetFilter}
              canCreate={uiPermissions.canCreate}
              onCreateClick={() => openModal('create')}
              canAuditViewModel={uiPermissions.canAuditViewModel}
              onOpenHistory={historyModal.show}
            />

            {/* ── Info Banner ─────────────────────────────────────── */}
            <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
              <span>
                Click on a voucher entry to view its lines & details. Use the filters to narrow down entries by company, voucher, date, or status. You can
                also search by document number or voucher name.
              </span>
            </div>

            {/* ── Table & Pagination Card ──────────────────────── */}
            <Card className="border">
              <CardHeader className="py-2 border-bottom bg-transparent">
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                  <small className="text-muted">
                    {company && !loading && (
                      <>
                        Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                        <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                        <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                        {pagination.totalRecords !== 1 ? 's' : ''}
                      </>
                    )}
                  </small>
                  <div style={{ maxWidth: 320, width: '100%' }}>
                    <InputGroup>
                      <InputGroup.Text className="bg-light border-end-0">
                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                      </InputGroup.Text>
                      <Form.Control
                        className="border-start-0 bg-light"
                        placeholder="Search voucher no, voucher type…"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        disabled={!company}
                      />
                      {searchInput && (
                        <Button variant="outline-secondary" onClick={() => setSearchInput('')}>
                          <IconifyIcon icon="solar:close-circle-broken" />
                        </Button>
                      )}
                    </InputGroup>
                  </div>
                </div>
              </CardHeader>

              <CardBody className="p-0 voucher-management-table">
                <TableView
                  data={entries}
                  columns={columns}
                  actions={actions}
                  loading={loading}
                  bordered
                  emptyText={
                    !company
                      ? 'Select a company to load entries.'
                      : filters.search
                        ? `No entries match "${filters.search}".`
                        : 'No entries found for the selected filters.'
                  }
                  srStartsFrom={Number((pagination.currentPage - 1) * pageSize)}
                  onRowClick={(r) => handleRecordClick(r.id, company)}
                />

                {company && !loading && (
                  <div className="p-3 border-top">
                    <PaginationBar
                      info={pagination}
                      onPage={(p) => fetchEntries(company, p, pageSize)}
                      pageSize={pageSize}
                      onPageSizeChange={(size) => {
                        setPageSize(size)
                        fetchEntries(company, 1, size)
                      }}
                    />
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>

        {/* ── Modals ────────────────────────────────────────────── */}
        <JournalEntryModal
          show={entryModal.open}
          mode={modalMode}
          entry={entry}
          companies={companies}
          companiesLoading={utilsLoading}
          onHide={() => {
            entryModal.hide()
            setEntry(null)
          }}
          selectedComp={company}
          onSave={handleSave}
          submitting={submitting}
        />
        <DeleteConfirmModal
          show={deleteModal.open}
          title="Delete Voucher Management"
          submitting={submitting}
          message="Are you sure you want to delete this voucher entry?"
          itemName={entry?.doc_no || '--'}
          onHide={() => {
            deleteModal.hide()
            setEntry(null)
          }}
          onConfirm={handleDeleteConfirm}
        />
        <HistoryViewModal
          show={historyModal.open}
          modelName="Voucher Management History"
          fetchData={() => voucherApi.getHistory()}
          onHide={historyModal.hide}
        />
        <RecordHistoryModal
          show={recordHistory.open}
          modelName="Voucher Management"
          fetchData={() => voucherApi.getHistory(entry?.id)}
          onHide={() => {
            recordHistory.hide()
            setEntry(null)
          }}
        />
        {(submitModal.open || resubmitModal.open) && (
          <ActionConfirmModal
            show={submitModal.open || resubmitModal.open}
            onHide={() => {
              submitModal.hide()
              resubmitModal.hide()
            }}
            onConfirm={() => handleAction(submitModal.open ? 'submit' : 'resubmit')}
            itemName={entry?.doc_no || 'DRAFT'}
            message={submitModal.open ? `Post voucher "${entry?.doc_no || 'DRAFT'}"?` : `Resubmit voucher "${entry?.doc_no || 'DRAFT'}"?`}
          />
        )}
      </>
    </PageAccessGuard>
  )
}

export default JournalManagementPage
