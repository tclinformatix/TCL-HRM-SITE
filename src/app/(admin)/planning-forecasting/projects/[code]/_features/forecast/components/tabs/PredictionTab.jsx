'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Row, Col, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import KpiStat from '@/components/planning/KpiStat'
import TableView from '@/components/table/TableView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { forecastScheduleApi } from '../../utils/forecastApi'
import usePredictionTableConfig from '../../hooks/usePredictionTableConfig'

export default function PredictionTab({ scheduleId }) {
  const [pred, setPred] = useState(null)
  const [milestones, setMilestones] = useState([])
  const [loading, setLoading] = useState(false)

  const { columns } = usePredictionTableConfig()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [p, m] = await Promise.all([
        forecastScheduleApi.completionPrediction(scheduleId).catch(() => null),
        forecastScheduleApi.milestonePredictions(scheduleId).catch(() => null),
      ])
      setPred(p?.data || p)
      setMilestones((m?.data || m)?.predictions || (m?.data || m)?.milestones || (Array.isArray(m) ? m : []))
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [scheduleId])

  useEffect(() => {
    load()
  }, [load])

  return (
    <>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : (
        <>
          <Row className="g-3 mb-3">
            <Col md={4}><KpiStat label="Forecasted End" value={pred?.predicted_finish ? formatDate(pred.predicted_finish) : '—'} icon="solar:calendar-broken" variant="primary" /></Col>
            <Col md={4}><KpiStat label="SPI Method" value={pred?.method || '—'} icon="solar:test-tube-broken" variant="info" /></Col>
            <Col md={4}><KpiStat label="Confidence" value={pred?.confidence != null ? pred.confidence : '—'} icon="solar:shield-check-broken" variant="success" /></Col>
          </Row>
          <h6 className="fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:flag-broken" className="text-primary" />Milestone slip predictions</h6>
          {milestones.length === 0 ? <span className="text-muted small">No milestone predictions.</span> : (
            <TableView
              data={milestones}
              columns={columns}
              bordered
              showSerial={false}
              emptyText="No milestone predictions."
            />
          )}
        </>
      )}
    </>
  )
}
