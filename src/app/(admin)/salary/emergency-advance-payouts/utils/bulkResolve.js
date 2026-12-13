/**
 * Pure helpers for resolving several emergency records from the list — what the bulk modals
 * are fed, built from `bulk-resolution` (each record's live state), never from the list rows.
 */

/** A list row's or a resolution's next-step key (the list sends a key or `{ key }`). */
export const nextActionKey = (value) => (value && typeof value === 'object' ? value.key : value) || '';

/** Distinct payroll runs the selected list rows are paid from. */
export const runIdsOf = (rows = []) => [...new Set(rows.map((row) => row?.payroll?.run_id).filter(Boolean))];

/**
 * Split `bulk-resolution` results into those whose live next step is still `actionKey` and
 * those that moved on since the list was loaded (someone else acted on them).
 */
export const partitionByNextStep = (results = [], actionKey) => {
    const current = [];
    const stale = [];
    results.forEach((item) => {
        (nextActionKey(item?.resolution?.next_action) === actionKey ? current : stale).push(item);
    });
    return { current, stale };
};

/** Rows for `PayrollDisbursementModal`, keyed by employee id as the payroll window expects. */
export const toPayrollRows = (items = []) => items.map((item) => {
    const payroll = item.resolution?.payroll || {};
    return {
        id: item.employee_id,
        employee_full_name: item.employee_name,
        is_paid: payroll.is_paid,
        net_salary: payroll.net_salary,
        amount_paid: payroll.amount_paid,
        outstanding: payroll.outstanding,
        on_hold: payroll.on_hold,
        hold_reason: '',
        location_name: item.location_name || 'Unassigned',
        payment_method: '',
    };
});

/** `{ [employeeId]: amount }` for the records that pay less than the salary still owed. */
export const toPayrollInitialAmounts = (items = []) => {
    const amounts = {};
    items.forEach((item) => {
        const pay = item.resolution?.pay_amount;
        const owed = item.resolution?.payroll?.outstanding;
        if (pay != null && owed != null && Number(pay) < Number(owed)) {
            amounts[item.employee_id] = Number(pay).toFixed(2);
        }
    });
    return Object.keys(amounts).length ? amounts : null;
};

/** Rows for `BulkDisburseModal`: the advance each record waits on, and what is left of it. */
export const toAdvanceDisburseRows = (items = []) => items
    .filter((item) => item.resolution?.advance?.id)
    .map((item) => {
        const advance = item.resolution.advance;
        return {
            id: advance.id,
            employeeName: item.employee_name || '—',
            employeeId: item.employee_id || '',
            periodName: item.pay_period_name || '',
            outstanding: advance.outstanding_to_disburse ?? advance.advance_amount,
        };
    });

/**
 * The most a record's advance may be, or `null` for no limit: a record confirmed above the
 * limit is paid as recorded (the same rule as `StartAdvanceModal`).
 */
export const advanceMaxOf = (item) => {
    const max = item?.resolution?.headroom_evaluation?.headroom?.max_requestable;
    if (item?.over_cap_acknowledged || max == null) return null;
    return Number(max);
};

/** Rows for `BulkStartAdvanceModal`, each opening on the requested amount within its limit. */
export const toAdvanceRaiseRows = (items = []) => items.map((item) => {
    const requested = Number(item.amount || 0);
    const max = advanceMaxOf(item);
    return {
        id: item.id,
        employeeName: item.employee_name || '—',
        employeeId: item.employee_id || '',
        periodName: item.pay_period_name || '',
        requested,
        max,
        amount: String(max !== null ? Math.min(requested, max) : requested),
    };
});

/** Why an advance amount cannot be raised, or `null`. */
export const advanceAmountError = (raw, max) => {
    const value = String(raw ?? '').trim();
    if (!/^\d+(\.\d{1,2})?$/.test(value)) return 'Enter an amount with up to 2 decimals.';
    const amount = Number(value);
    if (!(amount > 0)) return 'Must be more than zero.';
    if (max !== null && max !== undefined && amount > max + 0.001) return 'Above the most this employee can take.';
    return null;
};

/** `"#12, #15"` - which records a refusal names. */
export const describeRowErrors = (rows = []) => rows
    .map((row) => `#${row.id}: ${row.error}`)
    .join(' · ');
