'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
// import PageAccessGuard from '@/components/guards/PageAccessGuard' // TEMP: permission gating disabled for design review
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import FilterContainer from '@/components/ui/FilterContainer'
import SmartTableSection from '@/components/table/SmartTableSection'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import AuditHistoryButton from '@/components/planning/AuditHistoryButton'
import { planningCommonApi } from '../_shared/planningApi'
import { calendarApi } from './utils/calendarApi'
import CreateCalendarModal from './components/CreateCalendarModal'

const PAGE_SIZE = 10
const TYPE_FILTER = [
  { value: 'standard', label: 'Standard' },
  { value: 'shift', label: 'Shift' },
  { value: 'project', label: 'Project' },
]

const CalendarsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  // TEMP (design review): permission gating bypassed.
  const can = { view: true, create: true, update: true, delete: true }

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [calendars, setCalendars] = useState([])
  const [calendarType, setCalendarType] = useState(searchParams.get('calendar_type') || '')
  const [initLoading, setInitLoading] = useState(true)
  const [tableLoading, setTableLoading] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const createModal = useModal()
  const deleteModal = useModal()

  const load = useCallback(async (compId, type) => {
    if (!compId) return
    setTableLoading(true)
    try {
      const data = await calendarApi.list(compId, { calendar_type: type || undefined })
      setCalendars(data?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load calendars.', 'danger')
      setCalendars([])
    } finally {
      setTableLoading(false)
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await planningCommonApi.getUtils()
        const list = data?.companies || []
        setCompanies(list)
        if (list.length) {
          const urlCompany = searchParams.get('company_id')
          const target = urlCompany && list.some((c) => String(c.id) === String(urlCompany)) ? urlCompany : String(list[0].id)
          setCompany(target)
          await load(target, calendarType)
          if (!urlCompany) patchUrl('company_id', target)
        }
      } catch (err) {
        showToast(err.message || 'Failed to initialize.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setCalendars([])
      setPage(1)
      await load(id, calendarType)
      patchUrl({ company_id: id }, ['calendar_type'])
      setCalendarType('')
    },
    [load, patchUrl, calendarType],
  )

  const handleTypeChange = useCallback(
    async (val) => {
      setCalendarType(val)
      setPage(1)
      patchUrl('calendar_type', val)
      await load(company, val)
    },
    [company, load, patchUrl],
  )

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    if (!q) return calendars
    return calendars.filter((c) => (c.name || '').toLowerCase().includes(q))
  }, [calendars, searchText])
  const paged = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page])
  const pagination = useMemo(() => ({ currentPage: page, totalPage: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), totalRecords: filtered.length }), [page, filtered.length])

  const openDetail = useCallback((row) => router.push(`/planning-forecasting/calendars/${row.id}`), [router])

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await calendarApi.remove(selected.id)
      showToast('Calendar deleted.', 'success')
      deleteModal.hide()
      setSelected(null)
      load(company, calendarType)
    } catch (err) {
      showToast(err.message || 'Failed to delete calendar.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const columns = useMemo(
    () => [
      { key: 'name', label: 'Name', whiteSpace: 'normal', width: 240, render: (v) => <span className="fw-medium">{v || '—'}</span> },
      { key: 'calendar_type', label: 'Type', render: (v) => <Badge bg="light" className="text-dark border text-capitalize">{v || '—'}</Badge> },
      { key: 'is_default', label: 'Default', align: 'center', render: (v) => (v ? <Badge bg="success">Default</Badge> : <span className="text-muted">—</span>) },
      { key: 'timezone', label: 'Timezone', render: (v) => v || '—' },
      { key: 'workday_count', label: 'Workdays', align: 'center', render: (v) => v ?? 0 },
      { key: 'holiday_count', label: 'Holidays', align: 'center', render: (v) => v ?? 0 },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      { key: 'view', label: 'Configure', icon: 'solar:settings-broken', variant: 'soft-primary', visible: true, onClick: openDetail },
      { key: 'edit', label: 'Edit', icon: 'solar:pen-2-broken', variant: 'soft-secondary', visible: can.update, onClick: (r) => { setSelected(r); createModal.show() } },
      { key: 'delete', label: 'Delete', icon: 'solar:trash-bin-trash-broken', variant: 'soft-danger', visible: can.delete, onClick: (r) => { setSelected(r); deleteModal.show() } },
    ],
    [openDetail, can.update, can.delete], // eslint-disable-line react-hooks/exhaustive-deps
  )

  if (initLoading) return <LoadingComponent message="Loading calendars…" />

  return (
    /* TEMP: PageAccessGuard disabled for design review */
    <>
      <PageTitle title="Calendars" />
      <Row>
        <Col xl={12}>
          <FilterContainer activeFilterCount={calendarType ? 1 : 0}>
            <Row className="g-2 align-items-end">
              <Col xs={12} sm={6} md={4} lg={3}>
                <UniversalSearchableDropdown options={companyOptions} value={company} label="Company" onChange={(e) => handleCompanyChange(e.target.value)} placeholder="Select Company" showIcon={false} required />
              </Col>
              <Col xs={12} sm={6} md={4} lg={3}>
                <UniversalSearchableDropdown options={TYPE_FILTER} value={calendarType} label="Type" onChange={(e) => handleTypeChange(e.target.value)} placeholder="All Types" showIcon={false} disabled={!company} />
              </Col>
              <Col className="d-flex justify-content-end align-items-end gap-2">
                <AuditHistoryButton fetchData={() => calendarApi.modelHistory()} modelName="Calendars" show={can.view} />
                {can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" disabled={!company} onClick={() => { setSelected(null); createModal.show() }}>Create Calendar</AppButton>}
              </Col>
            </Row>
          </FilterContainer>

          <SmartTableSection
            data={paged}
            columns={columns}
            actions={actions}
            pagination={pagination}
            tableLoading={tableLoading}
            searchText={searchText}
            onSearchChange={(v) => { setSearchText(v); setPage(1) }}
            searchPlaceholder="Search calendars…"
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            company={company}
            onRowClick={openDetail}
            emptyText="No calendars yet."
            selectCompanyText="Select a company to load calendars."
          />
        </Col>
      </Row>

      <CreateCalendarModal show={createModal.open} onHide={createModal.hide} companyId={company} record={selected} onSuccess={() => load(company, calendarType)} />
      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={confirmDelete}
        title="Delete Calendar"
        message="Delete this calendar? Calendars attached to a schedule cannot be deleted."
        itemName={selected?.name}
        submitting={deleting}
      />
    </>
  )
}

export default CalendarsPage
