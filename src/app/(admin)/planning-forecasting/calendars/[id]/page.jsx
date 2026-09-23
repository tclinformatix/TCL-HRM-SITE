'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Modal, Row, Collapse } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import useTabState from '@/hooks/useTabState'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import { calendarApi } from '../utils/calendarApi'
import InfoAlert from '@/components/ui/InfoAlert'
import { WEEKDAYS, computeHours } from '../utils/calendarUtils'
import CalendarTabsSection from '../components/CalendarTabsSection'
import { CALENDAR_TAB_KEYS } from '../components/CalendarTabsSection'

const groupDatesByMonth = (dates = []) => {
  const groups = {}
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  dates.forEach((dateStr) => {
    const parts = dateStr.split('-')
    if (parts.length !== 3) return
    const year = parts[0]
    const monthIndex = parseInt(parts[1], 10) - 1
    const month = monthNames[monthIndex]
    const day = parseInt(parts[2], 10)
    
    if (!groups[year]) {
      groups[year] = {}
    }
    if (!groups[year][month]) {
      groups[year][month] = []
    }
    groups[year][month].push(day)
  })
  return groups
}

const CalendarDetailPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const calendarId = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('planning-calendar')

  const { calender_type = {} } = useModuleUtils(
    calendarApi.utils,
    {
      calender_type: {},
    },
    {
      urlKey: 'company_id',
    }
  )

  const [activeTab, setActiveTab] = useTabState('tab', 'weekly', { validTabs: CALENDAR_TAB_KEYS })
  const [calendar, setCalendar] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)

  // Edit states for calendar metadata
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    calendar_type: 'standard',
    timezone: 'Asia/Dhaka',
    is_default: false,
    description: '',
  })

  // weekly template editor state
  const [workdays, setWorkdays] = useState([])
  const [savingWorkdays, setSavingWorkdays] = useState(false)

  // probe state
  const [probeFrom, setProbeFrom] = useState('')
  const [probeTo, setProbeTo] = useState('')
  const [probeResult, setProbeResult] = useState(null)
  const [probing, setProbing] = useState(false)
  const [showProbeDates, setShowProbeDates] = useState(false)

  const holidayModal = useModal()
  const importModal = useModal()
  const shiftModal = useModal()

  const buildWorkdays = useCallback((cal) => {
    const byDay = {}
    ;(cal?.workdays || []).forEach((w) => (byDay[w.weekday] = w))
    return WEEKDAYS.map((_, i) => {
      const w = byDay[i]
      return {
        weekday: i,
        is_working: w ? w.is_working : i < 5,
        work_start: w?.work_start || '09:00',
        work_end: w?.work_end || '17:00',
        break_minutes: w?.break_minutes ?? 60,
      }
    })
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setApiError(null)
    try {
      const data = await calendarApi.get(calendarId)
      const cal = data?.data || data
      setCalendar(cal)
      setFormData({
        name: cal.name || '',
        calendar_type: cal.calendar_type || 'standard',
        timezone: cal.timezone || 'Asia/Dhaka',
        is_default: cal.is_default ?? false,
        description: cal.description || '',
      })
      setWorkdays(buildWorkdays(cal))
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load calendar.', 'danger')
      }
    } finally {
      setLoading(false)
    }
  }, [calendarId, buildWorkdays])

  useEffect(() => {
    load()
  }, [load])

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (calendar) {
      setFormData({
        name: calendar.name || '',
        calendar_type: calendar.calendar_type || 'standard',
        timezone: calendar.timezone || 'Asia/Dhaka',
        is_default: calendar.is_default ?? false,
        description: calendar.description || '',
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (!formData.name.trim()) {
      showToast('Name is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const body = {
        name: formData.name.trim(),
        calendar_type: formData.calendar_type,
        timezone: formData.timezone || 'Asia/Dhaka',
        is_default: !!formData.is_default,
        description: formData.description,
      }
      await calendarApi.update(calendarId, body)
      showToast('Calendar updated successfully.', 'success')
      setIsEditing(false)
      await load()
    } catch (err) {
      showToast(err.message || 'Failed to update calendar.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSuccess = () => {
    const defaultCompany = calendar?.company || searchParams.get('company_id') || ''
    router.push(`/planning-forecasting/calendars?company_id=${defaultCompany}`)
  }

  const handleBack = () => {
    const defaultCompany = calendar?.company || searchParams.get('company_id') || ''
    router.push(`/planning-forecasting/calendars?company_id=${defaultCompany}`)
  }

  const setWd = (i, key, val) => setWorkdays((rows) => rows.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)))

  const copyToWorking = () => {
    const first = workdays.find((w) => w.is_working)
    if (!first) return
    setWorkdays((rows) =>
      rows.map((r) =>
        r.is_working
          ? {
              ...r,
              work_start: first.work_start,
              work_end: first.work_end,
              break_minutes: first.break_minutes,
            }
          : r
      )
    )
  }

  const saveWorkdays = async () => {
    setSavingWorkdays(true)
    try {
      await calendarApi.setWorkdays(
        calendarId,
        workdays.map((w) => ({
          weekday: w.weekday,
          is_working: w.is_working,
          work_start: w.is_working ? w.work_start : null,
          work_end: w.is_working ? w.work_end : null,
          break_minutes: w.is_working ? Number(w.break_minutes) || 0 : 0,
        }))
      )
      showToast('Weekly template saved.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to save workdays.', 'danger')
    } finally {
      setSavingWorkdays(false)
    }
  }

  const runProbe = async () => {
    if (!probeFrom || !probeTo) return showToast('Pick a from and to date.', 'danger')
    setProbing(true)
    setShowProbeDates(false)
    try {
      const res = await calendarApi.workingDays(calendarId, probeFrom, probeTo)
      const data = res?.data ?? res
      let dates = []
      if (Array.isArray(data?.working_days)) {
        dates = data.working_days
      } else if (Array.isArray(data)) {
        dates = data
      }
      const count = data?.working_day_count ?? data?.count ?? dates.length ?? (typeof data === 'number' ? data : 0)
      setProbeResult({
        count,
        dates,
      })
    } catch (err) {
      showToast(err.message || 'Probe failed.', 'danger')
    } finally {
      setProbing(false)
    }
  }

  const deleteHoliday = async (h) => {
    try {
      await calendarApi.deleteHoliday(calendarId, h.id)
      showToast('Holiday removed.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to remove holiday.', 'danger')
    }
  }

  const deleteShift = async (s) => {
    try {
      await calendarApi.deleteShift(calendarId, s.id)
      showToast('Shift removed.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to remove shift.', 'danger')
    }
  }

  const holidays = useMemo(() => calendar?.holidays || [], [calendar])
  const shifts = useMemo(() => calendar?.shifts || [], [calendar])
  const typeOptions = useOpt(calender_type)

  return (
    <PageAccessGuard featureName="planning-calendar" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Calendar Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title={isEditing ? 'Edit Calendar' : 'Calendar Details'} />

        <DetailsPageHeader
          record={calendar}
          can={can}
          api={calendarApi}
          modelName="Calendar"
          onBack={handleBack}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          submitting={submitting}
          onSubmitEdit={handleSubmitEdit}
          onCancelEdit={handleCancelEdit}
          onDeleteSuccess={handleDeleteSuccess}
          onDelete={async () => await calendarApi.remove(calendarId)}
          historyFetchData={() => calendarApi.history(calendarId)}
        />

        <DetailsCard
          title="Calendar Specifications"
          isEditing={isEditing}
          editContent={
            <Form onSubmit={handleSubmitEdit}>
              <Row className="g-3">
                <DetailsFormField
                  label="Calendar Name"
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                />
                <DetailsFormField label="Type" required>
                  <UniversalSearchableDropdown
                    options={typeOptions}
                    value={formData.calendar_type}
                    onChange={(e) => handleFormChange('calendar_type', e.target.value)}
                    placeholder="Select type..."
                    showIcon={false}
                    hidePlaceholderOption
                  />
                </DetailsFormField>
                <DetailsFormField
                  label="Timezone"
                  type="text"
                  value={formData.timezone}
                  onChange={(e) => handleFormChange('timezone', e.target.value)}
                />
                <DetailsFormField label="Description" xl={12} lg={12} sm={12}>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={formData.description}
                    onChange={(e) => handleFormChange('description', e.target.value)}
                  />
                </DetailsFormField>
                <Col xl={3} lg={4} sm={6} className="d-flex align-items-center mt-4 pt-1">
                  <Form.Group>
                    <Form.Check
                      type="switch"
                      id="edit-calendar-default-switch"
                      label="Is Default"
                      checked={formData.is_default}
                      onChange={(e) => handleFormChange('is_default', e.target.checked)}
                    />
                  </Form.Group>
                </Col>
              </Row>
            </Form>
          }
        >
          <DetailsField label="Calendar Name" value={calendar?.name} />
          <DetailsField label="Type" value={calendar?.calendar_type} className="text-capitalize" />
          <DetailsField label="Timezone" value={calendar?.timezone} />
          <DetailsField label="Default" xl={3} lg={4} sm={6}>
            <span className={`badge bg-${calendar?.is_default ? 'success' : 'secondary'} fw-semibold fs-12`}>
              {calendar?.is_default ? 'Default' : 'No'}
            </span>
          </DetailsField>
          <DetailsField label="Workdays Count" value={calendar?.workday_count ?? calendar?.workdays?.length ?? 0} fontMonospace />
          <DetailsField label="Holidays Count" value={calendar?.holiday_count ?? calendar?.holidays?.length ?? 0} fontMonospace />
          <DetailsField label="Description" value={calendar?.description} xl={12} lg={12} sm={12} />
        </DetailsCard>

        {!isEditing && (
          <>
            {/* Working-days probe */}
            <Card className="border bg-light-subtle my-3">
              <CardBody className="py-2 px-3">
                <Row className="g-3 align-items-center justify-content-between">
                  <Col xs={12} lg="auto" className="d-flex align-items-center">
                    <span className="fw-semibold fs-13 d-flex align-items-center gap-2 text-dark">
                      <IconifyIcon icon="solar:calculator-broken" className="fs-18 text-primary" />
                      Working-Days Probe
                    </span>
                  </Col>
                  <Col xs={12} lg="auto" className="d-flex align-items-center gap-3 flex-wrap">
                    <div className="d-flex align-items-center gap-2">
                      <span className="text-muted small">From</span>
                      <UniversalDatePicker
                        size="sm"
                        type="date"
                        value={probeFrom}
                        onChange={(e) => setProbeFrom(e.target.value)}
                        style={{ width: 140 }}
                      />
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <span className="text-muted small">To</span>
                      <UniversalDatePicker
                        size="sm"
                        type="date"
                        value={probeTo}
                        onChange={(e) => setProbeTo(e.target.value)}
                        style={{ width: 140 }}
                      />
                    </div>
                    <AppButton
                      variant="primary"
                      size="sm"
                      icon="solar:play-broken"
                      loading={probing}
                      onClick={runProbe}
                    >
                      Check
                    </AppButton>
                  </Col>
                </Row>

                {/* Results row */}
                {probeResult != null && (
                  <div className="border-top mt-2 pt-2 d-flex align-items-center gap-2">
                    <Badge bg="primary-subtle" className="text-primary border border-primary-subtle fs-12 py-1.5 px-2">
                      {probeResult.count} working days
                    </Badge>
                    {probeResult.dates && probeResult.dates.length > 0 && (
                      <AppButton
                        variant="soft-secondary"
                        size="xs"
                        icon={showProbeDates ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
                        onClick={() => setShowProbeDates(!showProbeDates)}
                      >
                        {showProbeDates ? 'Hide dates' : 'Show dates'}
                      </AppButton>
                    )}
                  </div>
                )}

                {/* Collapsible dates list */}
                {probeResult != null && probeResult.dates && probeResult.dates.length > 0 && (
                  <Collapse in={showProbeDates}>
                    <div>
                      <div className="bg-white border rounded p-3 mt-2" style={{ maxHeight: 240, overflowY: 'auto' }}>
                        {(() => {
                          const grouped = groupDatesByMonth(probeResult.dates)
                          const years = Object.keys(grouped).sort()
                          const monthNames = [
                            'January', 'February', 'March', 'April', 'May', 'June',
                            'July', 'August', 'September', 'October', 'November', 'December'
                          ]
                          
                          return years.map((year) => {
                            const months = Object.keys(grouped[year]).sort((a, b) => {
                              return monthNames.indexOf(a) - monthNames.indexOf(b)
                            })
                            
                            return (
                              <div key={year} className="mb-3">
                                <div className="text-primary fw-bold border-bottom pb-1 mb-2 fs-12 tracking-wider">
                                  {year}
                                </div>
                                <div className="d-flex flex-column gap-2">
                                  {months.map((month) => {
                                    const days = grouped[year][month]
                                    return (
                                      <div key={month} className="d-flex align-items-start gap-2 py-1 flex-wrap flex-md-nowrap border-bottom border-light-subtle">
                                        <span className="fw-semibold text-secondary small text-nowrap mt-0.5" style={{ width: 130 }}>
                                          {month} <span className="fw-normal text-muted font-monospace">({days.length} days)</span>
                                        </span>
                                        <div className="d-flex flex-wrap gap-1">
                                          {days.map((day) => (
                                            <span
                                              key={day}
                                              className="bg-light border text-dark rounded-circle d-inline-flex align-items-center justify-content-center fw-medium"
                                              style={{ width: '22px', height: '22px', fontSize: '10px' }}
                                            >
                                              {day}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                            )
                          })
                        })()}
                      </div>
                    </div>
                  </Collapse>
                )}
              </CardBody>
            </Card>

            <CalendarTabsSection
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              workdays={workdays}
              setWd={setWd}
              copyToWorking={copyToWorking}
              can={can}
              savingWorkdays={savingWorkdays}
              saveWorkdays={saveWorkdays}
              importModal={importModal}
              holidayModal={holidayModal}
              shiftModal={shiftModal}
              holidays={holidays}
              shifts={shifts}
              deleteHoliday={deleteHoliday}
              deleteShift={deleteShift}
            />
          </>
        )}

        <AddHolidayModal
          show={holidayModal.open}
          onHide={holidayModal.hide}
          calendarId={calendarId}
          onSuccess={load}
        />
        <ImportHolidaysModal
          show={importModal.open}
          onHide={importModal.hide}
          calendarId={calendarId}
          onSuccess={load}
        />
        <AddShiftModal
          show={shiftModal.open}
          onHide={shiftModal.hide}
          calendarId={calendarId}
          onSuccess={load}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

// ── Inline modals ───────────────────────────────────────────────────────────
const AddHolidayModal = ({ show, onHide, calendarId, onSuccess }) => {
  const [date, setDate] = useState('')
  const [name, setName] = useState('')
  const [recurring, setRecurring] = useState(false)
  const [forced, setForced] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setDate('')
      setName('')
      setRecurring(false)
      setForced(false)
    }
  }, [show])

  const submit = async (e) => {
    e.preventDefault()
    if (!date || !name.trim()) return showToast('Date and name are required.', 'danger')
    setSubmitting(true)
    try {
      await calendarApi.createHoliday(calendarId, {
        date,
        name: name.trim(),
        recurring,
        is_working_override: forced,
      })
      showToast('Holiday added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add holiday.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Add Holiday</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={5}>
              <Form.Label>
                Date <span className="text-danger">*</span>
              </Form.Label>
              <UniversalDatePicker type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Col>
            <Col md={7}>
              <Form.Label>
                Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Victory Day"
              />
            </Col>
          </Row>
          <div className="d-flex gap-3 mt-3">
            <Form.Check
              type="switch"
              id="h-recurring"
              label="Annual (recurring)"
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
            />
            <Form.Check
              type="switch"
              id="h-forced"
              label="Forced working"
              checked={forced}
              onChange={(e) => setForced(e.target.checked)}
            />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            size="sm"
            type="submit"
            loading={submitting}
            icon="solar:add-circle-broken"
          >
            Add Holiday
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

const ImportHolidaysModal = ({ show, onHide, calendarId, onSuccess }) => {
  const [fromHrm, setFromHrm] = useState(true)
  const [raw, setRaw] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setFromHrm(true)
      setRaw('')
    }
  }, [show])

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      let holidays = null
      if (!fromHrm) {
        holidays = raw
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => {
            const [d, ...rest] = l.split(',')
            return { date: d.trim(), name: rest.join(',').trim() || 'Holiday' }
          })
        if (!holidays.length) return showToast('Paste at least one "YYYY-MM-DD, Name" line.', 'danger')
      }
      const res = await calendarApi.importHolidays(calendarId, holidays)
      const d = res?.data ?? res
      showToast(`Imported ${d?.created ?? 0}, skipped ${d?.skipped ?? 0}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Import failed.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Import Holidays</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Form.Check
            type="switch"
            id="imp-hrm"
            label="Pull from HRM"
            checked={fromHrm}
            onChange={(e) => setFromHrm(e.target.checked)}
            className="mb-3"
          />
          {!fromHrm && (
            <>
              <Form.Label>
                Paste list (one per line: <code>YYYY-MM-DD, Name</code>)
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={5}
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                placeholder={'2026-12-16, Victory Day\n2026-03-26, Independence Day'}
              />
            </>
          )}
          {fromHrm && (
            <InfoAlert variant="info" className="mb-0">
              Holidays will be fetched from HRM for this company. Existing dates are skipped.
            </InfoAlert>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            size="sm"
            type="submit"
            loading={submitting}
            icon="solar:import-broken"
          >
            Import
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

const AddShiftModal = ({ show, onHide, calendarId, onSuccess }) => {
  const [shiftName, setShiftName] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setShiftName('')
      setStart('')
      setEnd('')
    }
  }, [show])

  const submit = async (e) => {
    e.preventDefault()
    if (!shiftName.trim() || !start || !end) return showToast('Name, start and end are required.', 'danger')
    setSubmitting(true)
    try {
      await calendarApi.createShift(calendarId, {
        shift_name: shiftName.trim(),
        start_time: start,
        end_time: end,
        hours: computeHours(start, end, 0),
      })
      showToast('Shift added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add shift.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Add Shift</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>
              Shift Name <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              value={shiftName}
              onChange={(e) => setShiftName(e.target.value)}
              placeholder="e.g. Night Shift"
            />
          </div>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>
                Start <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control type="time" value={start} onChange={(e) => setStart(e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>
                End <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            size="sm"
            type="submit"
            loading={submitting}
            icon="solar:add-circle-broken"
          >
            Add Shift
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CalendarDetailPage
