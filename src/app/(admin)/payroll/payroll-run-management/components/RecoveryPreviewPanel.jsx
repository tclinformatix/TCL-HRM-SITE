'use client';

import React, { useMemo, useState } from 'react';
import { Form, Spinner } from 'react-bootstrap';
import { AppButton, IconifyIcon, formatCurrency } from '@/core';

/**
 * RecoveryPreviewPanel — what this payroll run is going to recover, before it runs.
 *
 * Replaces the bare "Include Loans" / "Include Advances" checkboxes. Each switch now sits
 * on a lane that shows the money behind it, and the breakdown below lists every agreement
 * the run will deduct, grouped by employee. A loan can be skipped per employee right in
 * that list, so the old company-wide skip picker — which offered people this run would
 * never deduct from — is no longer needed.
 *
 * The figures come from `payroll-runs/<id>/recovery-preview/`, which calls the
 * calculation's own selection functions, so what is shown is what the run will try to take.
 */

const num = (v) => Number.parseFloat(v || 0) || 0;

const initials = (name = '') =>
    name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';

const groupByEmployee = (rows) => {
    const map = new Map();
    rows.forEach((row) => {
        const key = String(row.employee_id);
        if (!map.has(key)) {
            map.set(key, {
                employee_id: key,
                employee_name: row.employee_name,
                department: row.department,
                items: [],
                total: 0,
                arrears: 0,
            });
        }
        const group = map.get(key);
        group.items.push(row);
        group.total += num(row.installment);
        group.arrears += num(row.arrears);
    });
    return [...map.values()];
};

/** A lane: one recovery stream, its switch, and the money behind it. */
const RecoveryLane = ({
    variant, icon, title, enabled, onToggle, disabled, installment, arrears,
    count, people, skippedCount = 0, skippedAmount = 0, id,
}) => {
    const total = installment + arrears;
    const share = total > 0 ? (installment / total) * 100 : 100;

    return (
        <div
            className="rounded-3 border p-3 h-100 position-relative"
            role="button"
            onClick={() => !disabled && onToggle(!enabled)}
            style={{
                background: enabled
                    ? `linear-gradient(135deg, rgba(var(--bs-${variant}-rgb), 0.08), var(--bs-tertiary-bg) 60%)`
                    : 'var(--bs-tertiary-bg)',
                borderLeft: `3px solid var(--bs-${enabled ? variant : 'secondary'})`,
                transition: 'background .2s ease',
            }}>
            {/* Only the content dims when off — the switch must stay clearly visible. */}
            <style>{`
                .recovery-lane-switch.form-switch { padding-left: 2.9em; min-height: 1.4em; }
                .recovery-lane-switch .form-check-input {
                    width: 2.6em; height: 1.4em; cursor: pointer;
                    margin-left: -2.9em; margin-top: 0;
                    border: 2px solid var(--bs-secondary);
                    background-color: var(--bs-body-bg);
                    box-shadow: 0 0 0 3px rgba(var(--bs-secondary-rgb), 0.15);
                }
                .recovery-lane-switch .form-check-input:checked {
                    border-color: var(--lane-color);
                    background-color: var(--lane-color);
                    box-shadow: 0 0 0 3px rgba(var(--lane-rgb), 0.25);
                }
                .recovery-lane-switch .form-check-input:focus {
                    box-shadow: 0 0 0 4px rgba(var(--lane-rgb), 0.35);
                }
            `}</style>
            <div className="d-flex align-items-start justify-content-between gap-2">
                <div
                    className="d-flex align-items-center gap-2 min-w-0"
                    style={{ opacity: enabled ? 1 : 0.6, transition: 'opacity .2s ease' }}>
                    <span
                        className={`d-inline-flex align-items-center justify-content-center rounded-circle text-${variant} flex-shrink-0`}
                        style={{ width: 34, height: 34, background: `rgba(var(--bs-${variant}-rgb), 0.12)` }}>
                        <IconifyIcon icon={icon} className="fs-18" />
                    </span>
                    <div className="min-w-0">
                        <div className="fw-semibold text-truncate">{title}</div>
                        <small className="text-muted">
                            {count} {count === 1 ? 'agreement' : 'agreements'} · {people} {people === 1 ? 'person' : 'people'}
                        </small>
                    </div>
                </div>
                <div
                    className="d-flex align-items-center gap-2 flex-shrink-0 rounded-pill px-2 py-1 border"
                    style={{
                        '--lane-color': `var(--bs-${variant})`,
                        '--lane-rgb': `var(--bs-${variant}-rgb)`,
                        background: 'var(--bs-body-bg)',
                        borderColor: enabled ? `var(--bs-${variant})` : 'var(--bs-secondary)',
                    }}
                    onClick={(e) => e.stopPropagation()}>
                    <Form.Check
                        type="switch"
                        id={id}
                        className="recovery-lane-switch m-0"
                        checked={enabled}
                        disabled={disabled}
                        onChange={(e) => onToggle(e.target.checked)}
                        aria-label={`Include ${title}`}
                    />
                </div>
            </div>

            <div style={{ opacity: enabled ? 1 : 0.6, transition: 'opacity .2s ease' }}>
            <div className={`mt-3 fw-bold font-monospace fs-20 ${enabled ? `text-${variant}` : 'text-muted text-decoration-line-through'}`}>
                {formatCurrency(total)}
            </div>
            <small className="text-muted d-block">
                {enabled ? 'will be deducted in this run' : 'Off — nothing will be deducted'}
            </small>

            {enabled && total > 0 && (
                <>
                    <div className="d-flex rounded-pill overflow-hidden mt-2" style={{ height: 6, background: 'var(--bs-border-color)' }}>
                        <div className={`bg-${variant}`} style={{ width: `${share}%` }} />
                        <div className="bg-warning" style={{ width: `${100 - share}%` }} />
                    </div>
                    <div className="d-flex flex-wrap gap-3 mt-2 fs-12">
                        <span className="d-inline-flex align-items-center gap-1">
                            <span className={`rounded-circle bg-${variant}`} style={{ width: 8, height: 8 }} />
                            This period {formatCurrency(installment)}
                        </span>
                        {arrears > 0 && (
                            <span className="d-inline-flex align-items-center gap-1">
                                <span className="rounded-circle bg-warning" style={{ width: 8, height: 8 }} />
                                Arrears {formatCurrency(arrears)}
                            </span>
                        )}
                    </div>
                </>
            )}

            {enabled && skippedCount > 0 && (
                <span className="badge bg-danger-subtle text-danger mt-2">
                    <IconifyIcon icon="solar:skip-next-broken" className="me-1" />
                    {skippedCount} skipped · −{formatCurrency(skippedAmount)}
                </span>
            )}
            </div>
        </div>
    );
};

const EmployeeRow = ({ group, variant, labelOf, skippable, skipped, onToggleSkip, disabled }) => (
    <div
        className="d-flex align-items-center gap-3 px-3 py-2 border-bottom"
        style={{ opacity: skipped ? 0.55 : 1, transition: 'opacity .2s ease' }}>
        <span
            className={`d-inline-flex align-items-center justify-content-center rounded-circle fw-semibold fs-12 text-${variant} flex-shrink-0`}
            style={{ width: 32, height: 32, background: `rgba(var(--bs-${variant}-rgb), 0.12)` }}>
            {initials(group.employee_name)}
        </span>

        <div className="min-w-0 flex-grow-1">
            <div className={`fw-medium text-truncate ${skipped ? 'text-decoration-line-through' : ''}`}>
                {group.employee_name}
            </div>
            <small className="text-muted d-block text-truncate">
                {group.employee_id}{group.department ? ` · ${group.department}` : ''}
            </small>
            <div className="d-flex flex-wrap gap-1 mt-1">
                {group.items.map((item) => (
                    <span key={labelOf(item).key} className="badge bg-body-secondary text-body fw-normal border">
                        {labelOf(item).text}
                        <span className="font-monospace ms-1">{formatCurrency(item.installment)}</span>
                        {num(item.arrears) > 0 && (
                            <span className="text-warning ms-1">+{formatCurrency(item.arrears)} arrears</span>
                        )}
                    </span>
                ))}
            </div>
        </div>

        <div className="text-end flex-shrink-0">
            <div className={`font-monospace fw-semibold ${skipped ? 'text-muted text-decoration-line-through' : ''}`}>
                {formatCurrency(group.total + group.arrears)}
            </div>
            {skippable && (
                <AppButton
                    size="sm"
                    variant={skipped ? 'danger' : 'outline-secondary'}
                    icon={skipped ? 'solar:undo-left-broken' : 'solar:skip-next-broken'}
                    className="mt-1 py-0 px-2 fs-12"
                    style={{ height: 'auto' }}
                    disabled={disabled}
                    onClick={() => onToggleSkip(group.employee_id)}
                    title={skipped ? 'Deduct this employee\'s loans again' : 'Skip this employee\'s loan deduction for this run'}>
                    {skipped ? 'Skipped' : 'Skip'}
                </AppButton>
            )}
        </div>
    </div>
);

const RecoveryPreviewPanel = ({
    preview, loading, error, onRetry,
    includeLoans, includeAdvances, onToggleLoans, onToggleAdvances,
    skippedIds = [], onToggleSkip, disabled,
}) => {
    const [tab, setTab] = useState('loans');
    const [search, setSearch] = useState('');

    const skipped = useMemo(() => new Set(skippedIds.map(String)), [skippedIds]);
    const loans = preview?.loans || [];
    const advances = preview?.advances || [];
    const excluded = preview?.excluded || [];

    const loanGroups = useMemo(() => groupByEmployee(loans), [loans]);
    const advanceGroups = useMemo(() => groupByEmployee(advances), [advances]);

    const loanTotals = useMemo(() => {
        let installment = 0, arrears = 0, skippedAmount = 0, skippedCount = 0;
        loanGroups.forEach((g) => {
            if (skipped.has(g.employee_id)) {
                skippedCount += 1;
                skippedAmount += g.total + g.arrears;
            } else {
                installment += g.total;
                arrears += g.arrears;
            }
        });
        return { installment, arrears, skippedAmount, skippedCount };
    }, [loanGroups, skipped]);

    const advanceTotals = useMemo(() => ({
        installment: advanceGroups.reduce((s, g) => s + g.total, 0),
        arrears: advanceGroups.reduce((s, g) => s + g.arrears, 0),
    }), [advanceGroups]);

    const excludedByReason = useMemo(() => {
        const map = new Map();
        excluded
            .filter((row) => (row.kind === 'loan' ? includeLoans : includeAdvances))
            .forEach((row) => {
                if (!map.has(row.reason)) map.set(row.reason, []);
                map.get(row.reason).push(row);
            });
        return [...map.entries()];
    }, [excluded, includeLoans, includeAdvances]);
    const excludedCount = excludedByReason.reduce((s, [, rows]) => s + rows.length, 0);

    const matches = (g) => {
        const q = search.trim().toLowerCase();
        return !q || `${g.employee_name} ${g.employee_id} ${g.department}`.toLowerCase().includes(q);
    };

    if (loading) {
        return (
            <div className="d-flex align-items-center gap-2 py-4 justify-content-center border rounded-3 bg-body-tertiary">
                <Spinner animation="border" size="sm" variant="primary" />
                <small className="text-muted">Working out what this run will recover…</small>
            </div>
        );
    }

    if (error) {
        return (
            <div className="d-flex align-items-center justify-content-between gap-2 p-3 border rounded-3 border-danger-subtle bg-danger-subtle">
                <small className="text-danger">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                    Couldn&apos;t load the recovery preview: {error}
                </small>
                {onRetry && <AppButton size="sm" variant="outline-danger" onClick={onRetry}>Retry</AppButton>}
            </div>
        );
    }

    const tabs = [
        { key: 'loans', label: 'Loans', count: loans.length, show: includeLoans },
        { key: 'advances', label: 'Advances', count: advances.length, show: includeAdvances },
        { key: 'excluded', label: 'Not included', count: excludedCount, show: excludedCount > 0 },
    ].filter((t) => t.show);
    const activeTab = tabs.find((t) => t.key === tab) ? tab : tabs[0]?.key;

    const grandTotal = (includeLoans ? loanTotals.installment + loanTotals.arrears : 0)
        + (includeAdvances ? advanceTotals.installment + advanceTotals.arrears : 0);

    return (
        <div className="rounded-3 border overflow-hidden">
            <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom bg-body-tertiary">
                <div className="d-flex align-items-center gap-2 min-w-0">
                    <IconifyIcon icon="solar:hand-money-broken" className="fs-20 text-primary flex-shrink-0" />
                    <div className="min-w-0">
                        <div className="fw-semibold text-truncate">Recovery preview</div>
                        <small className="text-muted">
                            {preview?.pay_period?.name} · {preview?.employee_count ?? 0} employees in this run
                        </small>
                    </div>
                </div>
                <div className="text-end flex-shrink-0">
                    <small className="text-muted d-block fs-11 text-uppercase" style={{ letterSpacing: '0.05em' }}>Total to recover</small>
                    <span className="fw-bold font-monospace">{formatCurrency(grandTotal)}</span>
                </div>
            </div>

            <div className="p-3">
                <div className="row g-3">
                    <div className="col-md-6">
                        <RecoveryLane
                            id="include_loans"
                            variant="primary"
                            icon="solar:wallet-money-broken"
                            title="Loans"
                            enabled={includeLoans}
                            onToggle={onToggleLoans}
                            disabled={disabled}
                            installment={loanTotals.installment}
                            arrears={loanTotals.arrears}
                            count={loans.length}
                            people={loanGroups.length}
                            skippedCount={loanTotals.skippedCount}
                            skippedAmount={loanTotals.skippedAmount}
                        />
                    </div>
                    <div className="col-md-6">
                        <RecoveryLane
                            id="include_advances"
                            variant="info"
                            icon="solar:banknote-2-broken"
                            title="Salary Advances"
                            enabled={includeAdvances}
                            onToggle={onToggleAdvances}
                            disabled={disabled}
                            installment={advanceTotals.installment}
                            arrears={advanceTotals.arrears}
                            count={advances.length}
                            people={advanceGroups.length}
                        />
                    </div>
                </div>
            </div>

            {tabs.length > 0 && (
                <>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 pb-2">
                        <div className="btn-group btn-group-sm" role="tablist">
                            {tabs.map((t) => (
                                <AppButton
                                    key={t.key}
                                    size="sm"
                                    variant={activeTab === t.key ? 'primary' : 'outline-secondary'}
                                    onClick={() => setTab(t.key)}>
                                    {t.label}
                                    <span className={`badge ms-1 ${activeTab === t.key ? 'bg-body-tertiary text-primary' : 'bg-secondary-subtle text-secondary'}`}>
                                        {t.count}
                                    </span>
                                </AppButton>
                            ))}
                        </div>
                        {activeTab !== 'excluded' && (
                            <Form.Control
                                size="sm"
                                placeholder="Search name, ID or department"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                style={{ maxWidth: 240 }}
                            />
                        )}
                    </div>

                    <div className="border-top" style={{ maxHeight: 300, overflowY: 'auto' }}>
                        {activeTab === 'loans' && (
                            loanGroups.filter(matches).map((g) => (
                                <EmployeeRow
                                    key={g.employee_id}
                                    group={g}
                                    variant="primary"
                                    labelOf={(item) => ({ key: item.loan_id, text: `${item.loan_type} #${item.loan_id}` })}
                                    skippable
                                    skipped={skipped.has(g.employee_id)}
                                    onToggleSkip={onToggleSkip}
                                    disabled={disabled}
                                />
                            ))
                        )}
                        {activeTab === 'advances' && (
                            advanceGroups.filter(matches).map((g) => (
                                <EmployeeRow
                                    key={g.employee_id}
                                    group={g}
                                    variant="info"
                                    labelOf={(item) => ({ key: item.advance_id, text: `Advance #${item.advance_id}` })}
                                />
                            ))
                        )}
                        {activeTab === 'excluded' && excludedByReason.map(([reason, rows]) => (
                            <div key={reason}>
                                <div className="px-3 py-1 bg-body-tertiary border-bottom d-flex align-items-center justify-content-between">
                                    <small className="fw-semibold text-muted">
                                        <IconifyIcon icon="solar:forbidden-circle-broken" className="me-1" />
                                        {reason}
                                    </small>
                                    <span className="badge bg-secondary-subtle text-secondary">{rows.length}</span>
                                </div>
                                {rows.map((row) => (
                                    <div key={`${row.kind}-${row.record_id}`} className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom">
                                        <div className="min-w-0">
                                            <div className="text-truncate">{row.employee_name}</div>
                                            <small className="text-muted">{row.employee_id} · {row.label} #{row.record_id}</small>
                                        </div>
                                        <span className="font-monospace text-muted flex-shrink-0">{formatCurrency(row.amount)}</span>
                                    </div>
                                ))}
                            </div>
                        ))}
                        {((activeTab === 'loans' && loanGroups.filter(matches).length === 0)
                            || (activeTab === 'advances' && advanceGroups.filter(matches).length === 0)) && (
                            <div className="text-center text-muted py-4 small">
                                {search ? 'No employee matches that search.' : 'Nothing due for this run.'}
                            </div>
                        )}
                    </div>
                </>
            )}

            <div className="d-flex gap-2 px-3 py-2 border-top bg-body-tertiary">
                <IconifyIcon icon="solar:info-circle-broken" className="text-muted flex-shrink-0 mt-1" />
                <small className="text-muted">
                    These are the amounts payroll will try to take. If an employee&apos;s net pay cannot cover
                    every deduction, the shortfall carries into arrears for the next run. Advances and loans that are
                    approved but not disbursed are never recovered.
                </small>
            </div>
        </div>
    );
};

export default RecoveryPreviewPanel;
