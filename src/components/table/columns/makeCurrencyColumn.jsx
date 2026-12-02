import React from 'react';
import { formatMoney } from '@/utils/numberFormatter';
import { defineColumn, isEmptyValue, renderEmptyCell, resolveNestedPath } from './utils';

const TONE_CLASS_MAP = {
  default: 'text-body-emphasis',
  primary: 'text-primary',
  secondary: 'text-secondary',
  success: 'text-success',
  danger: 'text-danger',
  warning: 'text-warning',
  muted: 'text-muted',
};

const WEIGHT_CLASS_MAP = {
  normal: 'fw-normal',
  medium: 'fw-medium',
  semibold: 'fw-semibold',
  bold: 'fw-bold',
};

/**
 * Standardized 2-decimal monetary column factory.
 * Supports non-negative default formatting, signed amounts (`allowNegative`),
 * and multi-currency rows (`currencyKey`).
 */
export const makeCurrencyColumn = ({
  key = 'amount',
  label = 'Amount',
  align = 'end',
  symbol = '৳',
  currencyKey,
  allowNegative = false,
  nullDisplay = '—',
  tone = 'default',
  weight = 'semibold',
  size = '13',
  suffix,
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

        const parsed = Number(val);
        if (!Number.isFinite(parsed)) {
          return renderEmptyCell(nullDisplay);
        }

        const effectiveNum = allowNegative ? parsed : Math.max(0, parsed);
        const isNegative = effectiveNum < 0;
        const absFormatted = formatMoney(Math.abs(effectiveNum));
        const rowCurrency = currencyKey ? resolveNestedPath(row, currencyKey) : undefined;

        let displayValue;
        if (rowCurrency) {
          displayValue = `${isNegative ? '-' : ''}${absFormatted} ${rowCurrency}`;
        } else if (symbol) {
          displayValue = `${isNegative ? '-' : ''}${symbol}${absFormatted}`;
        } else {
          displayValue = `${isNegative ? '-' : ''}${absFormatted}`;
        }

        const toneClass = TONE_CLASS_MAP[tone] || 'text-body-emphasis';
        const weightClass = WEIGHT_CLASS_MAP[weight] || 'fw-semibold';
        const resolvedSuffix =
          typeof suffix === 'function' ? suffix(effectiveNum, row) : suffix;

        return (
          <span className={`${weightClass} ${toneClass} fs-${size} font-monospace`}>
            {displayValue}
            {resolvedSuffix ? (
              <span className="text-muted fs-11 fw-normal">{resolvedSuffix}</span>
            ) : null}
          </span>
        );
      },
    },
    colOverrides
  );

export default makeCurrencyColumn;
