'use client';

import React from 'react';
import { Row, Col, Card, CardBody } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

/**
 * Top KPI Metric Cards for Bonus Record Details Page.
 *
 * @param {object} props
 * @param {object} props.details - Bonus record details payload
 */
export default function BonusRecordKpiCards({ details }) {
  if (!details) return null;

  return (
    <Row className="g-3 mb-3">
      {/* 1. Bonus Amount */}
      <Col xs={12} sm={6} lg={3}>
        <Card className="border shadow-none h-100">
          <CardBody className="p-3">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-12 fw-medium text-uppercase d-block mb-1">
                  Bonus Amount
                </span>
                <h4 className="mb-0 text-dark fw-bold font-monospace">
                  {formatCurrency(details?.bonus_amount)}
                </h4>
              </div>
              <div className="avatar-sm rounded-circle bg-success-subtle text-success d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:wallet-money-broken" className="fs-20" />
              </div>
            </div>
          </CardBody>
        </Card>
      </Col>

      {/* 2. Calculated Amount */}
      <Col xs={12} sm={6} lg={3}>
        <Card className="border shadow-none h-100">
          <CardBody className="p-3">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-12 fw-medium text-uppercase d-block mb-1">
                  Calculated Amount
                </span>
                <h4 className="mb-0 text-dark fw-bold font-monospace">
                  {formatCurrency(details?.calculated_amount)}
                </h4>
              </div>
              <div className="avatar-sm rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:calculator-minimalistic-broken" className="fs-20" />
              </div>
            </div>
          </CardBody>
        </Card>
      </Col>

      {/* 3. Record Status */}
      <Col xs={12} sm={6} lg={3}>
        <Card className="border shadow-none h-100">
          <CardBody className="p-3">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-12 fw-medium text-uppercase d-block mb-1">
                  Record Status
                </span>
                <div className="mt-1">
                  <StatusBadge
                    value={details?.status}
                    status_display={details?.status_display}
                  />
                </div>
              </div>
              <div className="avatar-sm rounded-circle bg-info-subtle text-info d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:shield-check-broken" className="fs-20" />
              </div>
            </div>
          </CardBody>
        </Card>
      </Col>

      {/* 4. Effective Bonus Date */}
      <Col xs={12} sm={6} lg={3}>
        <Card className="border shadow-none h-100">
          <CardBody className="p-3">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-12 fw-medium text-uppercase d-block mb-1">
                  Effective Bonus Date
                </span>
                <h5 className="mb-0 text-dark fw-bold font-monospace">
                  {formatDateText(details?.bonus_date)}
                </h5>
              </div>
              <div className="avatar-sm rounded-circle bg-warning-subtle text-warning d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:calendar-date-broken" className="fs-20" />
              </div>
            </div>
          </CardBody>
        </Card>
      </Col>
    </Row>
  );
}
