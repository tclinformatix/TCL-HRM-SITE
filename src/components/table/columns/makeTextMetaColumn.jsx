import React from 'react';
import { defineColumn, isEmptyValue, renderEmptyCell, resolveNestedPath } from './utils';

const PRIMARY_TONE_MAP = {
  default: 'text-body-emphasis',
  primary: 'text-primary',
  muted: 'text-muted',
};

/**
 * Standardized 2-line stacked metadata column (e.g. Designation + Department, Loan Type + Interest).
 */
export const makeTextMetaColumn = ({
  key,
  label,
  align = 'start',
  getPrimary,
  getSecondary,
  secondaryKey,
  primaryTone = 'default',
  maxWidth,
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
        const primary =
          typeof getPrimary === 'function' ? getPrimary(row, val) : val;
        const secondary =
          typeof getSecondary === 'function'
            ? getSecondary(row, val)
            : secondaryKey
              ? resolveNestedPath(row, secondaryKey)
              : undefined;

        if (isEmptyValue(primary) && isEmptyValue(secondary)) {
          return renderEmptyCell(emptyText);
        }

        const toneClass = PRIMARY_TONE_MAP[primaryTone] || 'text-body-emphasis';

        return (
          <div
            className="d-flex flex-column"
            style={maxWidth ? { maxWidth } : undefined}
          >
            {!isEmptyValue(primary) && (
              <span
                className={`fw-medium ${toneClass} fs-12 ${maxWidth ? 'text-truncate' : ''}`.trim()}
                title={typeof primary === 'string' && maxWidth ? primary : undefined}
              >
                {primary}
              </span>
            )}
            {!isEmptyValue(secondary) && (
              <span
                className={`text-muted fs-11 ${maxWidth ? 'text-truncate' : ''}`.trim()}
                title={typeof secondary === 'string' && maxWidth ? secondary : undefined}
              >
                {secondary}
              </span>
            )}
          </div>
        );
      },
    },
    colOverrides
  );

export default makeTextMetaColumn;
