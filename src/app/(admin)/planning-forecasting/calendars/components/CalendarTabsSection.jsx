import { Badge, Card, CardBody, Table, Form } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import formatDate from '@/utils/formatDate'
import { WEEKDAYS, computeHours } from '../utils/calendarUtils'

const SUB_TABS = [
  { eventKey: 'weekly', label: 'Weekly Template', icon: 'solar:calendar-mark-broken' },
  { eventKey: 'holidays', label: 'Holidays', icon: 'solar:confetti-broken' },
  { eventKey: 'shifts', label: 'Shifts', icon: 'solar:clock-circle-broken' },
]

const CalendarTabsSection = ({
  activeTab,
  setActiveTab,
  workdays,
  setWd,
  copyToWorking,
  can,
  savingWorkdays,
  saveWorkdays,
  importModal,
  holidayModal,
  shiftModal,
  holidays,
  shifts,
  deleteHoliday,
  deleteShift,
}) => {
  return (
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
  )
}

export default CalendarTabsSection
