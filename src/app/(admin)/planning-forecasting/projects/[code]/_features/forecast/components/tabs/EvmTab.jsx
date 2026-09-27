'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useModal } from '@/hooks/useModalView'
import { Spinner, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import KpiStrip from '@/components/planning/KpiStrip'
import { indexTone, fmtIndex, fmtMoney } from '@/components/planning/planningFormat'
import TableView from '@/components/table/TableView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { forecastScheduleApi } from '../../utils/forecastApi'
import useEvmTableConfig from '../../hooks/useEvmTableConfig'

export default function EvmTab({ scheduleId, can, triggerConfirm }) {
  const [evm, setEvm] = useState(null)
  const [cp, setCp] = useState(null)
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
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

  const { columns } = useEvmTableConfig()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [e, c] = await Promise.all([
        forecastScheduleApi.evm(scheduleId).catch(() => null),
        forecastScheduleApi.criticalPath(scheduleId).catch(() => null),
      ])
      setEvm(e?.data || e)
      setCp(c?.data || c)
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [scheduleId])

  useEffect(() => {
    load()
  }, [load])

  const recalc = () => {
    triggerConfirm({
      actionName: 'Recalculate CPM',
      message: 'Are you sure you want to recalculate the critical path method (CPM) metrics for this schedule?',
      variant: 'warning',
      onConfirm: async () => {
        setActing(true)
        try {
          await forecastScheduleApi.recalculate(scheduleId)
          showToast('CPM recalculated.', 'success')
          load()
        } catch (err) {
          showToast(err.message || 'Recalculate failed. Has the schedule been baselined with tasks?', 'danger')
        } finally {
          setActing(false)
        }
      }
    })
  }

  const spi = evm?.spi
  const cpi = evm?.cpi
  const eac = evm?.eac
  const progress = evm?.snapshot?.overall_progress_percentage
  const forecastedEndDate = evm?.forecasted_end_date
  const pv = evm?.pv
  const ev = evm?.ev
  const svDays = evm?.schedule_variance_days

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small">Earned-value metrics + critical path (run CPM first if empty).</span>
        <div className="d-flex align-items-center gap-2">
          {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={acting} onClick={recalc}>Recalculate CPM</AppButton>}
          {can.auditView && (
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:history-broken"
              onClick={() => openHistory(() => forecastScheduleApi.history(scheduleId), 'Schedule Analysis History')}
              title="View Schedule Analysis Audit History"
            >
              Analysis History
            </AppButton>
          )}
          <ModelHistoryButton
            show={can.auditViewModel}
            size="sm"
            onClick={() => openHistory(() => forecastScheduleApi.modelHistory(), 'Schedule Analysis Model History', true)}
            title="View Schedule Analysis Model Audit History"
          />
        </div>
      </div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : (
        <>
          {/* One strip: the four indices and the three figures that explain
              them. Seven separate boxes said the same thing in three times the
              height, and the explanatory row below had no visual tie to the
              index it belonged to. */}
          <KpiStrip
            className="mb-3"
            items={[
              {
                key: 'spi',
                label: 'Schedule (SPI)',
                value: fmtIndex(spi),
                // The engine defines schedule_variance_days as "+ve = ahead"
                // (engine_core/forecasting/strategies.py). This read it the
                // other way, so a project five days ahead was captioned
                // "5 d behind" -- and zero, being neither > 0 nor null, came
                // out as "0 d ahead" beside an SPI of 0.70.
                //
                // Zero is also not the same as "on schedule". Earned schedule
                // resolves to whole working days, so anything less than a full
                // day off plan reports 0 -- which is how "On schedule" came to
                // sit directly under an SPI of 0.70. Below a day, the index is
                // the finer instrument, so the verdict defers to it.
                sub: svDays == null ? 'Schedule variance'
                  : Number(svDays) !== 0
                    ? `${Math.abs(svDays)} d ${svDays > 0 ? 'ahead' : 'behind'}`
                    : spi == null || Math.abs(Number(spi) - 1) < 0.02 ? 'On schedule'
                      : `< 1 d ${Number(spi) < 1 ? 'behind' : 'ahead'}`,
                icon: 'solar:speedometer-low-broken',
                variant: indexTone(spi),
              },
              {
                key: 'cpi',
                label: 'Cost (CPI)',
                value: fmtIndex(cpi),
                sub: `PV ${fmtMoney(pv || 0)} · EV ${fmtMoney(ev || 0)}`,
                icon: 'solar:speedometer-middle-broken',
                variant: indexTone(cpi),
              },
              {
                key: 'eac',
                label: 'Forecast (EAC)',
                value: fmtMoney(eac),
                sub: 'Estimate at completion',
                icon: 'solar:wallet-money-broken',
                variant: 'warning',
              },
              {
                key: 'progress',
                label: 'Progress',
                value: progress != null ? `${Number(progress).toFixed(1)}%` : '—',
                sub: forecastedEndDate ? `Forecast end ${formatDate(forecastedEndDate)}` : 'No forecast end',
                icon: 'solar:chart-broken',
                variant: 'info',
              },
            ]}
          />
          <h6 className="fw-semibold mt-3 d-flex align-items-center gap-2"><IconifyIcon icon="solar:routing-2-broken" className="text-danger" />EVM & Critical Path List {cp?.critical_task_count != null && <Badge bg="danger">{cp.critical_task_count}</Badge>}</h6>
          {!cp?.tasks?.length ? <span className="text-muted small">No critical path yet — recalculate CPM.</span> : (
            <TableView
              data={cp.tasks}
              columns={columns}
              bordered
              showSerial={false}
              emptyText="No critical path tasks."
            />
          )}
        </>
      )}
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
