import React from 'react';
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
 * Standardized single-line plain text column factory with optional nested key fallbacks
 * and truncation.
 */
export const makeTextColumn = ({
  key,
  label,
  align = 'start',
  tone = 'default',
  weight = 'normal',
  size = '13',
  fallbackKeys = [],
  maxWidth,
  truncate = false,
  emptyText = '—',
  getValue,
  ...colOverrides
} = {}) => {
  const effectiveGetValue =
    typeof getValue === 'function'
      ? getValue
      : (row, rawValue) => {
          if (!isEmptyValue(rawValue)) return rawValue;
          const keys = Array.isArray(fallbackKeys) ? fallbackKeys : [fallbackKeys];
          for (const path of keys) {
            const candidate = resolveNestedPath(row, path);
            if (!isEmptyValue(candidate)) return candidate;
          }
          return rawValue;
        };

  return defineColumn(
    {
      key,
      label,
      align,
      getValue: effectiveGetValue,
      render: (val) => {
        if (isEmptyValue(val)) {
          return renderEmptyCell(emptyText);
        }

        const toneClass = TONE_CLASS_MAP[tone] || TONE_CLASS_MAP.default;
        const weightClass = WEIGHT_CLASS_MAP[weight] || WEIGHT_CLASS_MAP.normal;

        return (
          <span
            className={`${weightClass} ${toneClass} fs-${size} ${truncate ? 'd-inline-block text-truncate' : ''}`.trim()}
            style={maxWidth ? { maxWidth } : undefined}
            title={truncate && typeof val === 'string' ? val : undefined}
          >
            {val}
          </span>
        );
      },
    },
    colOverrides
  );
};
