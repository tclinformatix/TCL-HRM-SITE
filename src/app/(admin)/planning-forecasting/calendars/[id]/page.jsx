'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Modal, Row, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import CardTabs from '@/components/ui/CardTabs'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import useTabState from '@/hooks/useTabState'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import { calendarApi } from '../utils/calendarApi'
import { planningCommonApi } from '../../_shared/planningApi'
import InfoAlert from '@/components/ui/InfoAlert'
import { WEEKDAYS, computeHours } from '../utils/calendarUtils'

const SUB_TABS = [
  { eventKey: 'weekly', label: 'Weekly Template', icon: 'solar:calendar-mark-broken' },
  { eventKey: 'holidays', label: 'Holidays', icon: 'solar:confetti-broken' },
  { eventKey: 'shifts', label: 'Shifts', icon: 'solar:clock-circle-broken' },
]

const CalendarDetailPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const calendarId = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('planning-calendar')

  const { calender_type = {} } = useModuleUtils(
    planningCommonApi.getUtils,
    {
      calender_type: {},
    },
    {
      urlKey: 'company_id',
    }
  )

  const [activeTab, setActiveTab] = useTabState('tab', 'weekly')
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
    showToast('Calendar deleted successfully.', 'success')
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
    try {
      const res = await calendarApi.workingDays(calendarId, probeFrom, probeTo)
      const data = res?.data ?? res
      setProbeResult(
        data?.working_days ??
          data?.count ??
          data?.working_day_count ??
          (typeof data === 'number' ? data : JSON.stringify(data))
      )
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
            <Card className="border my-3">
              <CardBody className="py-2">
                <Row className="g-2 align-items-end">
                  <Col xs="auto" className="d-flex align-items-center">
                    <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:calculator-broken" className="text-primary" />
                      Working-days probe
                    </span>
                  </Col>
                  <Col xs={6} sm={3} md={2}>
                    <Form.Label className="mb-1 small">From</Form.Label>
                    <Form.Control
                      size="sm"
                      type="date"
                      value={probeFrom}
                      onChange={(e) => setProbeFrom(e.target.value)}
                    />
                  </Col>
                  <Col xs={6} sm={3} md={2}>
                    <Form.Label className="mb-1 small">To</Form.Label>
                    <Form.Control
                      size="sm"
                      type="date"
                      value={probeTo}
                      onChange={(e) => setProbeTo(e.target.value)}
                    />
                  </Col>
                  <Col xs="auto">
                    <AppButton
                      variant="soft-primary"
                      size="sm"
                      icon="solar:play-broken"
                      loading={probing}
                      onClick={runProbe}
                    >
                      Check
                    </AppButton>
                  </Col>
                  {probeResult != null && (
                    <Col xs="auto">
                      <Badge bg="primary-subtle" className="text-primary-emphasis fs-13">
                        {probeResult} working days
                      </Badge>
                    </Col>
                  )}
                </Row>
              </CardBody>
            </Card>

            <Card className="border">
              <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
              <CardBody className="p-3">
                {/* Weekly template */}
                {activeTab === 'weekly' && (
                  <>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="text-muted small">
                        Set the working window per weekday. End-dates downstream are computed from this.
                      </span>
                      <div className="d-flex gap-2">
                        <AppButton
                          variant="soft-secondary"
                          size="sm"
                          icon="solar:copy-broken"
                          onClick={copyToWorking}
                        >
                          Copy to working days
                        </AppButton>
                        {can.update && (
                          <AppButton
                            variant="primary"
                            size="sm"
                            icon="solar:diskette-broken"
                            loading={savingWorkdays}
                            onClick={saveWorkdays}
                          >
                            Save Template
                          </AppButton>
                        )}
                      </div>
                    </div>
                    <Table responsive bordered className="align-middle mb-0">
                      <thead className="bg-light-subtle">
                        <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                          <th>Weekday</th>
                          <th className="text-center">Working</th>
                          <th>Start</th>
                          <th>End</th>
                          <th>Break (min)</th>
                          <th className="text-end">Hours</th>
                        </tr>
                      </thead>
                      <tbody>
                        {workdays.map((w, i) => (
                          <tr key={i}>
                            <td className="fw-medium">{WEEKDAYS[i]}</td>
                            <td className="text-center">
                              <Form.Check
                                type="switch"
                                checked={w.is_working}
                                onChange={(e) => setWd(i, 'is_working', e.target.checked)}
                              />
                            </td>
                            <td>
                              <Form.Control
                                size="sm"
                                type="time"
                                value={w.work_start || ''}
                                disabled={!w.is_working}
                                onChange={(e) => setWd(i, 'work_start', e.target.value)}
                                style={{ maxWidth: 130 }}
                              />
                            </td>
                            <td>
                              <Form.Control
                                size="sm"
                                type="time"
                                value={w.work_end || ''}
                                disabled={!w.is_working}
                                onChange={(e) => setWd(i, 'work_end', e.target.value)}
                                style={{ maxWidth: 130 }}
                              />
                            </td>
                            <td>
                              <Form.Control
                                size="sm"
                                type="number"
                                min="0"
                                value={w.break_minutes}
                                disabled={!w.is_working}
                                onChange={(e) => setWd(i, 'break_minutes', e.target.value)}
                                style={{ maxWidth: 110 }}
                              />
                            </td>
                            <td className="text-end fw-semibold">
                              {w.is_working ? computeHours(w.work_start, w.work_end, w.break_minutes) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </>
                )}

                {/* Holidays */}
                {activeTab === 'holidays' && (
                  <>
                    <div className="d-flex justify-content-end gap-2 mb-2">
                      {can.update && (
                        <AppButton
                          variant="soft-info"
                          size="sm"
                          icon="solar:import-broken"
                          onClick={importModal.show}
                        >
                          Import
                        </AppButton>
                      )}
                      {can.update && (
                        <AppButton
                          variant="primary"
                          size="sm"
                          icon="solar:add-circle-broken"
                          onClick={holidayModal.show}
                        >
                          Add Holiday
                        </AppButton>
                      )}
                    </div>
                    {holidays.length === 0 ? (
                      <InfoAlert variant="info" className="mb-0">
                        No holidays yet. Add them or import from HRM.
                      </InfoAlert>
                    ) : (
                      <Table responsive bordered hover className="align-middle mb-0">
                        <thead className="bg-light-subtle">
                          <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                            <th>Date</th>
                            <th>Name</th>
                            <th>Flags</th>
                            <th className="text-end">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {holidays.map((h) => (
                            <tr key={h.id}>
                              <td className="font-monospace">{formatDate(h.date)}</td>
                              <td>{h.name}</td>
                              <td>
                                {h.recurring && (
                                  <Badge bg="info" className="me-1">
                                    Annual
                                  </Badge>
                                )}
                                {h.is_working_override && <Badge bg="warning">Forced working</Badge>}
                              </td>
                              <td className="text-end">
                                {can.delete && (
                                  <AppButton
                                    variant="soft-danger"
                                    size="sm"
                                    icon="solar:trash-bin-trash-broken"
                                    onClick={() => deleteHoliday(h)}
                                  />
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </>
                )}

                {/* Shifts */}
                {activeTab === 'shifts' && (
                  <>
                    <div className="d-flex justify-content-end mb-2">
                      {can.update && (
                        <AppButton
                          variant="primary"
                          size="sm"
                          icon="solar:add-circle-broken"
                          onClick={shiftModal.show}
                        >
                          Add Shift
                        </AppButton>
                      )}
                    </div>
                    {shifts.length === 0 ? (
                      <InfoAlert variant="info" className="mb-0">
                        No shifts defined.
                      </InfoAlert>
                    ) : (
                      <Table responsive bordered hover className="align-middle mb-0">
                        <thead className="bg-light-subtle">
                          <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                            <th>Shift</th>
                            <th>Start</th>
                            <th>End</th>
                            <th>Hours</th>
                            <th className="text-end">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {shifts.map((s) => (
                            <tr key={s.id}>
                              <td className="fw-medium">{s.shift_name}</td>
                              <td className="font-monospace">{s.start_time}</td>
                              <td className="font-monospace">{s.end_time}</td>
                              <td>{s.hours ?? '—'}</td>
                              <td className="text-end">
                                {can.delete && (
                                  <AppButton
                                    variant="soft-danger"
                                    size="sm"
                                    icon="solar:trash-bin-trash-broken"
                                    onClick={() => deleteShift(s)}
                                  />
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </>
                )}
              </CardBody>
            </Card>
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
              <Form.Control type="date" value={date} onChange={(e) => setDate(e.target.value)} />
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
