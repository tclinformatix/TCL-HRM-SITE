'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React from 'react'
import { Badge, Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import TableView from '@/components/table/TableView'
import { useVarianceTableConfig } from '../hooks/useVarianceTableConfig'

const VarianceTab = ({
  schedule = {},
  asOf,
  setAsOf,
  varLoading,
  runVariance,
  variance,
  can = {},
}) => {
  const { columns, actions } = useVarianceTableConfig()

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
              <UniversalDatePicker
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
            <>
              <h6 className="fw-semibold mb-2 text-dark">Baseline & Variance List</h6>
              <TableView
                data={variance.variances || []}
                columns={columns}
                actions={actions}
                bordered
                showSerial={false}
                emptyText="No variance rows."
              />
            </>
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

