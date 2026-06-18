import { formatAmount } from '@/utils/numberFormatter';

/** Re-export the shared list normaliser so report components have one import. */
export { toArray } from '../../accounting-configuration/shared/normalize';

/** Format a money value (2dp). Mirrors voucher-management/helper.fmt. */
export const fmt = (v) => formatAmount(v);

/** Account picker label: "1100 - Cash & Bank". */
export const accountLabel = (a) =>
    [a?.code, a?.name].filter(Boolean).join(' - ') || a?.full_path || String(a?.id ?? '');

/** YYYY-MM-DD for an arbitrary Date. */
const iso = (d) => d.toISOString().slice(0, 10);

/**
 * Default reporting window: today → today.
 * The movement / ledger endpoints need a start_date, so we never start empty.
 */
export const defaultDateRange = () => {
    const today = iso(new Date());
    return {
        start_date: today,
        end_date: today,
    };
};
