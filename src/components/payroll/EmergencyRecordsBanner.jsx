'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert, Badge, Collapse, Table } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import { emergencyAdvancePayoutApi } from '@/app/(admin)/salary/emergency-advance-payouts/utils/emergencyAdvancePayoutApi';

const RECORD_PATH = '/salary/emergency-advance-payouts';

const SEVERITY = {
    danger: { variant: 'danger', icon: 'solar:danger-circle-broken' },
    warning: { variant: 'warning', icon: 'solar:danger-triangle-broken' },
    info: { variant: 'info', icon: 'solar:info-circle-broken' },
};
const ORDER = ['danger', 'warning', 'info'];

/**
 * Emergency requests this payroll run should know about, grouped by what they need:
 *
 * - **payable now** — the run is approved and their salary is not disbursed; paying it
 *   (here or from the record) resolves the request;
 * - **need an advance** — the run is not approved and nobody has raised the advance;
 * - **advance not disbursed** — raised but still waiting, so this run will not recover it.
 *
 * Shown on every run status, unlike the sync banner. `onLoaded(map)` receives
 * `{ [employee_id]: rows[] }` so a records table can mark rows.
 */
const EmergencyRecordsBanner = ({ payrollRunId, onLoaded, refreshKey, className = 'mb-3' }) => {
    const [data, setData] = useState(null);
    const [open, setOpen] = useState(false);

    const load = useCallback(async () => {
        if (!payrollRunId) {
            setData(null);
            onLoaded?.({});
            return;
        }
        try {
            const res = await emergencyAdvancePayoutApi.getForRun(payrollRunId);
            setData(res);
            onLoaded?.(res?.by_employee || {});
        } catch {
            // No emergency permission, or nothing to say: the banner simply stays away.
            setData(null);
            onLoaded?.({});
        }
        // onLoaded is a callback from the parent; re-running on its identity would loop.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [payrollRunId]);

    useEffect(() => {
        load();
    }, [load, refreshKey]);

    if (!data || !data.record_count) return null;

    const worst = ORDER.find((level) => data.groups.some((g) => g.severity === level)) || 'info';
    const tone = SEVERITY[worst];

    return (
        <div className={className}>
            <Alert variant={tone.variant} className="mb-0">
                <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2">
                    <div className="d-flex align-items-start gap-2 min-w-0">
                        <IconifyIcon icon="solar:hand-money-broken" className="fs-20 flex-shrink-0 mt-1" />
                        <div className="min-w-0">
                            <div className="fw-semibold">
                                {data.record_count} emergency request{data.record_count === 1 ? '' : 's'} for{' '}
                                {data.pay_period_name} {data.record_count === 1 ? 'needs' : 'need'} attention
                            </div>
                            <div className="d-flex flex-wrap gap-1 mt-1">
                                {data.groups.map((group) => (
                                    <Badge key={group.key} bg={`${SEVERITY[group.severity].variant}-subtle`}
                                        text="dark" className="border fw-medium">
                                        {group.title} · {group.count}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    </div>
                    <div className="d-flex gap-2 flex-shrink-0">
                        <AppButton variant="outline-dark" size="sm" onClick={() => setOpen((v) => !v)}>
                            {open ? 'Hide details' : 'Show details'}
                        </AppButton>
                    </div>
                </div>
                <Collapse in={open}>
                    <div>
                        {data.groups.map((group) => (
                            <div key={group.key} className="mt-3">
                                <div className="fw-semibold fs-13 d-flex align-items-center gap-1">
                                    <IconifyIcon icon={SEVERITY[group.severity].icon} />
                                    {group.title}
                                </div>
                                <div className="fs-12 mb-1">{group.hint}</div>
                                <Table size="sm" className="mb-0 fs-13 bg-white" responsive>
                                    <thead>
                                        <tr>
                                            <th>Employee</th>
                                            <th className="text-end">Amount</th>
                                            <th>Advance</th>
                                            <th aria-label="Open" />
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {group.employees.map((row) => (
                                            <tr key={row.record_id}>
                                                <td>
                                                    <div className="fw-medium">{row.employee_name}</div>
                                                    <small className="text-muted font-monospace">{row.employee_id}</small>
                                                </td>
                                                <td className="text-end font-monospace">{formatCurrency(row.amount)}</td>
                                                <td>
                                                    {row.advance_id ? (
                                                        <StatusBadge value={row.advance_status} status_display={`#${row.advance_id} · ${row.advance_status_display}`} />
                                                    ) : '—'}
                                                </td>
                                                <td className="text-end">
                                                    <Link href={`${RECORD_PATH}/${row.record_id}`} className="text-nowrap">
                                                        Open request <IconifyIcon icon="solar:arrow-right-up-broken" />
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        ))}
                    </div>
                </Collapse>
            </Alert>
        </div>
    );
};

export default EmergencyRecordsBanner;
