import { useState, useEffect, useMemo, useCallback } from 'react'
import { Button, Alert, Form, Row, Col, InputGroup, Card, CardBody, CardHeader, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { journalEntryApi, utilsApi } from '../utils/journalApi'
import JournalEntryModal from '../modals/JournalEntryModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import TableView from '@/components/TableView'
import { STATUS_COLORS } from '../utils/helper'
import LoadingComponent from '@/components/LoadingComponent'
import PaginationBar from '@/components/PaginationBar'
import { fmt, toOpt } from '../utils/helper'
import { useModal } from '@/hooks/useModalView'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'

// ─── Constants ────────────────────────────────────────────────────────────────

const COLUMNS = [
  {
    key: 'doc_no',
    label: 'Voucher No',
    render: (v) => <span className="fw-semibold voucher-no-link d-inline-block w-100">{v || '--'}</span>,
  },
  { key: 'date', label: 'Date', render: (v) => (v ? new Date(v).toLocaleDateString() : '—') },
  { key: 'journal_name', label: 'Voucher Type', render: (v, r) => <small className="text-muted">{v || r.journal_code || '—'}</small> },
  { key: 'period_name', label: 'Period', render: (v) => <small className="text-muted">{v || '—'}</small> },
  { key: 'status', label: 'Status', render: (v) => <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>{v}</Badge> },
  { key: 'total_debit', label: 'Debit', align: 'end', render: (v) => fmt(v) },
  { key: 'total_credit', label: 'Credit', align: 'end', render: (v) => fmt(v) },
]

const DEFAULT_FILTERS = { status: '', journal_id: '', start_date: '', end_date: '', search: '' }
const DEFAULT_PAGE = { totalData: 0, totalPage: 1, currentPage: 1, nextPage: null, previousPage: null }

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

// ─── Main Component ───────────────────────────────────────────────────────────

const JournalEntryTab = ({ uiPermissions, showAlert, onRecordClick }) => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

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
  const [page, setPage] = useState(DEFAULT_PAGE)
  const [entry, setEntry] = useState(null) // currently selected row
  const [modalMode, setModalMode] = useState('create')
  const [modalError, setModalError] = useState('')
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
      fetchEntries(company, 1, filters)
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

    const currentParams = new URLSearchParams(window.location.search)
    if (params.toString() !== currentParams.toString()) {
      router.replace(`${pathname}?${params.toString()}`)
    }
  }, [company, filters, pathname, router])

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    loadUtils()
  }, [])

  const showModalError = (errorMessage) => {
    setModalError(errorMessage)
    setTimeout(() => setModalError(''), 5000)
  }

  // ─── API ──────────────────────────────────────────────────────────────────

  const loadUtils = async () => {
    setUtilsLoading(true)
    try {
      const data = await utilsApi.getJournalUtils()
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
      showAlert(error?.message || 'Failed to load filter options', 'danger')
    } finally {
      setUtilsLoading(false)
    }
  }

  const loadJournals = async (companyId) => {
    try {
      const data = await utilsApi.getCompanyCurrencies(companyId)
      setJournals(Array.isArray(data.company_journals) ? data.company_journals : [])
    } catch {
      showAlert('Failed to load journals', 'danger')
    }
  }

  const loadEntryDeatils = useCallback(
    async (entryId) => {
      setLoading(true)
      try {
        setEntry(await journalEntryApi.get(entryId))
      } catch (err) {
        showAlert(err.message || 'Failed to load entry', 'danger')
      } finally {
        setLoading(false)
      }
    },
    [showAlert],
  )

  const fetchEntries = async (companyId, pageNo = 1, activeFilters = filters) => {
    if (!companyId) return
    setLoading(true)
    try {
      const data = await journalEntryApi.getAll(companyId, { ...activeFilters, pageNo })

      setEntries(data.results || [])
      setPage({
        totalData: data.count,
        totalPage: data.total_pages,
        currentPage: data.current_page,
        nextPage: data.next,
        previousPage: data.previous,
      })
    } catch (err) {
      showAlert(err.message || 'Failed to fetch voucher entries', 'danger')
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
      setModalError('')
      entryModal.show()
    },
    [entryModal],
  )

  const handleSave = async (data) => {
    setSubmitting(true)
    setModalError('')
    try {
      if (modalMode === 'create') {
        const newVoucher = await journalEntryApi.create(data)
        if (newVoucher.id) router.replace(`/accounting/voucher-details/${newVoucher.id}/?comp=${company}`)
        showAlert('Voucher entry created successfully')
      } else {
        await journalEntryApi.update(entry.id, data)
        showAlert('Voucher entry updated successfully')
      }
      entryModal.hide()
      fetchEntries(company, page.currentPage)
    } catch (err) {
      showModalError(err.message || 'Failed to save voucher entry')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAction = useCallback(
    async (action) => {
      if (!entry) return

      const apiCall = { submit: () => journalEntryApi.submitJournal(entry.id), resubmit: () => journalEntryApi.resubmit(entry.id) }[action] //object lookup pattern
      const label = { submit: 'posted', resubmit: 'resubmitted' }[action]

      setSubmitting(true)
      try {
        await apiCall()
        showAlert(`Voucher entry ${label} successfully`)
        fetchEntries(company, page.currentPage)
        submitModal.hide()
        resubmitModal.hide()
        setEntry(null)
      } catch (err) {
        setModalError(err.message || `Failed to ${action} voucher entry`, 'danger')
        setTimeout(() => setModalError(''), 5000)
      } finally {
        setSubmitting(false)
      }
    },
    [company, page.currentPage, entry],
  )

  const handleDeleteConfirm = async () => {
    if (!entry) return
    setSubmitting(true)
    try {
      const msg = await journalEntryApi.archive(entry.id)
      showAlert(msg?.message || 'Voucher entry archived successfully', 'success')
      deleteModal.hide()
      setEntry(null)
      fetchEntries(company, page.currentPage)
    } catch (err) {
      showAlert(err?.message || 'Failed to archive voucher entry', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleExport = async (vou) => {
    if (!vou) return
    setExportingId(vou.id)
    try {
      const blob = await journalEntryApi.getExport(vou.id)
      const url = window.URL.createObjectURL(blob)

      window.open(url, '_blank')

      showAlert(`Voucher report opened in a new tab`, 'success')
    } catch (error) {
      showAlert(error?.message || 'Failed to export voucher', 'danger')
    } finally {
      setExportingId(null)
    }
  }

  // ─── Derived ──────────────────────────────────────────────────────────────

  const activeFilterCount = useMemo(() => Object.entries(filters).filter(([k, v]) => k !== 'search' && v).length, [filters])

  const companyOptions = useMemo(
    () =>
      toOpt(
        companies,
        (c) => c.id,
        (c) => c.company_name,
      ),
    [companies],
  )
  const statusOptions = useMemo(
    () =>
      toOpt(
        statuses,
        (s) => s.toUpperCase(),
        (s) => s,
      ),
    [statuses],
  )
  const journalOptions = useMemo(
    () =>
      toOpt(
        journals,
        (j) => j.id,
        (j) => `${j.name} (${j.code})`,
      ),
    [journals],
  )

  // ─── Table action definitions ─────────────────────────────────────────────

  const tableActions = useMemo(
    () =>
      [
        // {
        //   key: 'edit',
        //   label: 'Edit Entry',
        //   icon: 'solar:pen-2-broken',
        //   variant: 'soft-warning',
        //   visible: uiPermissions.canUpdate,
        //   visibleWhen: (r) => r.status === 'DRAFT',
        //   onClick: (r) => openModal('edit', r),
        // },
        {
          key: 'submit',
          label: 'Submit Entry',
          icon: 'solar:check-circle-broken',
          variant: 'soft-success',
          visible: uiPermissions.canSubmit,
          visibleWhen: (r) => r.status === 'DRAFT' && r.can_be_resubmitted === false,
          onClick: (r) => {
            setEntry(r)
            submitModal.show()
          },
        },
        // {
        //     key: 'resubmit',
        //     label: 'Resubmit Entry',
        //     icon: 'solar:restart-broken',
        //     variant: 'soft-teal',
        //     visible: uiPermissions.canUpdate,
        //     visibleWhen: r => r.status === 'DRAFT' && r.can_be_resubmitted,
        //     onClick: r => {setEntry(r); resubmitModal.show();},
        // },
        {
          key: 'delete',
          label: 'Delete Entry',
          icon: 'solar:trash-bin-minimalistic-broken',
          variant: 'soft-danger',
          visible: uiPermissions.canDelete,
          visibleWhen: (r) => r.status === 'DRAFT' || r.status === 'SUBMITTED' || r.status === 'RESUBMITTED',
          onClick: (r) => {
            setEntry(r)
            deleteModal.show()
          },
        },
        {
          key: 'export',
          label: 'Export Voucher',
          icon: 'solar:download-broken',
          variant: 'soft-success',
          visible: uiPermissions.canExport,
          loading: (r) => exportingId === r.id,
          //visibleWhen: r => r.status !== 'ARCHIVED',
          onClick: (r) => {
            handleExport(r)
          },
        },
        {
          key: 'history',
          label: 'Audit History',
          icon: 'solar:history-broken',
          variant: 'soft-secondary',
          visible: uiPermissions.canAuditView,
          onClick: (r) => {
            setEntry(r)
            recordHistory.show()
          },
        },
      ].filter((a) => a.visible !== false),
    [uiPermissions, openModal, handleAction, exportingId],
  ) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Early returns ────────────────────────────────────────────────────────

  if (utilsLoading) return <LoadingComponent pageTitle="Voucher Management" pageSubName="Accounting" message="Loading filters…" />

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      <div className="p-3">
        {/* ── Filters ───────────────────────────────────────── */}
        <Card className="mb-3 border">
          <CardHeader className="py-2 border-bottom">
            <div className="d-flex justify-content-between align-items-center">
              <span className="fw-medium d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:filter-broken" className="fs-16" /> Filters
                {activeFilterCount > 0 && (
                  <Badge bg="primary" pill>
                    {activeFilterCount}
                  </Badge>
                )}
              </span>
              <div className="d-flex gap-2">
                {(activeFilterCount > 0 || searchInput) && (
                  <Button variant="outline-secondary" size="sm" onClick={clearFilters}>
                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" /> Clear
                  </Button>
                )}
                {uiPermissions.canAuditViewModel && (
                  <Button variant="secondary" size="sm" onClick={historyModal.show}>
                    <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardBody className="py-2">
            <Row className="g-2 align-items-stretch">
              <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                <UniversalSearchableDropdown
                  className="h-100 d-flex flex-column"
                  options={companyOptions}
                  value={company}
                  label="Company"
                  required
                  onChange={(e) => handleCompanyChange(e.target.value)}
                  placeholder="Select company…"
                  showIcon={false}
                />
              </Col>
              <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
                <UniversalSearchableDropdown
                  className="h-100 d-flex flex-column"
                  options={journalOptions}
                  value={filters.journal_id}
                  label="Voucher Type"
                  onChange={(e) => setFilter('journal_id', e.target.value)}
                  placeholder="All journals"
                  showIcon={false}
                  disabled={!company}
                />
              </Col>
              {[
                ['start_date', 'Date From'],
                ['end_date', 'Date To'],
              ].map(([key, label]) => (
                <Col key={key} xs={6} sm={6} md={2} lg={2} className="d-flex">
                  <div className="w-100 d-flex flex-column h-100">
                    <Form.Label>{label}</Form.Label>
                    <Form.Control
                      type="date"
                      value={filters[key]}
                      onChange={(e) => setFilter(key, e.target.value)}
                      disabled={!company}
                      style={{ minHeight: 42 }}
                    />
                  </div>
                </Col>
              ))}
              <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
                <UniversalSearchableDropdown
                  className="h-100 d-flex flex-column"
                  options={statusOptions}
                  value={filters.status}
                  label="Status"
                  onChange={(e) => setFilter('status', e.target.value)}
                  placeholder="All statuses"
                  showIcon={false}
                  disabled={!company}
                />
              </Col>
            </Row>
          </CardBody>
        </Card>

        {/* ── Toolbar ───────────────────────────────────────── */}
        <div className="d-flex justify-content-between align-items-center mb-2 gap-3">
          <span className="fw-medium">
            {filters.status || 'All'} Entries
            <span className="text-muted ms-2 small">
              ({page.totalData || 0} records · page {page.currentPage}/{page.totalPage})
            </span>
          </span>
          <div className="d-flex gap-2">
            <InputGroup style={{ width: 280 }}>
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
            {uiPermissions.canCreate && (
              <Button variant="primary" size="sm" onClick={() => openModal('create')} disabled={!company}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Voucher
              </Button>
            )}
          </div>
        </div>

        {/* ── Info Alert ─────────────────────────────────────── */}
        <Alert variant="primary" className="mb-3">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
          <small>
            Click on a voucher entry to view its lines & details. Use the filters to narrow down entries by company, voucher, date, or status. You can
            also search by document number or voucher name.
          </small>
        </Alert>

        {/* ── Table ─────────────────────────────────────────── */}
        <Card className="border mb-2">
          <CardBody className="p-0 voucher-management-table">
            <TableView
              data={entries}
              columns={COLUMNS}
              actions={tableActions}
              loading={loading}
              bordered
              emptyText={
                !company
                  ? 'Select a company to load entries.'
                  : filters.search
                    ? `No entries match "${filters.search}".`
                    : 'No entries found for the selected filters.'
              }
              srStartsFrom={Number((page.currentPage - 1) * 20)}
              onRowClick={(r) => onRecordClick(r.id, company)}
            />
          </CardBody>
        </Card>

        <PaginationBar info={page} onPage={(p) => fetchEntries(company, p)} />
      </div>

      <style jsx global>{`
        .voucher-management-table tbody tr:hover .voucher-no-link {
          text-decoration: underline;
          cursor: pointer;
        }
      `}</style>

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
        error={modalError}
      />
      <DeleteConfirmModal
        show={deleteModal.open}
        title="Delete Voucher Management"
        submitting={submitting}
        error={modalError}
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
        fetchData={() => journalEntryApi.getHistory()}
        onHide={historyModal.hide}
      />
      <RecordHistoryModal
        show={recordHistory.open}
        modelName="Voucher Management"
        fetchData={() => journalEntryApi.getHistory(entry?.id)}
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
          variant={submitModal.open ? 'success' : 'primary'}
          error={modalError}
          submitting={loading || submitting}
        />
      )}
    </>
  )
}

export default JournalEntryTab
