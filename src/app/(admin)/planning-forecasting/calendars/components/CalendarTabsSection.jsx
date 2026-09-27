import { useState, useCallback } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { calendarApi } from '../utils/calendarApi'
import { useCalendarDetailsTableConfig } from '../hooks/useCalendarDetailsTableConfig'

const SUB_TABS = [
  { eventKey: 'weekly', label: 'Weekly Template', icon: 'solar:calendar-mark-broken' },
  { eventKey: 'holidays', label: 'Holidays', icon: 'solar:confetti-broken' },
  { eventKey: 'shifts', label: 'Shifts', icon: 'solar:clock-circle-broken' },
]

// Exported so the page can reject an unknown ?tab= rather than render
// a card with no tab selected and no body.
export const CALENDAR_TAB_KEYS = SUB_TABS.map((t) => t.eventKey)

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
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const [historyFetchData, setHistoryFetchData] = useState(null)
  const [historyModelName, setHistoryModelName] = useState('')

  const openHistory = useCallback((fetchData, modelName, isModel = false) => {
    setHistoryFetchData(() => fetchData)
    setHistoryModelName(modelName)
    if (isModel) {
      modelHistoryModal.show()
    } else {
      recordHistoryModal.show()
    }
  }, [modelHistoryModal, recordHistoryModal])

  const {
    weeklyColumns,
    holidayColumns,
    holidayActions,
    shiftColumns,
    shiftActions,
  } = useCalendarDetailsTableConfig({
    setWd,
    deleteHoliday,
    deleteShift,
    can,
    onHolidayHistory: (holiday) => openHistory(() => calendarApi.holidayHistory(holiday.id), `Holiday: ${holiday.name}`),
    onShiftHistory: (shift) => openHistory(() => calendarApi.shiftHistory(shift.id), `Shift: ${shift.shift_name}`),
  })

  return (
    <>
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
              <TableView
                data={workdays}
                columns={weeklyColumns}
                can={can}
                showSerial={false}
                bordered
              />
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
                {can.auditView && (
                  <ModelHistoryButton
                    size="sm"
                    onClick={() => openHistory(() => calendarApi.holidayModelHistory(), 'Holiday Model History', true)}
                  />
                )}
              </div>
              <TableView
                data={holidays}
                columns={holidayColumns}
                actions={holidayActions}
                can={can}
                emptyText="No holidays yet. Add them or import from HRM."
                showSerial
                bordered
              />
            </>
          )}

          {/* Shifts */}
          {activeTab === 'shifts' && (
            <>
              <div className="d-flex justify-content-end gap-2 mb-2">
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
                {can.auditView && (
                  <ModelHistoryButton
                    size="sm"
                    onClick={() => openHistory(() => calendarApi.shiftModelHistory(), 'Shift Model History', true)}
                  />
                )}
              </div>
              <TableView
                data={shifts}
                columns={shiftColumns}
                actions={shiftActions}
                can={can}
                emptyText="No shifts defined."
                showSerial
                bordered
              />
            </>
          )}
        </CardBody>
      </Card>

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={historyFetchData}
        modelName={historyModelName}
      />
      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={recordHistoryModal.hide}
        fetchData={historyFetchData}
        modelName={historyModelName}
      />
    </>
  )
}

export default CalendarTabsSection
