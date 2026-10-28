'use client';

import React from 'react';
import TableLink from './TableLink';

/**
 * Universal EmployeeCell Component
 *
 * Enterprise table cell primitive for consistently rendering employee identity,
 * ID badge, and department/designation metadata across all HRM and ERP tables.
 *
 * @param {object} props
 * @param {object} [props.employee] - Explicit employee object (e.g. `row.employee_details` or `row.employee`)
 * @param {object} [props.row] - Full table row object (auto-extracts employee_details, employee, or root)
 * @param {string} [props.name] - Explicit employee full name override
 * @param {string|number} [props.employeeId] - Explicit employee ID override
 * @param {string} [props.department] - Explicit department override
 * @param {string} [props.designation] - Explicit designation override
 * @param {React.ReactNode} [props.subText] - Custom secondary metadata override
 * @param {string|number} [props.maxWidth='280px'] - Maximum width for subtext truncation
 * @param {boolean} [props.showId=true] - Whether to show the `(EMP-ID)` badge
 * @param {boolean} [props.showMeta=true] - Whether to show department • designation
 * @param {string} [props.basePath] - If provided, wraps employee name in TableLink pointing to `${basePath}/${id}`
 * @param {string|number} [props.id] - Entity record ID for TableLink navigation
 * @param {string} [props.href] - Explicit destination link
 * @param {string} [props.className=''] - Additional class name for container
 */
export default function EmployeeCell({
  employee,
  row,
  name,
  employeeId,
  department,
  designation,
  subText,
  maxWidth = '280px',
  showId = true,
  showMeta = true,
  basePath,
  id,
  href,
  className = '',
}) {
  const emp =
    employee ||
    row?.employee_details ||
    row?.employee ||
    row?.operator_information ||
    row ||
    {};

  const resolvedName =
    name ||
    emp?.employee_full_name ||
    emp?.full_name ||
    emp?.name ||
    '';

  const resolvedId =
    employeeId ||
    emp?.employee_id ||
    emp?.employee_code ||
    emp?.code ||
    '';

  const resolvedDept =
    department ||
    emp?.employee_department_name ||
    emp?.department_name ||
    emp?.department?.name ||
    emp?.employee_department ||
    '';

  const resolvedDesig =
    designation ||
    emp?.employee_designation_name ||
    emp?.designation_name ||
    emp?.designation?.title ||
    emp?.employee_designation ||
    '';

  const resolvedSubText =
    subText !== undefined
      ? subText
      : [resolvedDept, resolvedDesig].filter(Boolean).join(' • ');

  const titleNode = (
    <span className="fw-semibold text-dark fs-13">
      {resolvedName || '—'}
      {showId && resolvedId && (
        <span className="text-muted font-monospace fs-11 ms-1 fw-normal">
          ({resolvedId})
        </span>
      )}
    </span>
  );

  const isLinkable = Boolean(href || (basePath && (id || row?.id)));
  const linkId = id ?? row?.id;

  return (
    <div className={`d-flex flex-column ${className}`.trim()}>
      {isLinkable ? (
        <TableLink href={href} basePath={basePath} id={linkId} variant="dark">
          {titleNode}
        </TableLink>
      ) : (
        titleNode
      )}

      {showMeta && resolvedSubText && (
        <span
          className="text-muted fs-11 text-truncate"
          style={maxWidth ? { maxWidth } : undefined}
          title={typeof resolvedSubText === 'string' ? resolvedSubText : undefined}
        >
          {resolvedSubText}
        </span>
      )}
    </div>
  );
}
