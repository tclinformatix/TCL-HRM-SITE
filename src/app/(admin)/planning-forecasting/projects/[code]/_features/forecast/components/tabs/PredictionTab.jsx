'use client'

import React, { useEffect } from 'react'
import { Row, Col, Spinner } from 'react-bootstrap'
import { useQuery } from '@tanstack/react-query'
import KpiStat from '@/components/planning/KpiStat'
import { forecastScheduleApi } from '../../utils/forecastApi'
import usePredictionTableConfig from '../../hooks/usePredictionTableConfig'
import { IconifyIcon, TableView, showToast, formatDate } from '@/core'

export default function PredictionTab({ scheduleId }) {
  const { columns } = usePredictionTableConfig()

  const { data: predData, isFetching: loading, error: loadError } = useQuery({
    queryKey: ['pf-forecast-prediction', scheduleId],
    queryFn: async () => {
      const [p, m] = await Promise.all([
        forecastScheduleApi.completionPrediction(scheduleId).catch(() => null),
        forecastScheduleApi.milestonePredictions(scheduleId).catch(() => null),
      ])
      return {
        pred: p,
        milestones: m?.predictions || [],
      }
    },
    enabled: Boolean(scheduleId),
    retry: false,
  })

  useEffect(() => {
    if (loadError) {
      showToast(loadError.message, 'danger')
    }
  }, [loadError])

  const pred = predData?.pred || null
  const milestones = predData?.milestones || []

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
