'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Collapse, Table } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import { showToast } from '@/utils/toast';
import formatDate from '@/utils/formatDate';

const headers = () => ({
    Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
    'Content-Type': 'application/json',
});

export const payrollSyncApi = {
    /** Open sync issues for a run, grouped by employee and source. */
    forRun: async (payrollRunId) =>
        handleApiError(await fetch(
            `${BaseURL}/api/service_payroll/payroll-sync-issues/for-run/?payroll_run_id=${payrollRunId}`,
            { headers: headers() }
        )),
    /** Recalculate these records from source; resolves their open issues. */
    recalculate: async (payrollRecordIds) =>
        handleApiError(await fetch(`${BaseURL}/api/service_payroll/payroll-records/recalculate/`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify({ payroll_record_ids: payrollRecordIds }),
        })),
};

const TRACKED = ['CALCULATED', 'FINALIZED'];

/**
 * Warns that payroll inputs (advances, loans, allowances, deductions, mess fooding, …)
 * changed for some employees after this run was calculated, so their records no longer
 * match. Only CALCULATED and FINALIZED runs report it. Recalculating the affected
 * employees clears it.
 *
 * `onLoaded(map)` receives `{ [employee_id]: issues[] }` so a records table can mark rows.
 * `refreshKey` re-fetches when the parent recalculates by other means.
 */
const PayrollSyncIssuesBanner = ({
    payrollRunId,
    runStatus,
    canRecalculate = false,
    onRecalculated,
    onLoaded,
    refreshKey,
    className = 'mb-3',
}) => {
    const [data, setData] = useState(null);
    const [open, setOpen] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [recalculating, setRecalculating] = useState(false);

    const tracked = !runStatus || TRACKED.includes(String(runStatus).toUpperCase());

    const load = useCallback(async () => {
        if (!payrollRunId || !tracked) {
            setData(null);
            onLoaded?.({});
            return;
        }
        try {
            const res = await payrollSyncApi.forRun(payrollRunId);
            setData(res);
            const map = {};
            (res?.employees || []).forEach((e) => {
                map[e.employee_id] = e.issues;
            });
            onLoaded?.(map);
        } catch {
            setData(null);
        }
        // onLoaded is a callback from the parent; re-running on its identity would loop.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [payrollRunId, tracked]);

    useEffect(() => {
        load();
    }, [load, refreshKey]);

    if (!data || !data.issue_count) return null;

    // Only employees with something a recalculation actually picks up. An emergency
    // advance still waiting to be migrated and disbursed stays flagged either way.
    const recordIds = data.employees
        .filter((e) => e.recalculable)
        .map((e) => e.payroll_record_id)
        .filter(Boolean);

    const recalculate = async () => {
        setRecalculating(true);
        try {
            await payrollSyncApi.recalculate(recordIds);
            showToast(`Recalculated ${recordIds.length} employee(s).`, 'success');
            setConfirming(false);
            await load();
            onRecalculated?.();
        } catch (err) {
            showToast(err.message || 'Recalculation failed.', 'danger');
        } finally {
            setRecalculating(false);
        }
    };

    return (
        <div className={className}>
            <Alert variant="warning" className="mb-0">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div className="d-flex align-items-start gap-2">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-20 flex-shrink-0 mt-1" />
                        <div>
                            <div className="fw-semibold">
                                {data.employee_count} employee{data.employee_count === 1 ? '' : 's'} out of sync
                                with this payroll run
                            </div>
                            <div className="fs-13">
                                Changes were made after the run was calculated and are not in it yet:{' '}
                                {data.by_source.map((s) => (
                                    <Badge key={s.source} bg="warning-subtle" text="dark" className="me-1 border">
                                        {s.label} {s.count}
                                    </Badge>
                                ))}
                            </div>
                            {data.pending_count > 0 && (
                                <div className="fs-12 mt-1">
                                    {data.pending_count} emergency advance{data.pending_count === 1 ? '' : 's'} will
                                    stay flagged until migrated to a salary advance and disbursed — recalculating
                                    alone does not bring {data.pending_count === 1 ? 'it' : 'them'} into payroll.
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="d-flex gap-2">
                        <AppButton variant="outline-dark" size="sm" onClick={() => setOpen((v) => !v)}>
                            {open ? 'Hide details' : 'Show details'}
                        </AppButton>
                        {canRecalculate && recordIds.length > 0 && (
                            <AppButton
                                variant="warning"
                                size="sm"
                                icon="solar:refresh-broken"
                                loading={recalculating}
                                onClick={() => setConfirming(true)}
                            >
                                Recalculate affected
                            </AppButton>
                        )}
                    </div>
                </div>
                <Collapse in={open}>
                    <div>
                        <Table size="sm" className="mb-0 mt-3 fs-13 bg-white" responsive>
                            <thead>
                                <tr>
                                    <th>Employee</th>
                                    <th>Change</th>
                                    <th>What</th>
                                    <th>By</th>
                                    <th>When</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.employees.flatMap((employee) =>
                                    employee.issues.map((issue, index) => (
                                        <tr key={issue.id}>
                                            <td>
                                                {index === 0 && (
                                                    <>
                                                        <div className="fw-medium">{employee.employee_name}</div>
                                                        <small className="text-muted font-monospace">{employee.employee_id}</small>
                                                    </>
                                                )}
                                            </td>
                                            <td>
                                                {issue.source_label} <span className="text-muted">({issue.change_type_display.toLowerCase()})</span>
                                                {!issue.clears_on_recalculate && (
                                                    <div>
                                                        <Badge bg="secondary-subtle" text="dark" className="border">
                                                            Waiting for migration / disbursement
                                                        </Badge>
                                                    </div>
                                                )}
                                            </td>
                                            <td>{issue.summary || '—'}</td>
                                            <td>{issue.changed_by_name || '—'}</td>
                                            <td>{formatDate(issue.last_detected_at, '—')}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </Table>
                    </div>
                </Collapse>
            </Alert>

            <ActionConfirmModal
                show={confirming}
                onHide={() => setConfirming(false)}
                onConfirm={recalculate}
                actionName="Recalculate"
                actionTimeName="Recalculating..."
                variant="warning"
                icon="solar:refresh-broken"
                submitting={recalculating}
                message={`Recalculate ${recordIds.length} employee(s) from their current inputs? Manual edits on their records in this run are discarded.`}
            />
        </div>
    );
};

export default PayrollSyncIssuesBanner;
