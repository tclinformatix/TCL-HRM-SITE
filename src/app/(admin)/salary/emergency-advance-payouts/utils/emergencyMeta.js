/**
 * Labels, colours and icons shared by the Emergency Advance & Early Payouts screens and
 * the payroll warnings, so a status or a next step reads the same everywhere.
 */

export const STATUS_VARIANT = {
    UNRESOLVED: 'warning',
    IN_PROGRESS: 'info',
    RESOLVED: 'success',
};

export const ROUTE_META = {
    PAYROLL: { label: 'Payroll', icon: 'solar:wallet-money-broken', variant: 'success' },
    ADVANCE: { label: 'Salary Advance', icon: 'solar:hand-money-broken', variant: 'primary' },
};

/** The one thing to do next on a record — the server decides which. */
export const NEXT_ACTION_META = {
    PAY_FROM_PAYROLL: { label: 'Pay from payroll', icon: 'solar:card-send-broken', variant: 'success' },
    START_ADVANCE: { label: 'Raise salary advance', icon: 'solar:hand-money-broken', variant: 'primary' },
    SUBMIT_ADVANCE: { label: 'Submit advance', icon: 'solar:plain-broken', variant: 'primary' },
    AWAIT_APPROVAL: { label: 'Awaiting approval', icon: 'solar:hourglass-broken', variant: 'info' },
    DISBURSE_ADVANCE: { label: 'Disburse advance', icon: 'solar:card-send-broken', variant: 'success' },
    CONVERT_ADVANCE: { label: 'Convert advance to salary payment', icon: 'solar:wallet-money-broken', variant: 'primary' },
    BLOCKED: { label: 'Blocked', icon: 'solar:forbidden-circle-broken', variant: 'danger' },
    NONE: { label: 'Resolved', icon: 'solar:check-circle-broken', variant: 'secondary' },
};

/**
 * Next steps the list can jump straight into: clicking the chip opens the record with
 * `?open=<flag>`, and the detail page opens that step's modal on arrival.
 */
export const NEXT_ACTION_SHORTCUTS = {
    PAY_FROM_PAYROLL: 'pay-from-payroll',
    START_ADVANCE: 'start-advance',
    DISBURSE_ADVANCE: 'disburse-advance',
};

/**
 * Next steps the list can take for several records at once. Offered only while the Next Step
 * filter is set to one of them: the filter decides the action, and only rows whose next step
 * is that one can be ticked.
 */
export const BULK_ACTIONS = {
    PAY_FROM_PAYROLL: {
        selectLabel: 'Select to Pay',
        actionLabel: 'Pay Selected from Payroll',
        icon: 'solar:card-send-broken',
        variant: 'success',
        ineligibleTitle: 'Only a request whose next step is "Pay from payroll" can be paid here.',
    },
    START_ADVANCE: {
        selectLabel: 'Select to Raise Advances',
        actionLabel: 'Raise Selected Advances',
        icon: 'solar:hand-money-broken',
        variant: 'primary',
        ineligibleTitle: 'Only a request whose next step is "Raise salary advance" can be raised here.',
    },
    DISBURSE_ADVANCE: {
        selectLabel: 'Select to Disburse',
        actionLabel: 'Disburse Selected Advances',
        icon: 'solar:card-send-broken',
        variant: 'success',
        ineligibleTitle: 'Only a request whose next step is "Disburse advance" can be disbursed here.',
    },
};

export const RUN_STATUS_LABEL = {
    NO_RUN: 'Not calculated',
    DRAFT: 'Payroll draft',
    CALCULATED: 'Payroll calculated',
    FINALIZED: 'Payroll finalized',
    APPROVED: 'Payroll approved',
    PAID: 'Paid',
};

export const runStatusLabel = (status) => RUN_STATUS_LABEL[status || 'NO_RUN'] || status;


/** A pay period from `utils?pay_period=true&scope=create` as a dropdown option. */
export const toPeriodOption = (period) => ({
    value: String(period.id),
    label: `${period.period_name} — ${runStatusLabel(period.payroll_run_status)}`,
});
