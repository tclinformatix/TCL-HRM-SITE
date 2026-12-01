'use client';

import React from 'react';
import { Row } from 'react-bootstrap';
import { AppModal, DetailsField, AppBadge, IconifyIcon, formatDateText } from '@/core';

/**
 * Archetype B Modal Quick View for a recorded Loan Repayment.
 */
export default function LoanRepaymentDetailsModal({
  show,
  onHide,
  repayment = null,
  payPeriodName = '—',
  guideId,
}) {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Repayment Details"
      size="lg"
      showFooter
      showSubmit={false}
      cancelLabel="Close"
      guideId={guideId}
    >
      {repayment && (
        <Row className="g-3">
          <DetailsField
            label="Employee"
            xl={6}
            lg={6}
            value={repayment.employee_full_name}
          >
            <div>
              <div className="fw-semibold fs-13 text-body-emphasis">
                {repayment.employee_full_name || repayment.employee_id || '—'}
              </div>
              <small className="text-muted fs-12">
                {repayment.employee_id}
                {repayment.employee_designation ? ` · ${repayment.employee_designation}` : ''}
              </small>
            </div>
          </DetailsField>

          <DetailsField
            label="Loan Type"
            xl={6}
            lg={6}
            value={repayment.loan_type_name}
          />

          <DetailsField
            label="Pay Period"
            xl={6}
            lg={6}
            value={payPeriodName}
          />

          <DetailsField
            label="Repayment Date"
            xl={6}
            lg={6}
            value={repayment.repayment_date}
            type="date"
          />

          <DetailsField
            label="Amount Paid (Final Payment)"
            xl={6}
            lg={6}
            value={repayment.amount_paid}
            type="currency"
          />

          <DetailsField
            label="Original Loan Amount"
            xl={6}
            lg={6}
            value={repayment.principal_amount}
            type="currency"
          />

          <DetailsField label="Loan Status" xl={6} lg={6}>
            <AppBadge variant="success" size="sm">
              <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
              Fully Paid &amp; Closed
            </AppBadge>
          </DetailsField>

          {repayment.remarks && (
            <DetailsField
              label="Remarks"
              xl={12}
              lg={12}
              sm={12}
              value={repayment.remarks}
              type="textBlock"
            />
          )}

          <DetailsField
            label="Created At"
            xl={6}
            lg={6}
            value={repayment.created_at ? formatDateText(repayment.created_at, true) : undefined}
          />

          <DetailsField
            label="Updated At"
            xl={6}
            lg={6}
            value={repayment.updated_at ? formatDateText(repayment.updated_at, true) : undefined}
          />
        </Row>
      )}
    </AppModal>
  );
}
