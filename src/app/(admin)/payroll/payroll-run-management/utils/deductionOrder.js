/**
 * Ordering the sheet's deduction columns by the order payroll actually applied them.
 *
 * The deduction breakdowns arrive as `{description: amount}` objects. On the server they
 * are stored in Postgres `jsonb`, which does **not** preserve key insertion order — it
 * sorts keys by length and then by bytes. So `Object.keys(record.loan_deductions)` gives an
 * order that means nothing: not the order the engine deducted them, not alphabetical,
 * nothing an operator can reason about. Every record can hand back a different one.
 *
 * The order therefore cannot be derived here. The backend recovers it from the payroll
 * line items — whose auto-increment ids preserve the sequence permanently — and sends it on
 * each record as `deduction_order`, keyed by deduction family:
 *
 *     { attendance_deductions: [...], regular_deductions: [...], tax_deductions: [...],
 *       loan_deductions: [...], advance_deductions: [...], outstanding_deductions: [...] }
 *
 * Family order is a business rule (attendance → regular → tax → loan → advance →
 * outstanding recovery) and is already hard-coded in the column builder; what these helpers
 * fix is the order *within* each family.
 *
 * Mirrors `service_payroll/utils/utils_payroll/deductions/ordering.py`.
 */

/** The families, in the order the waterfall applies them. Matches DEDUCTION_FAMILY_ORDER. */
export const DEDUCTION_FAMILY_ORDER = [
    'attendance_deductions',
    'regular_deductions',
    'tax_deductions',
    'loan_deductions',
    'advance_deductions',
    'outstanding_deductions',
];

/**
 * Merge the per-record `deduction_order` payloads into one order for the whole sheet.
 *
 * Records are merged rather than one being picked, because a deduction only some employees
 * carry appears only on their records — taking the first record's order alone would drop
 * every column the first employee happens not to have. First appearance wins, which
 * reproduces the server's "rank by lowest line-item id" rule for the common case.
 */
export const mergeDeductionOrder = (records = []) => {
    const merged = {};
    DEDUCTION_FAMILY_ORDER.forEach((family) => { merged[family] = []; });

    records.forEach((record) => {
        const order = record?.deduction_order;
        if (!order) return;

        DEDUCTION_FAMILY_ORDER.forEach((family) => {
            const keys = order[family];
            if (!Array.isArray(keys)) return;
            const target = merged[family];
            keys.forEach((key) => {
                if (!target.includes(key)) target.push(key);
            });
        });
    });

    return merged;
};

/**
 * Sort `keys` into `orderedKeys` order.
 *
 * Anything `orderedKeys` does not know about — a column typed in by hand, or a record
 * calculated before the backend started reporting the order — keeps a stable alphabetical
 * position at the end. Never dropped, and never reshuffled between renders.
 */
export const orderWithinFamily = (keys = [], orderedKeys = []) => {
    const position = new Map(orderedKeys.map((key, index) => [key, index]));
    const unknown = orderedKeys.length;

    return [...keys].sort((a, b) => {
        const pa = position.has(a) ? position.get(a) : unknown;
        const pb = position.has(b) ? position.get(b) : unknown;
        if (pa !== pb) return pa - pb;
        return String(a).localeCompare(String(b));
    });
};

/**
 * The carried-forward mirror of a deduction, as the engine names it.
 *
 * `outstanding_deductions_for_current_month` holds this month's shortfall keyed
 * `"Outstanding <description>"`. It is not a family of its own — it mirrors whichever
 * family ran out of salary — so its columns follow their source's order.
 */
export const CARRIED_FORWARD_PREFIX = 'Outstanding ';

export const orderCarriedForward = (keys = [], mergedOrder = {}) => {
    const sourceOrder = DEDUCTION_FAMILY_ORDER.flatMap(
        (family) => (mergedOrder[family] || []).map((key) => `${CARRIED_FORWARD_PREFIX}${key}`)
    );
    return orderWithinFamily(keys, sourceOrder);
};
