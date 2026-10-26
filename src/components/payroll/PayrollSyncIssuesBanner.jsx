'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Collapse, Form, Table } from 'react-bootstrap';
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
    /** Hide one issue: mode 'snooze' (24 hours) or 'dismiss' (until it changes again). */
    dismiss: async (issueId, mode) =>
        handleApiError(await fetch(`${BaseURL}/api/service_payroll/payroll-sync-issues/${issueId}/dismiss/`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify({ mode }),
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
    // { issue, employee } being dismissed, and how.
    const [dismissing, setDismissing] = useState(null);
    const [dismissMode, setDismissMode] = useState('snooze');
    const [dismissSubmitting, setDismissSubmitting] = useState(false);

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

    // Only employees with something a recalculation actually picks up.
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

    const startDismiss = (issue, employee) => {
        setDismissMode('snooze');
        setDismissing({ issue, employee });
    };

    const dismiss = async () => {
        setDismissSubmitting(true);
        try {
            await payrollSyncApi.dismiss(dismissing.issue.id, dismissMode);
            showToast(dismissMode === 'snooze' ? 'Snoozed for 24 hours.' : 'Dismissed until it changes again.', 'success');
            setDismissing(null);
            await load();
        } catch (err) {
            showToast(err.message || 'Could not dismiss.', 'danger');
        } finally {
            setDismissSubmitting(false);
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
                                    {data.pending_count} change{data.pending_count === 1 ? '' : 's'} will stay flagged
                                    after recalculating — {data.pending_count === 1 ? 'it is' : 'they are'} waiting on
                                    something other than the calculation.
                                </div>
                            )}
                            {data.dismissed_count > 0 && (
                                <div className="fs-12 mt-1 text-muted">
                                    {data.dismissed_count} dismissed change{data.dismissed_count === 1 ? '' : 's'} hidden.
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
                                    <th aria-label="Dismiss" />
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
                                                            Not cleared by recalculating
                                                        </Badge>
                                                    </div>
                                                )}
                                            </td>
                                            <td>{issue.summary || '—'}</td>
                                            <td>{issue.changed_by_name || '—'}</td>
                                            <td>{formatDate(issue.last_detected_at, '—')}</td>
                                            <td className="text-end">
                                                <AppButton
                                                    variant="link"
                                                    size="sm"
                                                    className="p-0 text-muted"
                                                    style={{ height: 'auto' }}
                                                    icon="solar:close-circle-broken"
                                                    title="Dismiss"
                                                    aria-label="Dismiss"
                                                    onClick={() => startDismiss(issue, employee)}
                                                />
                                            </td>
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

            <ActionConfirmModal
                show={Boolean(dismissing)}
                onHide={() => setDismissing(null)}
                onConfirm={dismiss}
                actionName="Dismiss"
                actionTimeName="Dismissing..."
                variant="warning"
                icon="solar:close-circle-broken"
                submitting={dismissSubmitting}
                irreversible={false}
                message={dismissing
                    ? `Hide "${dismissing.issue.source_label} (${dismissing.issue.change_type_display.toLowerCase()})" for ${dismissing.employee.employee_name}?`
                    : ''}
            >
                <Form.Check
                    type="radio"
                    id="sync-dismiss-snooze"
                    name="sync-dismiss-mode"
                    label="Snooze for 24 hours"
                    checked={dismissMode === 'snooze'}
                    onChange={() => setDismissMode('snooze')}
                />
                <Form.Check
                    type="radio"
                    id="sync-dismiss-permanent"
                    name="sync-dismiss-mode"
                    label="Don't show again for this change"
                    checked={dismissMode === 'dismiss'}
                    onChange={() => setDismissMode('dismiss')}
                />
                <small className="text-muted d-block mt-2">
                    Either way, it shows again if this {dismissing?.issue.source_label.toLowerCase() || 'input'} is
                    changed again. Recalculating the employee still clears it.
                </small>
            </ActionConfirmModal>
        </div>
    );
};

export default PayrollSyncIssuesBanner;
