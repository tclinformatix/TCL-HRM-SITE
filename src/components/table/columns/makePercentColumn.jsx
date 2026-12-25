import React from 'react';
import AppBadge from '@/components/ui/AppBadge';
import { defineColumn, isEmptyValue, renderEmptyCell } from './utils';

/**
 * Standardized percentage column factory.
 */
export const makePercentColumn = ({
  key = 'percentage',
  label = '%',
  align = 'center',
  decimals = 2,
  showPlus = false,
  asBadge = false,
  badgeVariant = 'primary',
  badgeSize = 'sm',
  nullDisplay = '—',
  getValue,
  ...colOverrides
} = {}) =>
  defineColumn(
    {
      key,
      label,
      align,
      getValue,
      render: (val, row) => {
        if (isEmptyValue(val)) {
          return renderEmptyCell(nullDisplay);
        }

        const numeric = Number(val);
        if (!Number.isFinite(numeric)) {
          return renderEmptyCell(nullDisplay);
        }

        const sign = showPlus && numeric > 0 ? '+' : '';
        const formatted = `${sign}${numeric.toFixed(decimals)}%`;

        if (asBadge) {
          const resolvedVariant =
            typeof badgeVariant === 'function' ? badgeVariant(numeric, row) : badgeVariant;
          return (
            <AppBadge variant={resolvedVariant} size={badgeSize} className="font-monospace">
              {formatted}
            </AppBadge>
          );
        }

        return (
          <span className="fw-medium text-body-emphasis fs-12 font-monospace">
            {formatted}
          </span>
        );
      },
    },
    colOverrides
  );

export default makePercentColumn;
