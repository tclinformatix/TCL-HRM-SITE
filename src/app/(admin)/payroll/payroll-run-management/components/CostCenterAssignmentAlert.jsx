'use client';

import React from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

/**
 * Warns that some employees have no cost centre, before a payroll run needs one.
 *
 * Every payroll journal line carries a cost centre, so an unassigned employee blocks the
 * whole run from reaching the ledger. Surfacing it on the run screen means it is fixed
 * during setup rather than discovered at approval or payment time.
 *
 * Renders nothing when there is nothing to fix, so it can sit unconditionally on the page.
 */
const CostCenterAssignmentAlert = ({
    loading = false,
    unassignedCount = 0,
    missingAccounts = [],
    onAssignClick,
    canAssign = true,
}) => {
    if (loading) {
        return (
            <Alert variant="light" className="d-flex align-items-center fs-13 py-2 mb-3">
                <Spinner animation="border" size="sm" className="me-2" />
                Checking payroll accounting setup…
            </Alert>
        );
    }

    const hasUnassigned = unassignedCount > 0;
    const hasMissingAccounts = missingAccounts.length > 0;
    if (!hasUnassigned && !hasMissingAccounts) return null;

    return (
        <Alert variant="warning" className="d-flex align-items-start gap-2 fs-13 mb-3">
            <IconifyIcon icon="bx:error-circle" className="fs-4 flex-shrink-0 mt-1" />
            <div className="flex-grow-1">
                <div className="fw-semibold mb-1">
                    Payroll cannot be posted to the ledger yet
                </div>

                {hasUnassigned && (
                    <div className="mb-1">
                        {unassignedCount} employee{unassignedCount === 1 ? '' : 's'} ha
                        {unassignedCount === 1 ? 's' : 've'} no cost centre. Payroll journal
                        lines need one, so these must be assigned before a run can be approved.
                        You are only asked once per employee.
                    </div>
                )}

                {hasMissingAccounts && (
                    <div className="mb-1">
                        Missing GL account{missingAccounts.length === 1 ? '' : 's'}:{' '}
                        <span className="font-monospace">{missingAccounts.join(', ')}</span>.
                        Set {missingAccounts.length === 1 ? 'it' : 'them'} under
                        Accounting&nbsp;&gt;&nbsp;Payroll Accounting Config.
                    </div>
                )}

                {hasUnassigned && canAssign && (
                    <AppButton
                        variant="warning"
                        size="sm"
                        className="mt-2"
                        icon="bx:link"
                        onClick={onAssignClick}
                    >
                        Assign cost centres
                    </AppButton>
                )}
            </div>
        </Alert>
    );
};

export default CostCenterAssignmentAlert;
