'use client';

import React, { Fragment, useMemo, useState } from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import KpiTile from '@/components/ui/KpiTile';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import { carriedToNextPeriod } from '../utils/deductionOrder';

const num = (value) => parseFloat(value) || 0;

// A component blob ({ name: amount }) as rows, dropping the zeros the engine pads with.
const blobRows = (blob) => Object.entries(blob || {}).filter(([, amount]) => num(amount) !== 0);

const BreakdownList = ({ title, rows, total, totalLabel, variant }) => (
    <div className="mb-3">
        <div className={`fw-semibold fs-12 text-uppercase text-${variant} mb-1`} style={{ letterSpacing: '0.05em' }}>
            {title}
        </div>
        <table className="table table-sm mb-0 fs-13">
            <tbody>
                {rows.length === 0 && (
                    <tr><td className="text-muted">None</td><td /></tr>
                )}
                {rows.map(([label, amount]) => (
                    <tr key={label}>
                        <td className="text-body-secondary">{label}</td>
                        <td className="text-end font-monospace">{formatCurrency(num(amount))}</td>
                    </tr>
                ))}
                {totalLabel && (
                    <tr className="fw-semibold">
                        <td>{totalLabel}</td>
                        <td className="text-end font-monospace">{formatCurrency(num(total))}</td>
                    </tr>
                )}
            </tbody>
        </table>
    </div>
);

/** One employee's pay, laid out the way the record sheet groups it. */
const RecordBreakdown = ({ record }) => {
    const earned = record.salary_basis === 'EARNED';
    const earnings = [
        // Earned pay: the salary the attendance earned, which is what Gross is built from.
        [earned ? 'Base Salary (earned)' : 'Base Salary',
            earned ? record.earned_base_salary : record.base_salary],
        ...blobRows(record.allowances),
        ...blobRows(record.overtime),
        ...blobRows(record.bonuses),
    ];
    const deductions = [
        ...blobRows(record.attendance_deductions),
        ...blobRows(record.regular_deductions),
        ...blobRows(record.tax_deductions),
        ...blobRows(record.loan_deductions),
        ...blobRows(record.advance_deductions),
        // Arrears from earlier periods collected out of this one.
        ...blobRows(record.outstanding_deductions),
    ];
    const carried = blobRows(carriedToNextPeriod(record));
    // Not paid, so not deducted - shown so the gap between salary and earnings is explained.
    const unpaid = blobRows(record.unpaid_attendance);
    const attendance = [
        ['Working Days', record.total_working_days],
        ['Present', record.days_present],
        ['Absent', record.days_absent],
        ['Late', record.days_late],
        ['On Leave', record.days_on_leave],
        ['Unpaid Days', record.unpaid_days],
        ['Holidays', record.total_holidays],
    ].filter(([, value]) => value !== undefined && value !== null);

    return (
        <Row className="g-3 p-2">
            <Col md={4}>
                <BreakdownList title="Earnings" variant="success" rows={earnings}
                    totalLabel="Gross Salary" total={record.gross_salary} />
            </Col>
            <Col md={4}>
                <BreakdownList title="Deductions" variant="danger" rows={deductions}
                    totalLabel="Total Deductions" total={record.total_deductions} />
                <div className="d-flex justify-content-between fw-bold fs-14 border-top pt-2">
                    <span>Net Salary</span>
                    <span className="font-monospace">{formatCurrency(num(record.net_salary))}</span>
                </div>
            </Col>
            <Col md={4}>
                <BreakdownList title="Carried to Next Period" variant="warning" rows={carried} />
                {unpaid.length > 0 && (
                    <BreakdownList title="Unpaid Days (not deducted)" variant="secondary" rows={unpaid} />
                )}
                <div className="fw-semibold fs-12 text-uppercase text-info mb-1" style={{ letterSpacing: '0.05em' }}>
                    Attendance
                </div>
                <div className="d-flex flex-wrap gap-2">
                    {attendance.map(([label, value]) => (
                        <span key={label} className="badge bg-body-secondary text-body border fs-11 fw-normal">
                            {label}: <span className="fw-semibold">{value}</span>
                        </span>
                    ))}
                </div>
            </Col>
        </Row>
    );
};

/**
 * What a simulation would pay: totals, the problems it hit, and every employee's pay with
 * an expandable breakdown. Used for a fresh simulation and for a saved one alike — both
 * carry the record sheet's own row shape.
 */
const SimulationResultView = ({ result, onShowLineItems, onShowOutstanding, onShowComponentBreakdown }) => {
    const [search, setSearch] = useState('');
    const [locationFilter, setLocationFilter] = useState([]);
    const [expanded, setExpanded] = useState(null);

    const records = result?.records || [];
    const summary = result?.summary || {};
    const errors = result?.errors || [];
    const warnings = result?.warnings || [];

    const locationOptions = useMemo(() => {
        const names = new Set(records.map((r) => r.employee_payroll_location).filter(Boolean));
        return Array.from(names).sort().map((name) => ({ value: name, label: name }));
    }, [records]);

    const visibleRecords = useMemo(() => {
        const term = search.trim().toLowerCase();
        const locations = new Set(locationFilter);
        return records.filter((r) => {
            if (locations.size > 0 && !locations.has(r.employee_payroll_location)) return false;
            if (!term) return true;
            return (
                r.employee_name?.toLowerCase().includes(term) ||
                String(r.employee_id_display || '').toLowerCase().includes(term) ||
                r.employee_designation?.toLowerCase().includes(term) ||
                r.employee_department?.toLowerCase().includes(term)
            );
        });
    }, [records, search, locationFilter]);

    const visibleTotals = useMemo(() => visibleRecords.reduce((acc, r) => ({
        gross: acc.gross + num(r.gross_salary),
        deductions: acc.deductions + num(r.total_deductions),
        net: acc.net + num(r.net_salary),
    }), { gross: 0, deductions: 0, net: 0 }), [visibleRecords]);

    return (
        <div>
            <Row className="g-2 mb-3">
                <Col xs={6} lg={3}>
                    <KpiTile label="Employees" value={summary.total_employees ?? records.length}
                        icon="solar:users-group-rounded-broken" variant="primary" />
                </Col>
                <Col xs={6} lg={3}>
                    <KpiTile label="Gross Pay" value={formatCurrency(num(summary.total_gross_pay))}
                        icon="solar:wallet-money-broken" variant="success" />
                </Col>
                <Col xs={6} lg={3}>
                    <KpiTile label="Deductions" value={formatCurrency(num(summary.total_deductions))}
                        icon="solar:minus-circle-broken" variant="danger" />
                </Col>
                <Col xs={6} lg={3}>
                    <KpiTile label="Net Pay" value={formatCurrency(num(summary.total_net_pay))}
                        icon="solar:card-send-broken" variant="dark" />
                </Col>
            </Row>

            {errors.length > 0 && (
                <Alert variant="danger" className="py-2 fs-13">
                    <div className="fw-semibold mb-1">
                        {errors.length} employee(s) could not be calculated and are not in these totals
                    </div>
                    <ul className="mb-0 ps-3" style={{ maxHeight: 120, overflowY: 'auto' }}>
                        {errors.map((message, i) => <li key={i}>{message}</li>)}
                    </ul>
                </Alert>
            )}
            {warnings.length > 0 && (
                <Alert variant="warning" className="py-2 fs-13">
                    <ul className="mb-0 ps-3">
                        {warnings.map((message, i) => <li key={i}>{message}</li>)}
                    </ul>
                </Alert>
            )}

            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-2">
                <div className="d-flex flex-wrap gap-2 align-items-center">
                    <Form.Control
                        size="sm"
                        placeholder="Search employees..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{ width: 220 }}
                    />
                    <div style={{ width: 240 }}>
                        <UniversalSearchableDropdown
                            isMulti
                            options={locationOptions}
                            value={locationFilter}
                            onChange={(e) => setLocationFilter((e.target.value || []).map(String))}
                            placeholder="All Locations"
                            valueKey="value"
                            labelKey="label"
                            size="sm"
                            truncateLength={18}
                        />
                    </div>
                </div>
                {onShowComponentBreakdown && (
                    <AppButton
                        size="sm"
                        variant="outline-primary"
                        icon="solar:pie-chart-2-broken"
                        onClick={() => onShowComponentBreakdown(visibleRecords)}
                        disabled={visibleRecords.length === 0}
                    >
                        Component Breakdown
                    </AppButton>
                )}
            </div>

            <div className="table-responsive border rounded" style={{ maxHeight: 460, overflowY: 'auto' }}>
                <table className="table table-hover align-middle mb-0 fs-13">
                    <thead className="bg-light-subtle" style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                        <tr>
                            <th style={{ width: 32 }} />
                            <th>Employee</th>
                            <th>Payroll Location</th>
                            <th className="text-end">Base</th>
                            <th className="text-end">Gross</th>
                            <th className="text-end">Deductions</th>
                            <th className="text-end">Net</th>
                            <th className="text-end">Details</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleRecords.length === 0 && (
                            <tr>
                                <td colSpan={8} className="text-center text-muted py-4">
                                    {records.length === 0 ? 'No employee was calculated.' : 'No matching employees.'}
                                </td>
                            </tr>
                        )}
                        {visibleRecords.map((r) => {
                            const key = r.employee_id_display || r.employee;
                            const isOpen = expanded === key;
                            return (
                                <Fragment key={key}>
                                    <tr onClick={() => setExpanded(isOpen ? null : key)} style={{ cursor: 'pointer' }}>
                                        <td>
                                            <IconifyIcon
                                                icon={isOpen ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-right-broken'}
                                                className="text-muted"
                                            />
                                        </td>
                                        <td>
                                            <div className="fw-semibold">{r.employee_name}</div>
                                            <div className="text-muted fs-11">
                                                <span className="font-monospace">{r.employee_id_display}</span>
                                                {r.employee_designation ? ` · ${r.employee_designation}` : ''}
                                            </div>
                                        </td>
                                        <td>{r.employee_payroll_location || '—'}</td>
                                        <td className="text-end font-monospace">{formatCurrency(num(r.base_salary))}</td>
                                        <td className="text-end font-monospace">{formatCurrency(num(r.gross_salary))}</td>
                                        <td className="text-end font-monospace text-danger">{formatCurrency(num(r.total_deductions))}</td>
                                        <td className="text-end font-monospace fw-semibold">{formatCurrency(num(r.net_salary))}</td>
                                        <td className="text-end" onClick={(e) => e.stopPropagation()}>
                                            {/* Shown only when there is something to open: a disabled
                                                icon looked clickable and its tooltip never appeared. */}
                                            <div className="d-flex justify-content-end align-items-center gap-1">
                                                {r.outstanding_items?.length > 0 && (
                                                    <AppButton size="sm" variant="soft-warning" icon="solar:clipboard-list-broken"
                                                        title="Carried forward: deductions this salary could not cover, owed next period"
                                                        onClick={() => onShowOutstanding?.(r)}>
                                                        Carried
                                                    </AppButton>
                                                )}
                                                {r.line_items?.length > 0 && (
                                                    <AppButton size="sm" variant="soft-primary" icon="solar:list-broken"
                                                        title="Line items: every amount added or deducted"
                                                        onClick={() => onShowLineItems?.(r)}>
                                                        {r.line_items.length}
                                                    </AppButton>
                                                )}
                                                {!r.line_items?.length && !r.outstanding_items?.length && (
                                                    <span className="text-muted">—</span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                    {isOpen && (
                                        <tr>
                                            <td colSpan={8} className="bg-body-tertiary">
                                                <RecordBreakdown record={r} />
                                            </td>
                                        </tr>
                                    )}
                                </Fragment>
                            );
                        })}
                    </tbody>
                    {visibleRecords.length > 0 && (
                        <tfoot className="fw-semibold bg-light-subtle" style={{ position: 'sticky', bottom: 0 }}>
                            <tr>
                                <td />
                                <td colSpan={3}>
                                    {visibleRecords.length === records.length
                                        ? `Total (${records.length})`
                                        : `Shown (${visibleRecords.length} of ${records.length})`}
                                </td>
                                <td className="text-end font-monospace">{formatCurrency(visibleTotals.gross)}</td>
                                <td className="text-end font-monospace text-danger">{formatCurrency(visibleTotals.deductions)}</td>
                                <td className="text-end font-monospace">{formatCurrency(visibleTotals.net)}</td>
                                <td />
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
        </div>
    );
};

export default SimulationResultView;
