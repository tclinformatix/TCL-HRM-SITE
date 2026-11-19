'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Form, Table } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import { showToast } from '@/utils/toast';

const headers = () => ({
    Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
    'Content-Type': 'application/json',
});

export const payrollCalculationSkipsApi = {
    /** Employees the run's last whole-run calculation skipped, minus snoozed/dismissed ones. */
    forRun: async (payrollRunId) =>
        handleApiError(await fetch(
            `${BaseURL}/api/service_payroll/payroll-calculation-skips/for-run/?payroll_run_id=${payrollRunId}`,
            { headers: headers() }
        )),
    /** Hide one skip: mode 'snooze' (24 hours) or 'dismiss' (until the next calculation). */
    dismiss: async (skipId, mode) =>
        handleApiError(await fetch(`${BaseURL}/api/service_payroll/payroll-calculation-skips/${skipId}/dismiss/`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify({ mode }),
        })),
};

/**
 * Employees the last Calculate / Recalculate of this run could not pay (not employed in the
 * pay period, no salary structure, …). Stored by the backend, so it survives a reload;
 * each row can be snoozed for 24 hours or dismissed until the next calculation.
 *
 * `refreshKey` re-fetches after the parent recalculates.
 */
const PayrollCalculationSkipsBanner = ({ payrollRunId, refreshKey, className = 'mb-3' }) => {
    const [data, setData] = useState(null);
    const [dismissing, setDismissing] = useState(null);
    const [dismissMode, setDismissMode] = useState('snooze');
    const [dismissSubmitting, setDismissSubmitting] = useState(false);

    const load = useCallback(async () => {
        if (!payrollRunId) {
            setData(null);
            return;
        }
        try {
            setData(await payrollCalculationSkipsApi.forRun(payrollRunId));
        } catch {
            setData(null);
        }
    }, [payrollRunId]);

    useEffect(() => {
        load();
    }, [load, refreshKey]);

    if (!data || !data.skip_count) return null;

    const startDismiss = (skip) => {
        setDismissMode('snooze');
        setDismissing(skip);
    };

    const dismiss = async () => {
        setDismissSubmitting(true);
        try {
            await payrollCalculationSkipsApi.dismiss(dismissing.id, dismissMode);
            showToast(dismissMode === 'snooze' ? 'Snoozed for 24 hours.' : 'Dismissed until the next calculation.', 'success');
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
                <div className="d-flex align-items-start gap-2">
                    <IconifyIcon icon="mdi:alert-outline" className="fs-4 flex-shrink-0" />
                    <div className="flex-grow-1">
                        <div className="fw-semibold">
                            {data.skip_count} employee{data.skip_count === 1 ? ' was' : 's were'} skipped during calculation
                        </div>
                        {data.dismissed_count > 0 && (
                            <div className="fs-12 text-muted">
                                {data.dismissed_count} dismissed skip{data.dismissed_count === 1 ? '' : 's'} hidden.
                            </div>
                        )}
                        <Table size="sm" className="mb-0 mt-2 fs-13 bg-white" responsive>
                            <thead>
                                <tr>
                                    <th>Employee</th>
                                    <th>Reason</th>
                                    <th aria-label="Dismiss" />
                                </tr>
                            </thead>
                            <tbody>
                                {data.skips.map((skip) => (
                                    <tr key={skip.id}>
                                        <td>
                                            <span className="fw-medium">{skip.employee_name}</span>{' '}
                                            <span className="text-muted font-monospace">({skip.employee_id})</span>
                                        </td>
                                        <td>{skip.reason}</td>
                                        <td className="text-end">
                                            <AppButton
                                                variant="link"
                                                size="sm"
                                                className="p-0 text-muted"
                                                style={{ height: 'auto' }}
                                                icon="solar:close-circle-broken"
                                                title="Dismiss"
                                                aria-label="Dismiss"
                                                onClick={() => startDismiss(skip)}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </div>
                </div>
            </Alert>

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
                    ? `Hide the skipped-employee warning for ${dismissing.employee_name} (${dismissing.employee_id})?`
                    : ''}
            >
                <Form.Check
                    type="radio"
                    id="skip-dismiss-snooze"
                    name="skip-dismiss-mode"
                    label="Snooze for 24 hours"
                    checked={dismissMode === 'snooze'}
                    onChange={() => setDismissMode('snooze')}
                />
                <Form.Check
                    type="radio"
                    id="skip-dismiss-permanent"
                    name="skip-dismiss-mode"
                    label="Don't show again until the next calculation"
                    checked={dismissMode === 'dismiss'}
                    onChange={() => setDismissMode('dismiss')}
                />
                <small className="text-muted d-block mt-2">
                    Either way, it shows again when the run is next calculated or recalculated if this
                    employee is still skipped.
                </small>
            </ActionConfirmModal>
        </div>
    );
};

export default PayrollCalculationSkipsBanner;
