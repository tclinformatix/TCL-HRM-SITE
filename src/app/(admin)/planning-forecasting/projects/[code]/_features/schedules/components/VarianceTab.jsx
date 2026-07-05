'use client'

import React from 'react'
import { Badge, Col, Form, Row, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'

const VarianceTab = ({
  schedule = {},
  asOf,
  setAsOf,
  varLoading,
  runVariance,
  variance,
  can = {},
}) => {
  return (
    <>
      {schedule.status === 'draft' ? (
        <InfoAlert variant="info" className="mb-0">
          Baseline the schedule to enable variance tracking.
        </InfoAlert>
      ) : (
        <>
          <Row className="g-2 align-items-end mb-3">
            <Col xs="auto">
              <Form.Label className="mb-1 small">As of</Form.Label>
              <Form.Control
                size="sm"
                type="date"
                value={asOf}
                onChange={(e) => setAsOf(e.target.value)}
              />
            </Col>
            {can.view && (
              <Col xs="auto">
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:play-broken"
                  loading={varLoading}
                  onClick={() => runVariance(false)}
                >
                  Compute
                </AppButton>
              </Col>
            )}
            {can.view && (
              <Col xs="auto">
                <AppButton
                  variant="soft-success"
                  size="sm"
                  icon="solar:diskette-broken"
                  loading={varLoading}
                  disabled={!variance}
                  onClick={() => runVariance(true)}
                >
                  Persist
                </AppButton>
              </Col>
            )}
            {variance && (
              <Col xs="auto">
                <Badge bg={variance.worst_finish_slip_days > 0 ? 'danger' : 'success'}>
                  Worst slip: {variance.worst_finish_slip_days ?? 0}d
                </Badge>
              </Col>
            )}
          </Row>
          {variance ? (
            (variance.variances || []).length === 0 ? (
              <span className="text-muted small">No variance rows.</span>
            ) : (
              <Table responsive bordered hover className="align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                    <th>Task</th>
                    <th>Finish Var (d)</th>
                    <th>Start Var (d)</th>
                    <th>Dur Var (d)</th>
                    <th>Progress Var</th>
                  </tr>
                </thead>
                <tbody>
                  {variance.variances.map((v) => (
                    <tr key={v.id || v.task}>
                      <td>{v.task_name}</td>
                      <td>
                        <span
                          className={`fw-semibold ${
                            v.finish_variance_days > 0
                              ? 'text-danger'
                              : v.finish_variance_days < 0
                                ? 'text-success'
                                : ''
                          }`}
                        >
                          {v.finish_variance_days ?? 0}
                        </span>
                      </td>
                      <td>{v.start_variance_days ?? 0}</td>
                      <td>{v.duration_variance_days ?? 0}</td>
                      <td>{v.progress_variance ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )
          ) : (
            <span className="text-muted small">
              Pick an as-of date and Compute to see plan-vs-baseline variance.
            </span>
          )}
        </>
      )}
    </>
  )
}

export default VarianceTab
