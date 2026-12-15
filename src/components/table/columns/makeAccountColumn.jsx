import React from 'react';
import { defineColumn, isEmptyValue, renderEmptyCell, resolveNestedPath } from './utils';

/**
 * Standardized GL Account column factory.
 * Renders monospace account code paired with account name, with a consistent unmapped fallback.
 */
export const makeAccountColumn = ({
  key = 'gl_account_name',
  label = 'GL Account',
  align = 'start',
  codeKey = 'gl_account_code',
  nameKey,
  separator = ' — ',
  emptyText = '—',
  getEmptyNode,
  layout = 'inline',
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
        const code = codeKey ? resolveNestedPath(row, codeKey) : undefined;
        const name = nameKey ? resolveNestedPath(row, nameKey) : val;

        if (isEmptyValue(code) && isEmptyValue(name)) {
          return typeof getEmptyNode === 'function'
            ? getEmptyNode(row)
            : renderEmptyCell(emptyText);
        }

        if (layout === 'stacked') {
          return (
            <div className="d-flex flex-column">
              {!isEmptyValue(code) && (
                <span className="font-monospace fw-semibold text-body-emphasis fs-12">
                  {code}
                </span>
              )}
              {!isEmptyValue(name) && (
                <small className="text-muted fs-12">{name}</small>
              )}
            </div>
          );
        }

        return (
          <span className="fs-13 text-body-emphasis">
            {!isEmptyValue(code) && (
              <span className="font-monospace fw-semibold">{code}</span>
            )}
            {!isEmptyValue(code) && !isEmptyValue(name) && (
              <span className="text-muted">{separator}</span>
            )}
            {!isEmptyValue(name) && <span>{name}</span>}
          </span>
        );
      },
    },
    colOverrides
  );

export default makeAccountColumn;
