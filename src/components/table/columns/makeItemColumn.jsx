import React from 'react';
import { defineColumn, isEmptyValue, renderEmptyCell, resolveNestedPath } from './utils';

/**
 * Standardized ERP Item / Material column factory.
 * Displays item name stacked over optional monospace item code, UOM, or secondary metadata.
 */
export const makeItemColumn = ({
  key = 'item_name',
  label = 'Item',
  align = 'start',
  codeKey = 'item_code',
  uomKey,
  subtitleKey,
  getSubtitle,
  maxWidth,
  wrap = false,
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
        const code = codeKey ? resolveNestedPath(row, codeKey) : undefined;
        const uom = uomKey ? resolveNestedPath(row, uomKey) : undefined;
        const subtitle =
          typeof getSubtitle === 'function'
            ? getSubtitle(row, val)
            : subtitleKey
              ? resolveNestedPath(row, subtitleKey)
              : undefined;

        if (isEmptyValue(val) && isEmptyValue(code) && isEmptyValue(subtitle)) {
          return renderEmptyCell(emptyText);
        }

        const nameClasses = [
          'fw-medium text-body-emphasis fs-13',
          maxWidth && !wrap ? 'text-truncate' : '',
          wrap ? 'text-wrap text-break' : '',
        ]
          .filter(Boolean)
          .join(' ');

        const metaParts = [];
        if (!isEmptyValue(code)) {
          metaParts.push(
            <span key="code" className="font-monospace">
              {code}
            </span>
          );
        }
        if (!isEmptyValue(uom)) {
          metaParts.push(<span key="uom">{uom}</span>);
        }
        if (!isEmptyValue(subtitle)) {
          metaParts.push(<span key="sub">{subtitle}</span>);
        }

        return (
          <div
            className="d-flex flex-column"
            style={maxWidth ? { maxWidth } : undefined}
          >
            {!isEmptyValue(val) && (
              <span
                className={nameClasses}
                title={typeof val === 'string' && maxWidth && !wrap ? val : undefined}
              >
                {val}
              </span>
            )}
            {metaParts.length > 0 && (
              <small className="text-muted fs-11 d-inline-flex align-items-center gap-1 flex-wrap">
                {metaParts.map((part, idx) => (
                  <React.Fragment key={part.key || idx}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    {part}
                  </React.Fragment>
                ))}
              </small>
            )}
          </div>
        );
      },
    },
    colOverrides
  );

export default makeItemColumn;
