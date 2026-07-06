'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Row, Col, Spinner, Table, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import KpiStat from '@/components/planning/KpiStat'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { forecastScheduleApi } from '../../utils/forecastApi'

export default function EvmTab({ scheduleId, can, triggerConfirm }) {
  const [evm, setEvm] = useState(null)
  const [cp, setCp] = useState(null)
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)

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
        {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={acting} onClick={recalc}>Recalculate CPM</AppButton>}
      </div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : (
        <>
          <Row className="g-3 mb-3">
            <Col xs={6} md={3}><KpiStat label="SPI" value={spi != null ? Number(spi).toFixed(2) : '—'} icon="solar:speedometer-low-broken" variant={spi >= 1 ? 'success' : spi != null ? 'danger' : 'secondary'} /></Col>
            <Col xs={6} md={3}><KpiStat label="CPI" value={cpi != null ? Number(cpi).toFixed(2) : '—'} icon="solar:speedometer-middle-broken" variant={cpi >= 1 ? 'success' : cpi != null ? 'danger' : 'secondary'} /></Col>
            <Col xs={6} md={3}><KpiStat label="EAC" value={eac != null ? formatAmount(eac) : '—'} icon="solar:wallet-money-broken" variant="warning" /></Col>
            <Col xs={6} md={3}><KpiStat label="Progress" value={progress != null ? `${Number(progress).toFixed(1)}%` : '—'} icon="solar:chart-broken" variant="info" /></Col>
          </Row>
          <Row className="g-2 mb-3">
            <Col md={4}><div className="text-muted small">Forecasted end</div><div className="fw-semibold">{forecastedEndDate ? formatDate(forecastedEndDate) : '—'}</div></Col>
            <Col md={4}><div className="text-muted small">Planned / Earned value</div><div className="fw-semibold">{formatAmount(pv || 0)} / {formatAmount(ev || 0)}</div></Col>
            <Col md={4}><div className="text-muted small">Schedule variance (days)</div><div className="fw-semibold">{svDays != null ? `${svDays} days` : '—'}</div></Col>
          </Row>
          <h6 className="fw-semibold mt-3 d-flex align-items-center gap-2"><IconifyIcon icon="solar:routing-2-broken" className="text-danger" />Critical Path {cp?.critical_task_count != null && <Badge bg="danger">{cp.critical_task_count}</Badge>}</h6>
          {!cp?.tasks?.length ? <span className="text-muted small">No critical path yet — recalculate CPM.</span> : (
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                  <th>Task</th>
                  <th className="text-center">Early Start</th>
                  <th className="text-center">Early Finish</th>
                  <th className="text-center">Total Float</th>
                </tr>
              </thead>
              <tbody>
                {cp.tasks.map((t) => (
                  <tr key={t.id}>
                    <td>{t.task_name || t.task}</td>
                    <td className="small text-center">{t.early_start ? formatDate(t.early_start) : '—'}</td>
                    <td className="small text-center">{t.early_finish ? formatDate(t.early_finish) : '—'}</td>
                    <td className="text-center">{t.total_float_days ?? 0}d</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </>
      )}
    </>
  )
}
