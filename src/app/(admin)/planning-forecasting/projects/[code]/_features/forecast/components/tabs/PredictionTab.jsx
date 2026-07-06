'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Row, Col, Spinner, Table, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import KpiStat from '@/components/planning/KpiStat'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { forecastScheduleApi } from '../../utils/forecastApi'

export default function PredictionTab({ scheduleId }) {
  const [pred, setPred] = useState(null)
  const [milestones, setMilestones] = useState([])
  const [loading, setLoading] = useState(false)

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
            <Col md={4}><KpiStat label="Forecasted End" value={pred?.forecasted_end_date ? formatDate(pred.forecasted_end_date) : '—'} icon="solar:calendar-broken" variant="primary" /></Col>
            <Col md={4}><KpiStat label="SPI Method" value={pred?.method || '—'} icon="solar:test-tube-broken" variant="info" /></Col>
            <Col md={4}><KpiStat label="Confidence" value={pred?.confidence != null ? pred.confidence : '—'} icon="solar:shield-check-broken" variant="success" /></Col>
          </Row>
          <h6 className="fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:flag-broken" className="text-primary" />Milestone slip predictions</h6>
          {milestones.length === 0 ? <span className="text-muted small">No milestone predictions.</span> : (
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                  <th>Milestone</th>
                  <th className="text-center">Target</th>
                  <th className="text-center">Predicted</th>
                  <th className="text-center">Slip (d)</th>
                  <th className="text-center">Risk</th>
                </tr>
              </thead>
              <tbody>
                {milestones.map((m) => (
                  <tr key={m.id}>
                    <td>{m.milestone_name || m.milestone}</td>
                    <td className="small text-center">{m.target_date ? formatDate(m.target_date) : '—'}</td>
                    <td className="small text-center">{m.predicted_date ? formatDate(m.predicted_date) : '—'}</td>
                    <td className="text-center"><span className={Number(m.slip_days) > 0 ? 'text-danger fw-semibold' : 'text-success'}>{m.slip_days ?? 0}</span></td>
                    <td className="text-center"><Badge bg={m.risk_level === 'high' ? 'danger' : m.risk_level === 'medium' ? 'warning' : 'secondary'} className="text-capitalize">{m.risk_level || '—'}</Badge></td>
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
