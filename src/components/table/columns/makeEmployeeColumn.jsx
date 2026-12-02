import React from 'react';
import EmployeeCell from '../EmployeeCell';
import { buildDetailHref, defineColumn } from './utils';

/**
 * Canonical Employee column factory built on `EmployeeCell`.
 * Enforces one unified visual hierarchy (`Name (ID)` + `Department • Designation`)
 * while supporting link resolution and custom payload extractors.
 */
export const makeEmployeeColumn = ({
  key = 'employee',
  label = 'Employee',
  align = 'start',
  getEmployee,
  basePath,
  companyId,
  getHref,
  getId,
  showId = true,
  showMeta = true,
  showStatus = false,
  showAvatar = false,
  subText,
  maxWidth = '280px',
  stopPropagation = false,
  ...colOverrides
} = {}) =>
  defineColumn(
    {
      key,
      label,
      align,
      render: (value, row) => {
        const resolvedEmp =
          typeof getEmployee === 'function' ? getEmployee(row, value) : undefined;
        const resolvedId = typeof getId === 'function' ? getId(row) : row?.id;
        const explicitHref = typeof getHref === 'function' ? getHref(row) : undefined;
        const resolvedHref = buildDetailHref({
          href: explicitHref,
          basePath,
          id: resolvedId,
          companyId,
        });
        const resolvedSubText =
          typeof subText === 'function' ? subText(row, resolvedEmp) : subText;

        return (
          <EmployeeCell
            employee={resolvedEmp}
            row={row}
            href={resolvedHref}
            basePath={resolvedHref ? undefined : basePath}
            id={resolvedId}
            showId={showId}
            showMeta={showMeta}
            showStatus={showStatus}
            showAvatar={showAvatar}
            subText={resolvedSubText}
            maxWidth={maxWidth}
            stopPropagation={stopPropagation}
          />
        );
      },
    },
    colOverrides
  );

export default makeEmployeeColumn;
