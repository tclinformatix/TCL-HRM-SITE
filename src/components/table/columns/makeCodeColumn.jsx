import React from 'react';
import CodeBadge from '@/components/ui/CodeBadge';
import TableLink from '../TableLink';
import { buildDetailHref, defineColumn, isEmptyValue, renderEmptyCell } from './utils';

/**
 * Standardized identifier / code column factory.
 * Renders either `CodeBadge` (`asBadge: true`) or bold monospace text,
 * with `copyable: true` and optional navigation enabled cleanly.
 */
export const makeCodeColumn = ({
  key = 'code',
  label = 'Code',
  align = 'start',
  asBadge = true,
  copyable = true,
  basePath,
  companyId,
  getHref,
  getId,
  emptyText = '—',
  getValue,
  ...colOverrides
} = {}) =>
  defineColumn(
    {
      key,
      label,
      align,
      copyable,
      getValue,
      render: (val, row) => {
        if (isEmptyValue(val)) {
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

        const codeNode = asBadge ? (
          <CodeBadge value={val} />
        ) : (
          <span className="fw-semibold font-monospace text-body-emphasis fs-12">
            {val}
          </span>
        );

        if (!resolvedHref) {
          return codeNode;
        }

        return (
          <TableLink href={resolvedHref} variant="body-emphasis">
            {codeNode}
          </TableLink>
        );
      },
    },
    colOverrides
  );

export default makeCodeColumn;
