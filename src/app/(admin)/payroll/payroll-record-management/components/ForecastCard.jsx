'use client';

import React, { useState } from 'react';
import { Card, CardBody, Collapse, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppBadge, AppButton, IconifyIcon } from '@/core';
import { PayrollBreakdownView } from '@/components/payroll/PayrollBreakdownView';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from '../config/module.config';
import { payrollRecordApi } from '../utils/payrollRecordApi';
import { taka } from '../utils/recordFormat';

/** The server words some of these to the employee, so this page says them to HR instead. */
const NOTHING_TO_ESTIMATE = {
  EARLY_PAYOUT: 'Payroll for this period is approved, so the actual figure is in the history below.',
  BLOCKED: 'This period’s salary is already settled or on hold, so there is nothing to estimate.',
  NO_PERIOD: 'No pay period covers today, so there is nothing to estimate.',
  NO_SETTINGS: 'Payroll is not set up for this company yet.',
  NO_STRUCTURE: 'This employee has no salary structure for the current period.',
  ERROR: 'Payroll could not calculate an estimate for this employee.',
};

const NOTE_OVERRIDES = {
  IN_CALCULATED_RUN:
    'Payroll is already calculated for this period. This estimate uses today’s data, so it can differ from the record below.',
};

const noteText = (note) => NOTE_OVERRIDES[note.code] || note.message;

/**
 * What the current period would pay this employee if it were calculated today.
 *
 * An estimate only: it is never a record, and never part of the totals or the downloads.
 */
export default function ForecastCard({ companyId, employeeId }) {
  const [open, setOpen] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: [PAYROLL_RECORD_MANAGEMENT_CONFIG.queryKey, 'forecast', companyId, employeeId],
    queryFn: () => payrollRecordApi.forecast({ companyId, employeeId }),
    enabled: Boolean(companyId && employeeId),
    staleTime: 60 * 1000,
    retry: false,
  });

  const notes = data ? [...(data.warnings || []), ...(data.assumptions || [])] : [];

  return (
    <Card className="border mb-3" data-testid="forecast-card" style={{ borderStyle: 'dashed' }}>
      <CardBody className="py-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:graph-up-broken" className="fs-18 text-info" />
              <span className="fw-semibold">
                Current period{data?.pay_period?.name ? `: ${data.pay_period.name}` : ''}
              </span>
              <AppBadge variant="info" size="sm">
                Estimate
              </AppBadge>
            </div>
            {isLoading && (
              <div className="text-muted fs-13 mt-1">
                <Spinner size="sm" animation="border" className="me-2" />
                Working out the estimate...
              </div>
            )}
            {error && (
              <div className="text-muted fs-13 mt-1">
                {error.status === 404
                  ? 'No estimate: this employee is not currently paid under a location you can see.'
                  : 'The estimate could not be loaded. The history below is not affected.'}
              </div>
            )}
            {data && !data.has_forecast && (
              <div className="text-muted fs-13 mt-1">
                {NOTHING_TO_ESTIMATE[data.scenario] || NOTHING_TO_ESTIMATE.ERROR}
              </div>
            )}
          </div>

          {data?.has_forecast && (
            <div className="d-flex flex-wrap align-items-center gap-3">
              <div>
                <small className="text-muted d-block">Gross pay</small>
                <span className="font-monospace">{taka(data.gross_pay)}</span>
              </div>
              <div>
                <small className="text-muted d-block">Deductions</small>
                <span className="font-monospace text-danger">{taka(data.total_deductions)}</span>
              </div>
              <div>
                <small className="text-muted d-block">Estimated net pay</small>
                <span className="font-monospace fw-bold fs-16">{taka(data.net)}</span>
              </div>
              <AppButton
                variant="outline-secondary"
                size="sm"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
              >
                {open ? 'Hide breakdown' : 'Show breakdown'}
              </AppButton>
            </div>
          )}
        </div>

        {data?.has_forecast && notes.length > 0 && (
          <ul className="text-muted fs-13 mb-0 mt-2 ps-3">
            {notes.map((note, index) => (
              <li key={`${note.code}-${index}`}>{noteText(note)}</li>
            ))}
          </ul>
        )}

        {data?.has_forecast && (
          <Collapse in={open} mountOnEnter>
            <div className="pt-3">
              <PayrollBreakdownView
                breakdown={data.breakdown}
                payPeriodName={data.pay_period?.name}
                title="Estimated pay"
                projected
              />
            </div>
          </Collapse>
        )}
      </CardBody>
    </Card>
  );
}
