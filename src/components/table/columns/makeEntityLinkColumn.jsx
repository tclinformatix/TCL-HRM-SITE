import React from 'react';
import TableLink from '../TableLink';
import {
  buildDetailHref,
  defineColumn,
  isEmptyValue,
  renderEmptyCell,
  resolveNestedPath,
} from './utils';

/**
 * Standardized entity navigation column built on `TableLink`.
 */
export const makeEntityLinkColumn = ({
  key = 'name',
  label = 'Name',
  align = 'start',
  basePath,
  companyId,
  getHref,
  getId,
  getLabel,
  subTextKey,
  getSubText,
  subTextTruncate = 240,
  variant = 'primary',
  stopPropagation = false,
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
        const resolvedLabel =
          typeof getLabel === 'function' ? getLabel(row, val) : val;
        const resolvedSubText =
          typeof getSubText === 'function'
            ? getSubText(row, val)
            : subTextKey
              ? resolveNestedPath(row, subTextKey)
              : undefined;

        if (isEmptyValue(resolvedLabel) && isEmptyValue(resolvedSubText)) {
          return renderEmptyCell(emptyText);
        }

        const resolvedId = typeof getId === 'function' ? getId(row) : row?.id;
        const explicitHref = typeof getHref === 'function' ? getHref(row) : undefined;
        const resolvedHref = buildDetailHref({
          href: explicitHref,
          basePath,
          id: resolvedId,
          companyId,
        });

        return (
          <TableLink
            href={resolvedHref}
            basePath={resolvedHref ? undefined : basePath}
            id={resolvedId}
            subText={resolvedSubText}
            subTextTruncate={subTextTruncate}
            variant={variant}
            stopPropagation={stopPropagation}
          >
            {!isEmptyValue(resolvedLabel) ? resolvedLabel : emptyText}
          </TableLink>
        );
      },
    },
    colOverrides
  );

export default makeEntityLinkColumn;
