import React from 'react';
import AppBadge from '@/components/ui/AppBadge';
import { formatNumber } from '@/utils/numberFormatter';
import { defineColumn, isEmptyValue, renderEmptyCell, resolveNestedPath } from './utils';

/**
 * Standardized numeric / quantity column factory.
 * Uses 3 decimals by default for ERP inventory/BOQ quantities, or `decimals: 0` for integer counts.
 */
export const makeQuantityColumn = ({
  key = 'quantity',
  label = 'Quantity',
  align = 'end',
  decimals = 3,
  maxDecimals,
  unit,
  unitKey,
  asBadge = false,
  badgeVariant = 'secondary',
  badgeSize = 'sm',
  icon,
  badgeClassName = '',
  nullDisplay = '—',
  weight = 'medium',
  tone = 'default',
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

        const formatted = formatNumber(numeric, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: maxDecimals ?? decimals,
        });

        const resolvedUnit =
          typeof unit === 'function'
            ? unit(numeric, row)
            : unit ?? (unitKey ? resolveNestedPath(row, unitKey) : undefined);

        const text = resolvedUnit ? `${formatted} ${resolvedUnit}` : formatted;

        if (asBadge) {
          const resolvedVariant =
            typeof badgeVariant === 'function' ? badgeVariant(numeric, row) : badgeVariant;
          const resolvedIcon = typeof icon === 'function' ? icon(numeric, row) : icon;
          return (
            <AppBadge
              variant={resolvedVariant}
              size={badgeSize}
              icon={resolvedIcon}
              className={`font-monospace ${badgeClassName}`.trim()}
            >
              {text}
            </AppBadge>
          );
        }

        const toneClass =
          {
            default: 'text-body-emphasis',
            muted: 'text-muted',
            secondary: 'text-secondary',
            danger: 'text-danger',
            warning: 'text-warning',
            success: 'text-success',
            primary: 'text-primary',
          }[tone] || 'text-body-emphasis';

        return (
          <span className={`fw-${weight} ${toneClass} fs-12 font-monospace`}>
            {text}
          </span>
        );
      },
    },
    colOverrides
  );

export default makeQuantityColumn;
