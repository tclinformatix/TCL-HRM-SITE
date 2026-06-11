import { formatAmount } from '@/utils/numberFormatter';

/** Re-export the shared list normaliser so report components have one import. */
export { toArray } from '../../accounting-configuration/shared/normalize';

/** Format a money value (2dp). Mirrors voucher-management/helper.fmt. */
export const fmt = (v) => formatAmount(v);

/** Build a {value,label} option list. Mirrors voucher-management/helper.toOpt. */
export const toOpt = (arr, getValue, getLabel) => arr.map((i) => ({ value: getValue(i), label: getLabel(i) }));

/** Account picker label: "1100 - Cash & Bank". */
export const accountLabel = (a) =>
    [a?.code, a?.name].filter(Boolean).join(' - ') || a?.full_path || String(a?.id ?? '');

/** YYYY-MM-DD for an arbitrary Date. */
const iso = (d) => d.toISOString().slice(0, 10);

/**
 * Sensible default reporting window: 1st of the current calendar year → today.
 * The movement / ledger endpoints need a start_date, so we never start empty.
 */
export const defaultDateRange = () => {
    const now = new Date();
    return {
        start_date: iso(new Date(now.getFullYear(), 0, 1)),
        end_date: iso(now),
    };
};

/** A child-row's balances are considered "empty" when nothing moved and no opening/closing. */
export const isZeroRow = (b) =>
    Number(b?.opening_balance) === 0 &&
    Number(b?.total_debit) === 0 &&
    Number(b?.total_credit) === 0 &&
    Number(b?.closing_balance) === 0;
