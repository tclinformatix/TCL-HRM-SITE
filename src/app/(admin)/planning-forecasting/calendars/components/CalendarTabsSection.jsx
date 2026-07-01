import { useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { calendarApi } from '../utils/calendarApi'
import { useCalendarDetailsTableConfig } from '../hooks/useCalendarDetailsTableConfig'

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
  const [historyModalState, setHistoryModalState] = useState({
    open: false,
    fetchData: null,
    modelName: '',
  })

  const openHistory = (fetchData, modelName) => {
    setHistoryModalState({
      open: true,
      fetchData,
      modelName,
    })
  }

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
                    onClick={() => openHistory(() => calendarApi.holidayModelHistory(), 'Holiday Model History')}
                  />
                )}
              </div>
              <TableView
                data={holidays}
                columns={holidayColumns}
                actions={holidayActions}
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
                    onClick={() => openHistory(() => calendarApi.shiftModelHistory(), 'Shift Model History')}
                  />
                )}
              </div>
              <TableView
                data={shifts}
                columns={shiftColumns}
                actions={shiftActions}
                emptyText="No shifts defined."
                showSerial
                bordered
              />
            </>
          )}
        </CardBody>
      </Card>

      {historyModalState.open && (
        <RecordHistoryModal
          show={historyModalState.open}
          onHide={() => setHistoryModalState({ open: false, fetchData: null, modelName: '' })}
          fetchData={historyModalState.fetchData}
          modelName={historyModalState.modelName}
        />
      )}
    </>
  )
}

export default CalendarTabsSection
