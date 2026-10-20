'use client';

import React from 'react';
import { Table, Card, CardBody, CardHeader } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';

/**
 * Premium ERP Payroll Breakdown & Financial Settlement View
 * 
 * Symmetrical, side-by-side financial statement ledger ensuring perfect row alignment,
 * locked baseline footers, high-contrast typography, and dedicated Carried-Forward card.
 */
export const PayrollBreakdownView = ({
    breakdown = {},
    payrollRunName,
    payPeriodName,
    amount,
    title = 'Approved Payroll Snapshot & Breakdown',
    // A forecast rather than a calculated record: there is no payment to report, so the
    // header says "Estimate" instead of Paid/Unpaid.
    projected = false,
}) => {
    if (!breakdown || Object.keys(breakdown).length === 0) {
        return (
            <Card className="border rounded-3 shadow-none mb-3">
                <CardBody className="p-4 text-center">
                    <p className="text-muted fs-13 mb-0">No approved payroll snapshot available for this request.</p>
                </CardBody>
            </Card>
        );
    }

    const sections = Array.isArray(breakdown.sections) ? breakdown.sections : [];
    const totals = breakdown.totals || {};
    const payment = breakdown.payment || {};

    const getSection = (key) => sections.find((s) => s.key === key) || {};

    const grossSalarySec = getSection('gross_salary');
    const benefitsSec = getSection('benefits');
    const grossPaySec = getSection('gross_pay');
    const attendanceSec = getSection('attendance_deduction');
    const otherDeductionsSec = getSection('other_deductions');
    const netWageSec = getSection('net_wage');
    const outstandingSec = getSection('outstanding_this_month');
    // What was already owed when the period opened. Distinct from the section above:
    // that one is what this period could not collect and is handing forward.
    const arrearsOwedSec = getSection('arrears_owed');

    // Values with robust fallback
    const grossSalary = Number(grossSalarySec.amount ?? totals.gross_salary ?? breakdown.base_salary ?? 0);
    const totalAllowance = Number(benefitsSec.total ?? totals.total_allowance ?? 0);
    const grossPay = Number(grossPaySec.amount ?? totals.gross_pay ?? (grossSalary + totalAllowance));
    const attendanceDeduction = Number(attendanceSec.total ?? totals.total_attendance_deduction ?? 0);
    const otherDeductionsTotal = Number(otherDeductionsSec.total ?? totals.total_deduction ?? totals.recorded_total_deductions ?? 0);
    const totalDeductions = attendanceDeduction + otherDeductionsTotal;
    const netWage = Number(netWageSec.amount ?? totals.net_wage ?? totals.recorded_net_salary ?? 0);
    const totalOutstanding = Number(outstandingSec.total ?? totals.total_outstanding_this_month ?? 0);
    const totalArrearsOwed = Number(arrearsOwedSec.total ?? 0);

    const benefitItems = Array.isArray(benefitsSec.items) ? benefitsSec.items : [];
    const attendanceItems = Array.isArray(attendanceSec.items) ? attendanceSec.items : [];
    const otherDeductionItems = Array.isArray(otherDeductionsSec.items) ? otherDeductionsSec.items : [];
    const outstandingItems = Array.isArray(outstandingSec.items) ? outstandingSec.items : [];
    const arrearsOwedItems = Array.isArray(arrearsOwedSec.items) ? arrearsOwedSec.items : [];

    const isPaid = payment.is_paid !== undefined ? payment.is_paid : Boolean(breakdown.is_paid);
    const paymentDate = payment.payment_date ?? breakdown.payment_date;

    const numStyle = { fontVariantNumeric: 'tabular-nums' };

    // ── Build Structured Earnings Rows ──
    // Earned pay: Gross Pay is built from the salary the attendance earned (daily rate x
    // paid days), so the earnings start there. The days not paid are listed for
    // information - they were never earned, so they are not deducted anywhere.
    const earnedBasis = totals.salary_basis === 'EARNED';
    const unpaidItems = earnedBasis && Array.isArray(getSection('unpaid_attendance').items)
        ? getSection('unpaid_attendance').items : [];
    const earningsRows = earnedBasis ? [
        {
            label: 'Earned Salary',
            subtext: `Daily rate x paid days, of a ${grossSalary.toLocaleString()} monthly salary`,
            amount: Number(totals.earned_salary ?? 0),
            isTotal: false,
        },
        ...unpaidItems.map((item) => ({
            label: `${item.label || item.key} (not paid)`,
            subtext: 'For information - not deducted',
            amount: item.amount,
            isTotal: false,
            informational: true,
        })),
    ] : [
        {
            label: 'Contractual Base Salary',
            subtext: 'Standard monthly base wage',
            amount: grossSalary,
            isTotal: false,
        },
    ];

    if (benefitItems.length > 0) {
        benefitItems.forEach((item) => {
            earningsRows.push({
                label: item.label || item.key,
                subtext: 'Allowance / benefit',
                amount: item.amount,
                isTotal: false,
            });
        });
    } else {
        earningsRows.push({
            label: 'Allowances & Benefits',
            subtext: 'Housing, transport, overtime, perks',
            amount: totalAllowance,
            isTotal: false,
        });
    }

    // ── Build Structured Deductions Rows ──
    const deductionRows = [];

    if (attendanceItems.length > 0) {
        attendanceItems.forEach((item) => {
            deductionRows.push({
                label: item.label || item.key,
                subtext: 'Attendance penalty',
                amount: item.amount,
                isTotal: false,
            });
        });
    } else {
        deductionRows.push({
            label: 'Attendance Deductions',
            subtext: 'Absence, late arrival, half-day cuts',
            amount: attendanceDeduction,
            isTotal: false,
        });
    }

    if (otherDeductionItems.length > 0) {
        otherDeductionItems.forEach((item) => {
            deductionRows.push({
                label: item.label || item.key,
                tag: item.group,
                subtext: item.family ? item.family.replace(/_/g, ' ') : 'Statutory & recovery',
                amount: item.amount,
                isTotal: false,
            });
        });
    } else {
        deductionRows.push({
            label: 'Other Deductions',
            subtext: 'Tax, loan recovery, advances',
            amount: 0,
            isTotal: false,
        });
    }

    const maxRows = Math.max(earningsRows.length, deductionRows.length);

    return (
        <div className="d-flex flex-column gap-3 mb-3">
            {/* ========================================================================= */}
            {/* CARD 1: UNIFIED SYMMETRICAL EARNINGS & DEDUCTIONS LEDGER                  */}
            {/* ========================================================================= */}
            <Card className="border shadow-sm rounded-3 overflow-hidden mb-0">
                {/* Statement Header */}
                <CardHeader className="border-bottom px-3 py-3">
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                        <div>
                            <div className="d-flex align-items-center gap-2 mb-1">
                                <h6 className="mb-0 fw-bold text-body-emphasis fs-14">{title}</h6>
                            </div>
                            <div className="text-muted fs-12">
                                {payPeriodName ? `${payPeriodName} Pay Period` : 'Payroll Period'}
                                {payrollRunName && ` • Run: ${payrollRunName}`}
                            </div>
                        </div>

                        {/* Status Badges */}
                        <div className="d-flex align-items-center gap-3 flex-wrap">
                            {projected ? (
                                <span className="badge bg-info-subtle text-info border border-info-subtle fs-12 fw-semibold px-2 py-1">
                                    Estimate
                                </span>
                            ) : (
                            <div className="d-flex align-items-center gap-2">
                                <span className="text-muted fs-12 fw-medium">Payment Status:</span>
                                <StatusBadge
                                    value={isPaid ? 'paid' : 'to_be_paid'}
                                    status_display={isPaid ? 'Paid' : 'Unpaid'}
                                    className="px-2 py-1"
                                />
                            </div>
                            )}
                            {!projected && paymentDate && (
                                <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle fs-12 fw-normal px-2.5 py-1.5">
                                    Disbursed: {formatDate(paymentDate)}
                                </span>
                            )}
                        </div>
                    </div>
                </CardHeader>

                {/* Main Unified Symmetrical Table */}
                <div className="table-responsive">
                    <Table className="mb-0 align-middle fs-13 border-0">
                        {/* 1. Category Headers */}
                        <thead>
                            <tr className="border-bottom">
                                <th colSpan={2} className="px-3 py-2.5 bg-success bg-opacity-10">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <span className="fs-12 fw-bold text-success text-uppercase tracking-wide">
                                            Earnings & Additions
                                        </span>
                                        <span className="badge bg-success-subtle text-success border border-success-subtle fs-12 fw-bold px-2.5 py-1 text-nowrap" style={numStyle}>
                                            {formatCurrency(grossPay)}
                                        </span>
                                    </div>
                                </th>
                                <th colSpan={2} className="px-3 py-2.5 bg-danger bg-opacity-10">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <span className="fs-12 fw-bold text-danger text-uppercase tracking-wide">
                                            Deductions & Recoveries
                                        </span>
                                        <span className="badge bg-danger-subtle text-danger border border-danger-subtle fs-12 fw-bold px-2.5 py-1 text-nowrap" style={numStyle}>
                                            {formatCurrency(totalDeductions)}
                                        </span>
                                    </div>
                                </th>
                            </tr>
                            <tr className="border-bottom bg-body-tertiary">
                                <th className="ps-3 pe-3 py-2 text-muted fw-semibold fs-12">Earning Head</th>
                                <th className="text-end pe-3 py-2 text-muted fw-semibold fs-12 text-nowrap" style={{ width: '160px' }}>Amount</th>
                                <th className="ps-3 pe-3 py-2 text-muted fw-semibold fs-12">Deduction Head</th>
                                <th className="text-end pe-3 py-2 text-muted fw-semibold fs-12 text-nowrap" style={{ width: '160px' }}>Amount</th>
                            </tr>
                        </thead>

                        {/* 2. Symmetrical Body Rows */}
                        <tbody>
                            {Array.from({ length: maxRows }).map((_, idx) => {
                                const earn = earningsRows[idx];
                                const ded = deductionRows[idx];

                                return (
                                    <tr key={idx} className="border-bottom">
                                        {/* EARNINGS SIDE */}
                                        {earn ? (
                                            <>
                                                <td className="ps-3 pe-3 py-2.5">
                                                    <div className="fw-semibold text-body-emphasis">{earn.label}</div>
                                                    {earn.subtext && (
                                                        <div className="text-muted fs-11 mt-0.5">{earn.subtext}</div>
                                                    )}
                                                </td>
                                                <td className={`text-end pe-3 py-2.5 text-nowrap ${earn.informational ? 'text-muted fst-italic' : 'fw-bold text-body-emphasis'}`} style={numStyle}>
                                                    {earn.informational ? `(${formatCurrency(earn.amount)})` : formatCurrency(earn.amount)}
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="ps-3 pe-3 py-2.5 text-muted fst-italic fs-12">—</td>
                                                <td className="text-end pe-3 py-2.5 text-muted">—</td>
                                            </>
                                        )}

                                        {/* DEDUCTIONS SIDE */}
                                        {ded ? (
                                            <>
                                                <td className="ps-3 pe-3 py-2.5">
                                                    <div className="d-flex align-items-center gap-2">
                                                        <span className="fw-semibold text-body-emphasis">{ded.label}</span>
                                                        {ded.tag && (
                                                            <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle fs-11 px-2 py-0.5">
                                                                {ded.tag}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {ded.subtext && (
                                                        <div className="text-muted fs-11 mt-0.5">{ded.subtext}</div>
                                                    )}
                                                </td>
                                                <td className={`text-end pe-3 py-2.5 fw-bold text-nowrap ${ded.amount > 0 ? 'text-danger' : 'text-body-emphasis'}`} style={numStyle}>
                                                    {formatCurrency(ded.amount)}
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="ps-3 pe-3 py-2.5 text-muted fst-italic fs-12">—</td>
                                                <td className="text-end pe-3 py-2.5 text-muted">—</td>
                                            </>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>

                        {/* 3. Symmetrical Locked Baseline Footers */}
                        <tfoot>
                            <tr className="bg-body-tertiary">
                                <td className="ps-3 pe-3 py-3 fw-bold text-body-emphasis text-uppercase fs-12">
                                    Total Gross Pay
                                </td>
                                <td className="text-end pe-3 py-3 fw-bold text-success fs-14 text-nowrap" style={numStyle}>
                                    {formatCurrency(grossPay)}
                                </td>
                                <td className="ps-3 pe-3 py-3 fw-bold text-body-emphasis text-uppercase fs-12">
                                    Total Deductions
                                </td>
                                <td className="text-end pe-3 py-3 fw-bold text-danger fs-14 text-nowrap" style={numStyle}>
                                    {formatCurrency(totalDeductions)}
                                </td>
                            </tr>
                        </tfoot>
                    </Table>
                </div>

                {/* ── Settlement & Financial Summary Footer ── */}
                <div className="px-4 py-3 bg-body-tertiary border-top">
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                        {/* Left Side: Financial Summary Metrics */}
                        <div className="d-flex align-items-center gap-4 flex-wrap">
                            <div>
                                <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">Total Gross Pay</span>
                                <span className="fs-15 fw-bold text-body-emphasis" style={numStyle}>{formatCurrency(grossPay)}</span>
                            </div>
                            <div className="vr d-none d-sm-block opacity-25" style={{ height: '30px' }}></div>
                            <div>
                                <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">Total Deductions</span>
                                <span className="fs-15 fw-bold text-danger" style={numStyle}>{formatCurrency(totalDeductions)}</span>
                            </div>
                            {amount !== undefined && Number(amount) > 0 && (
                                <>
                                    <div className="vr d-none d-sm-block opacity-25" style={{ height: '30px' }}></div>
                                    <div>
                                        <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">Requested Early Payout</span>
                                        <span className="fs-15 fw-bold text-body-emphasis" style={numStyle}>{formatCurrency(amount)}</span>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Right Side: Net Payable Take-Home */}
                        <div className="text-sm-end">
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">Net Payable Salary</span>
                            <span className="fs-18 fw-bold text-success" style={numStyle}>{formatCurrency(netWage)}</span>
                        </div>
                    </div>
                </div>
            </Card>

            {/* ========================================================================= */}
            {/* CARD 2: ARREARS OWED COMING IN                                             */}
            {/* ========================================================================= */}
            {arrearsOwedItems.length > 0 && (
                <Card className="border shadow-sm rounded-3 overflow-hidden mb-3">
                    <CardHeader className="border-bottom px-3 py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div>
                            <h6 className="mb-0 fw-bold text-body-emphasis fs-13 text-uppercase">
                                Outstanding Brought Forward
                            </h6>
                            <div className="text-muted fs-12 mt-0.5">
                                {arrearsOwedSec.description || 'Shortfalls from earlier periods that were still owed when this one began.'}
                            </div>
                        </div>

                        <span className="badge fs-12 px-3 py-1.5 bg-danger-subtle text-danger border border-danger-subtle fw-bold" style={numStyle}>
                            Total Owed: {formatCurrency(totalArrearsOwed)}
                        </span>
                    </CardHeader>

                    <CardBody className="p-3">
                        <Table responsive hover size="sm" className="mb-0 align-middle fs-13 border rounded">
                            <thead className="bg-body-tertiary">
                                <tr>
                                    <th className="ps-3 pe-3 py-2.5 text-muted fw-semibold" style={{ width: '40px' }}>#</th>
                                    <th className="py-2.5 text-muted fw-semibold">Owed From Earlier Periods</th>
                                    <th className="text-end pe-3 py-2.5 text-muted fw-semibold" style={{ width: '180px' }}>Amount Owed</th>
                                </tr>
                            </thead>
                            <tbody>
                                {arrearsOwedItems.map((item, idx) => (
                                    <tr key={idx}>
                                        <td className="ps-3 text-muted">{idx + 1}</td>
                                        <td className="fw-semibold text-body-emphasis">{item.label || item.key}</td>
                                        <td className="text-end pe-3 text-danger fw-bold" style={numStyle}>
                                            {formatCurrency(item.amount)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </CardBody>
                </Card>
            )}

            {/* ========================================================================= */}
            {/* CARD 3: OUTSTANDING SHORTFALLS (DEDICATED SECTION)                         */}
            {/* ========================================================================= */}
            <Card className="border shadow-sm rounded-3 overflow-hidden mb-0">
                <CardHeader className="border-bottom px-3 py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div>
                        <h6 className="mb-0 fw-bold text-body-emphasis fs-13 text-uppercase">
                            Outstanding Deductions (Carried Forward)
                        </h6>
                        <div className="text-muted fs-12 mt-0.5">
                            {outstandingSec.description || "Deductions that could not be fully recovered from this month's salary."}
                        </div>
                    </div>

                    <span className={`badge fs-12 px-3 py-1.5 ${totalOutstanding > 0 ? 'bg-warning-subtle text-warning border border-warning-subtle fw-bold' : 'bg-secondary-subtle text-secondary border border-secondary-subtle fw-normal'}`} style={numStyle}>
                        Total Shortfall: {formatCurrency(totalOutstanding)}
                    </span>
                </CardHeader>

                <CardBody className="p-3">
                    {outstandingItems.length > 0 ? (
                        <Table responsive hover size="sm" className="mb-0 align-middle fs-13 border rounded">
                            <thead className="bg-body-tertiary">
                                <tr>
                                    <th className="ps-3 pe-3 py-2.5 text-muted fw-semibold" style={{ width: '40px' }}>#</th>
                                    <th className="py-2.5 text-muted fw-semibold">Uncollected Deduction</th>
                                    <th className="py-2.5 text-muted fw-semibold">Category</th>
                                    <th className="text-end pe-3 py-2.5 text-muted fw-semibold" style={{ width: '180px' }}>Carried Forward Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {outstandingItems.map((item, idx) => (
                                    <tr key={idx}>
                                        <td className="ps-3 text-muted">{idx + 1}</td>
                                        <td className="fw-semibold text-body-emphasis">{item.label || item.key}</td>
                                        <td>
                                            <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle fs-11 px-2 py-0.5">
                                                {item.group || 'Shortfall'}
                                            </span>
                                        </td>
                                        <td className="text-end pe-3 text-warning fw-bold" style={numStyle}>
                                            {formatCurrency(item.amount || item.carried_forward)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    ) : (
                        <div className="d-flex align-items-center justify-content-between p-3 rounded-2 bg-body-tertiary border text-muted fs-12">
                            <span>All deductions were fully recovered from this period's earnings.</span>
                            <span className="badge bg-success-subtle text-success border border-success-subtle fs-11 fw-semibold px-2.5 py-1.5">
                                ✓ No Balance Carried Forward
                            </span>
                        </div>
                    )}
                </CardBody>
            </Card>
        </div>
    );
};

export default PayrollBreakdownView;



