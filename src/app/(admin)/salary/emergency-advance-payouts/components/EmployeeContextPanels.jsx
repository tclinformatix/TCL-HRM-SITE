'use client';

import { Col, Row, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import { isSinglePeriod } from '@/components/payroll/advance/recoveryPlan';

const Line = ({ label, children }) => (
    <div className="d-flex justify-content-between gap-2 py-1 border-bottom border-secondary-subtle fs-13">
        <span className="text-muted">{label}</span>
        <span className="fw-medium text-body-emphasis text-end">{children ?? '—'}</span>
    </div>
);

const Panel = ({ icon, title, loading, empty, emptyText, children }) => (
    <div className="border rounded-3 p-3 h-100 bg-body-tertiary">
        <div className="d-flex align-items-center gap-2 mb-2">
            <IconifyIcon icon={icon} className="fs-18 text-primary" />
            <h6 className="mb-0 fw-semibold">{title}</h6>
        </div>
        {loading ? (
            <div className="d-flex align-items-center gap-2 text-muted fs-13 py-3">
                <Spinner size="sm" /> Loading...
            </div>
        ) : empty ? (
            <div className="text-muted fs-13 py-3 text-center">{emptyText}</div>
        ) : (
            children
        )}
    </div>
);

/**
 * The two side-by-side summaries shown once an employee is picked: what their last
 * salary disbursement was, and their last salary advance, plus any emergency records
 * still open for them. Either panel can be empty; they stack on phones.
 */
const EmployeeContextPanels = ({ context, loading }) => {
    const salary = context?.last_salary_disbursement;
    const advance = context?.last_salary_advance;
    const openRecords = context?.open_records || [];

    return (
        <>
            <Row className="g-3">
                <Col md={6}>
                    <Panel
                        icon="solar:wallet-money-broken"
                        title="Last Salary Disbursement"
                        loading={loading}
                        empty={!salary}
                        emptyText="No salary has been disbursed to this employee yet."
                    >
                        <Line label="Pay Period">{salary?.pay_period_name}</Line>
                        <Line label="Payroll Run">{salary?.payroll_run_name}</Line>
                        <Line label="Net Salary">{formatCurrency(salary?.net_salary)}</Line>
                        <Line label="Amount Paid">
                            <span className="text-success">{formatCurrency(salary?.amount_paid)}</span>
                        </Line>
                        <Line label="Payment">
                            <StatusBadge value={salary?.payment_status} />
                        </Line>
                        <Line label="Paid On">{formatDate(salary?.payment_date, '—')}</Line>
                        <Line label="Method">{salary?.payment_method}</Line>
                    </Panel>
                </Col>
                <Col md={6}>
                    <Panel
                        icon="solar:hand-money-broken"
                        title="Last Salary Advance"
                        loading={loading}
                        empty={!advance}
                        emptyText="This employee has never taken a salary advance."
                    >
                        <Line label="Amount">{formatCurrency(advance?.advance_amount)}</Line>
                        <Line label="Date">{formatDate(advance?.advance_date, '—')}</Line>
                        <Line label="Status">
                            <StatusBadge value={advance?.status} status_display={advance?.status_display} />
                        </Line>
                        <Line label="Recovery">
                            {advance
                                ? (isSinglePeriod(advance)
                                    ? `In full from ${advance.recovery_period_name || '—'}`
                                    : `${advance.recovery_installments} × ${formatCurrency(advance.installment_amount)} from ${advance.recovery_period_name || '—'}`)
                                : null}
                        </Line>
                        <Line label="Recovered">{formatCurrency(advance?.total_recovered)}</Line>
                        <Line label="Remaining">
                            <span className={Number(advance?.remaining_balance) > 0 ? 'text-danger' : ''}>
                                {formatCurrency(advance?.remaining_balance)}
                            </span>
                        </Line>
                    </Panel>
                </Col>
            </Row>
            {!loading && openRecords.length > 0 && (
                <div className="fs-13 text-muted mt-2">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                    Still open for this employee:{' '}
                    {openRecords.map((row) => `${row.pay_period_name} (${formatCurrency(row.amount)}, ${row.status_display.toLowerCase()})`).join(', ')}
                </div>
            )}
        </>
    );
};

export default EmployeeContextPanels;
