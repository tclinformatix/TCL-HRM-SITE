import React from 'react';
import AppBadge from '@/components/ui/AppBadge';
import { defineColumn, isEmptyValue, renderEmptyCell, resolveNestedPath } from './utils';

/**
 * Standardized categorical pill badge column factory (Type, Origin, Priority, etc.).
 */
export const makeBadgeColumn = ({
  key,
  label,
  align = 'center',
  variant = 'primary',
  variantMap,
  labelMap,
  displayKey,
  size = 'sm',
  pill = false,
  dot = false,
  icon,
  badgeClassName = '',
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
        const displayFromRow = displayKey ? resolveNestedPath(row, displayKey) : undefined;
        const mappedLabel =
          labelMap && !isEmptyValue(val) ? labelMap[val] : undefined;
        const displayText = displayFromRow ?? mappedLabel ?? val;

        if (isEmptyValue(displayText)) {
          return renderEmptyCell(emptyText);
        }

        const resolvedVariant =
          typeof variant === 'function'
            ? variant(val, row)
            : (variantMap && !isEmptyValue(val) ? variantMap[val] : undefined) || variant;

        const resolvedIcon = typeof icon === 'function' ? icon(val, row) : icon;

        return (
          <AppBadge
            variant={resolvedVariant}
            size={size}
            pill={pill}
            dot={dot}
            icon={resolvedIcon}
            className={badgeClassName}
          >
            {displayText}
          </AppBadge>
        );
      },
    },
    colOverrides
  );

export default makeBadgeColumn;
