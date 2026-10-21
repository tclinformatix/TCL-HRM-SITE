'use client';

import React from 'react';
import { Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * The dynamic half of the bottom summary: what the totals are actually made of.
 *
 * Sits beneath the five headline tiles. Every row is derived from the records on screen
 * (see utils/summaryBreakdown.js), so with a location filter active this describes that
 * location — the tiles above and these rows always agree.
 *
 * Deduction families are listed in the order the waterfall applies them, which is also the
 * order the sheet's columns are in, so a figure here can be traced to a column by eye.
 */
export const PayrollSummaryBreakdown = ({ breakdown, formatCurrency, scopeLabel }) => {
    if (!breakdown) return null;

    const {
        earnings, earningsTotal, deductionGroups, deductionsTotal, afterIncomeTotal,
        carriedForward, carriedForwardTotal, totalIncome, netWages, employeeCount,
        unpaidDays = [], unpaidDaysTotal = 0,
    } = breakdown;

    // The per-family subtotals must add up to the record's own total_deductions. If they
    // do not, something was hand-edited into a blob the engine does not know about, and
    // saying so is more useful than quietly showing two numbers that disagree.
    const familySum = deductionGroups.reduce((sum, group) => sum + group.subtotal, 0);
    const reconciles = Math.abs(familySum - deductionsTotal) < 0.5;

    const Section = ({ title, icon, rows, total, totalLabel, variant }) => {
        if (!rows.length) return null;
        return (
            <div className="col-12 col-lg-6 col-xl-4 mb-3">
                <div className="border rounded h-100">
                    <div className={`px-3 py-2 border-bottom d-flex align-items-center gap-2 bg-${variant}-subtle`}>
                        <IconifyIcon icon={icon} width="16" height="16" className={`text-${variant}`} />
                        <span className="fw-semibold fs-12 text-body">{title}</span>
                    </div>
                    <table className="table table-sm mb-0 fs-12">
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.label}>
                                    <td className="ps-3 text-muted border-0">{row.label}</td>
                                    <td className="pe-3 text-end font-monospace border-0">
                                        {formatCurrency(row.amount)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr className="border-top">
                                <td className="ps-3 fw-semibold border-0">{totalLabel}</td>
                                <td className={`pe-3 text-end fw-bold font-monospace border-0 text-${variant}`}>
                                    {formatCurrency(total)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        );
    };

    return (
        <Card className="border shadow-sm mt-3">
            <CardBody className="p-3">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                    <div className="d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:pie-chart-2-broken" width="18" height="18" className="text-primary" />
                        <span className="fw-semibold fs-13">Breakdown</span>
                        <span className="text-muted fs-12">
                            {employeeCount} employee{employeeCount === 1 ? '' : 's'}
                            {scopeLabel ? ` · ${scopeLabel}` : ''}
                        </span>
                    </div>
                    {!reconciles && (
                        <span className="badge bg-warning-subtle text-warning fs-11">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" width="12" height="12" />
                            Family subtotals ({formatCurrency(familySum)}) differ from total deductions
                            ({formatCurrency(deductionsTotal)})
                        </span>
                    )}
                </div>

                <div className="row g-0 gx-3">
                    <Section
                        title="Earnings"
                        icon="solar:wallet-money-broken"
                        rows={earnings}
                        total={earningsTotal}
                        totalLabel="Total Earnings"
                        variant="success"
                    />

                    {/* Information only: these days were not paid, so they are not
                        deducted - Earnings already starts from the earned salary. */}
                    <Section
                        title="Unpaid Days (not deducted)"
                        icon="solar:info-circle-broken"
                        rows={unpaidDays}
                        total={unpaidDaysTotal}
                        totalLabel="Total Not Paid"
                        variant="secondary"
                    />

                    {deductionGroups.map((group) => (
                        <Section
                            key={group.family}
                            title={group.label}
                            icon="solar:minus-square-broken"
                            rows={group.rows}
                            total={group.subtotal}
                            totalLabel={`Total ${group.label}`}
                            variant="danger"
                        />
                    ))}

                    <Section
                        title="Carried Forward to Next Period"
                        icon="solar:clock-circle-broken"
                        rows={carriedForward}
                        total={carriedForwardTotal}
                        totalLabel="Total Carried Forward"
                        variant="warning"
                    />
                </div>

                <div className="d-flex flex-wrap gap-4 border-top pt-3 mt-1">
                    <div>
                        <div className="text-muted fs-11">Gross Salary</div>
                        <div className="fw-bold font-monospace fs-13">{formatCurrency(totalIncome)}</div>
                    </div>
                    <div>
                        <div className="text-muted fs-11">Total Deductions</div>
                        {/* After Total Income, which already has attendance removed —
                            so these three tie: Total Income − Total Deductions = Net
                            Wages. `deductionsTotal` is gross-based and belongs only to
                            the family reconciliation above. */}
                        <div className="fw-bold font-monospace fs-13 text-danger">
                            {formatCurrency(afterIncomeTotal)}
                        </div>
                    </div>
                    <div>
                        <div className="text-muted fs-11">Net Payable</div>
                        <div className="fw-bold font-monospace fs-13 text-success">
                            {formatCurrency(netWages)}
                        </div>
                    </div>
                </div>
            </CardBody>
        </Card>
    );
};

export default PayrollSummaryBreakdown;
