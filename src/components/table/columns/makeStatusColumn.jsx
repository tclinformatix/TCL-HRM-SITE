import React from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import { defineColumn, isEmptyValue, renderEmptyCell } from './utils';

/**
 * Standardized StatusBadge column factory with automatic `status_display` resolution.
 */
export const makeStatusColumn = ({
  key = 'status',
  label = 'Status',
  align = 'center',
  displayKey = 'status_display',
  defaultValue,
  variant,
  emptyText = '—',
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
        const displayVal = displayKey ? row?.[displayKey] : undefined;
        const effectiveValue = !isEmptyValue(val) ? val : defaultValue;

        if (isEmptyValue(effectiveValue) && isEmptyValue(displayVal)) {
          return renderEmptyCell(emptyText);
        }

        const resolvedVariant =
          typeof variant === 'function' ? variant(effectiveValue, row) : variant;

        return (
          <StatusBadge
            value={effectiveValue ?? displayVal}
            status_display={displayVal}
            variant={resolvedVariant}
          />
        );
      },
    },
    colOverrides
  );

export default makeStatusColumn;
