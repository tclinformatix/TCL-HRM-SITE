/**
 * The deduction waterfall, replayed in the browser so an edited row shows the figures the
 * server will save.
 *
 * Mirrors `service_payroll/utils/utils_payroll/calculation/waterfall.py`
 * (`run_deduction_waterfall` and `STAGE_PLANS`). The server stays the authority: the save
 * response replaces the row. This exists so the row does not show a net that is wrong until
 * that round trip — which, without it, is exactly the rows that matter: the ones where the
 * salary runs out and the order decides who is paid.
 *
 * Deduction policy v2 (the client's serial):
 *
 *     attendance → [carried attendance] → carried TDS → TDS → carried Mess → Mess
 *     → carried other → other regular → carried Loan → Loan → carried Advance → Advance
 *     → [unclassified carried]
 *
 * v1 (runs calculated before it): attendance → regular → tax → loan → advance → every
 * carried arrear last.
 *
 * The rule at every stage: deduct in full while salary is left; the first item that does
 * not fit is part-paid and the rest of it carried; once something has gone short every
 * later current item is carried whole and no further arrear is collected (it stays owed on
 * the row that raised it).
 */

export const FAMILY = {
    ATTENDANCE: 'ATTENDANCE',
    TAX: 'TAX',
    MESS: 'MESS',
    OTHER_REGULAR: 'OTHER_REGULAR',
    LOAN: 'LOAN',
    ADVANCE: 'ADVANCE',
    UNCLASSIFIED: 'UNCLASSIFIED',
};

const CURRENT = 'CURRENT';
const CARRIED = 'CARRIED';

export const STAGE_PLANS = {
    1: [
        ['ATTENDANCE', CURRENT], ['REGULAR', CURRENT], ['TAX', CURRENT], ['LOAN', CURRENT],
        ['ADVANCE', CURRENT], ['ALL', CARRIED],
    ],
    2: [
        ['ATTENDANCE', CURRENT], ['ATTENDANCE', CARRIED], ['TAX', CARRIED], ['TAX', CURRENT],
        ['MESS', CARRIED], ['MESS', CURRENT], ['OTHER_REGULAR', CARRIED], ['OTHER_REGULAR', CURRENT],
        ['LOAN', CARRIED], ['LOAN', CURRENT], ['ADVANCE', CARRIED], ['ADVANCE', CURRENT],
        ['UNCLASSIFIED', CARRIED],
    ],
};

/** The description the engine gives the monthly tax line item (and so its carried key). */
export const TAX_DESCRIPTION = 'Monthly Tax Deduction From Salary';
const TAX_RECORD_KEY = 'Monthly Tax';
const ADVANCE_KEY = 'Advance Recovery';
const PREFIX = 'Outstanding ';

export const isMessFooding = (name) => String(name || '').trim().toLowerCase() === 'mess fooding';

const num = (value) => {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const round2 = (value) => Math.round(value * 100) / 100;

/**
 * Run the waterfall.
 *
 * @param {object} input
 * @param {number} input.gross
 * @param {number} [input.version=2]
 * @param {Array<[string, number]>} input.attendance  [description, amount] in order
 * @param {number} input.tax                          monthly tax due
 * @param {Array<[string, number]>} input.regular     [description, amount] in engine order
 * @param {Array<[string, number]>} input.loan
 * @param {number} input.advance                      advance recovery due this month
 * @param {object} input.arrears  {family: [[key, amount], ...]} owed coming in, oldest first
 * @returns {{paid, collected, carriedOut, carriedFamilies, net, totalDeductions}}
 */
export const runDeductionWaterfall = ({
    gross, version = 2, attendance = [], tax = 0, regular = [], loan = [], advance = 0,
    arrears = {},
}) => {
    let net = num(gross);
    let latched = false;
    let totalDeductions = 0;
    const paid = { attendance: {}, tax: {}, regular: {}, loan: {}, advance: {} };
    const collected = {};
    const carriedOut = {};
    const carriedFamilies = {};
    const owed = {};
    Object.entries(arrears || {}).forEach(([family, entries]) => {
        owed[family] = (entries || []).map(([key, amount]) => [key, num(amount)]);
    });

    const add = (bucket, key, amount) => { bucket[key] = round2((bucket[key] || 0) + amount); };
    const carry = (description, amount, family) => {
        if (amount <= 0) return;
        const key = `${PREFIX}${description}`;
        add(carriedOut, key, amount);
        if (!carriedFamilies[key]) carriedFamilies[key] = family;
    };

    const stage = (items, bucket, family, recordKey) => {
        items.forEach(([description, rawAmount]) => {
            const amount = num(rawAmount);
            if (amount <= 0) return;
            const target = recordKey || description;
            if (latched || net <= 0) {
                carry(description, amount, family);
                return;
            }
            if (amount <= net) {
                net -= amount;
                totalDeductions += amount;
                add(bucket, target, amount);
                return;
            }
            const part = net;
            net = 0;
            totalDeductions += part;
            add(bucket, target, part);
            carry(description, amount - part, family);
            latched = true;
        });
    };

    const collect = (families, latch) => {
        if (net <= 0) return;
        const order = families || Object.keys(owed);
        for (const family of order) {
            for (const entry of owed[family] || []) {
                if (net <= 0) return;
                const [key, amount] = entry;
                if (amount <= 0) continue;
                const take = Math.min(amount, net);
                net -= take;
                totalDeductions += take;
                entry[1] = amount - take;
                collected[family] = collected[family] || {};
                add(collected[family], `Paid ${key}`, take);
                if (take < amount) {
                    if (latch) latched = true;
                    return;
                }
            }
        }
    };

    const mess = regular.filter(([name]) => isMessFooding(name));
    const other = regular.filter(([name]) => !isMessFooding(name));

    (STAGE_PLANS[version] || STAGE_PLANS[2]).forEach(([family, kind]) => {
        if (kind === CARRIED) {
            if (family === 'ALL') {
                collect(null, false);
            } else if (!latched && net > 0) {
                collect([family], true);
            }
            return;
        }
        switch (family) {
            case 'ATTENDANCE': stage(attendance, paid.attendance, FAMILY.ATTENDANCE); break;
            case 'REGULAR':
                regular.forEach((item) => stage(
                    [item], paid.regular, isMessFooding(item[0]) ? FAMILY.MESS : FAMILY.OTHER_REGULAR,
                ));
                break;
            case 'MESS': stage(mess, paid.regular, FAMILY.MESS); break;
            case 'OTHER_REGULAR': stage(other, paid.regular, FAMILY.OTHER_REGULAR); break;
            case 'TAX': stage([[TAX_DESCRIPTION, tax]], paid.tax, FAMILY.TAX, TAX_RECORD_KEY); break;
            case 'LOAN': stage(loan, paid.loan, FAMILY.LOAN); break;
            case 'ADVANCE': stage([[ADVANCE_KEY, advance]], paid.advance, FAMILY.ADVANCE); break;
            default: break;
        }
    });

    return {
        paid,
        collected,
        carriedOut,
        carriedFamilies,
        net: round2(Math.max(0, net)),
        totalDeductions: round2(totalDeductions),
    };
};

/** `{family: total}` of what a record collected from earlier payrolls' arrears. */
export const carriedTotals = (record = {}) => {
    const byFamily = record.carried_by_family || {};
    const totals = {};
    Object.entries(byFamily).forEach(([family, keys]) => {
        totals[family] = Object.values(keys || {}).reduce((sum, v) => sum + num(v), 0);
    });
    return totals;
};
