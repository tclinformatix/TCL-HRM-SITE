'use client';

import React, { useState } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableLink from './TableLink';

const isPlainObject = (value) =>
  value != null && typeof value === 'object' && !Array.isArray(value);

function EmployeeAvatarCell({ photo, name }) {
  const [imgError, setImgError] = useState(false);

  if (!photo || imgError) {
    return (
      <div
        className="bg-light-subtle rounded-circle d-flex align-items-center justify-content-center text-secondary border border-light-subtle flex-shrink-0"
        style={{ width: 34, height: 34 }}
      >
        <IconifyIcon icon="solar:user-broken" className="fs-16" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo}
      alt={name || 'Employee'}
      width={34}
      height={34}
      className="rounded-circle object-fit-cover flex-shrink-0 border border-light-subtle"
      onError={() => setImgError(true)}
    />
  );
}

/**
 * Universal EmployeeCell Component
 *
 * Canonical enterprise table cell primitive for rendering employee identity,
 * ID badge, optional status/avatar, and department • designation metadata.
 *
 * @param {object} props
 * @param {object} [props.employee] - Explicit employee object (e.g. `row.employee_details` or `row.employee`)
 * @param {object} [props.row] - Full table row object (auto-extracts employee_details, employee, operator_information, or root)
 * @param {string} [props.name] - Explicit employee full name override
 * @param {string|number} [props.employeeId] - Explicit employee ID override
 * @param {string} [props.department] - Explicit department override
 * @param {string} [props.designation] - Explicit designation override
 * @param {string} [props.status] - Explicit employee status override
 * @param {string} [props.photo] - Explicit employee photo URL override
 * @param {React.ReactNode} [props.subText] - Custom secondary metadata override
 * @param {string|number} [props.maxWidth='280px'] - Maximum width for subtext truncation
 * @param {boolean} [props.showId=true] - Whether to show the `(EMP-ID)` badge
 * @param {boolean} [props.showMeta=true] - Whether to show department • designation
 * @param {boolean} [props.showStatus=false] - Whether to show an inline StatusBadge next to the name
 * @param {boolean} [props.showAvatar=false] - Whether to show a circular avatar thumbnail
 * @param {string} [props.basePath] - If provided, wraps employee name in TableLink pointing to `${basePath}/${id}`
 * @param {string|number} [props.id] - Entity record ID for TableLink navigation
 * @param {string} [props.href] - Explicit destination link
 * @param {boolean} [props.stopPropagation=false] - Passed through to TableLink
 * @param {string} [props.className=''] - Additional class name for container
 */
export default function EmployeeCell({
  employee,
  row,
  name,
  employeeId,
  department,
  designation,
  status,
  photo,
  subText,
  maxWidth = '280px',
  showId = true,
  showMeta = true,
  showStatus = false,
  showAvatar = false,
  basePath,
  id,
  href,
  stopPropagation = false,
  className = '',
}) {
  const emp =
    (isPlainObject(employee) && employee) ||
    (isPlainObject(row?.employee_details) && row.employee_details) ||
    (isPlainObject(row?.employee) && row.employee) ||
    (isPlainObject(row?.operator_information) && row.operator_information) ||
    (isPlainObject(row) && row) ||
    {};

  const resolvedName =
    name ||
    emp?.employee_full_name ||
    emp?.full_name ||
    emp?.employee_name ||
    emp?.name ||
    '';

  const resolvedId =
    employeeId ||
    emp?.employee_id ||
    emp?.employee_id_display ||
    emp?.employee_code ||
    emp?.code ||
    (typeof row?.employee === 'string' || typeof row?.employee === 'number'
      ? row.employee
      : '') ||
    '';

  const resolvedDept =
    department ||
    emp?.employee_department_name ||
    emp?.department_name ||
    emp?.department?.name ||
    emp?.employee_department ||
    (typeof emp?.department === 'string' ? emp.department : '') ||
    '';

  const resolvedDesig =
    designation ||
    emp?.employee_designation_name ||
    emp?.designation_name ||
    emp?.designation?.title ||
    emp?.employee_designation ||
    (typeof emp?.designation === 'string' ? emp.designation : '') ||
    '';

  const resolvedStatus =
    status !== undefined ? status : emp?.employee_status || emp?.status || '';

  const resolvedPhoto =
    photo !== undefined
      ? photo
      : emp?.employee_photo_url || emp?.photo_url || emp?.avatar || '';

  const resolvedSubText =
    subText !== undefined
      ? subText
      : [resolvedDept, resolvedDesig].filter(Boolean).join(' • ');

  const linkId = id ?? row?.id;
  const hasLinkId = linkId !== undefined && linkId !== null && linkId !== '';
  const isLinkable = Boolean(href || (basePath && hasLinkId));

  const titleInner = (
    <span className="fw-semibold text-body-emphasis fs-13">
      {resolvedName || '—'}
      {showId && resolvedId && (
        <span className="text-muted font-monospace fs-11 ms-1 fw-normal">
          ({resolvedId})
        </span>
      )}
    </span>
  );

  const primaryRow = (
    <div className="d-flex align-items-center flex-wrap gap-2 row-gap-1">
      {isLinkable ? (
        <TableLink
          href={href}
          basePath={basePath}
          id={linkId}
          variant="body-emphasis"
          stopPropagation={stopPropagation}
        >
          {titleInner}
        </TableLink>
      ) : (
        titleInner
      )}
      {showStatus && resolvedStatus && <StatusBadge value={resolvedStatus} />}
    </div>
  );

  const detailsNode = (
    <div className={`d-flex flex-column ${!showAvatar ? className : ''}`.trim()}>
      {primaryRow}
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

  if (!showAvatar) {
    return detailsNode;
  }

  return (
    <div className={`d-flex align-items-center gap-2 ${className}`.trim()}>
      <EmployeeAvatarCell photo={resolvedPhoto} name={resolvedName} />
      {detailsNode}
    </div>
  );
}

EmployeeCell.isInteractiveCell = (props = {}) => {
  const linkId = props.id ?? props.row?.id;
  const hasLinkId = linkId !== undefined && linkId !== null && linkId !== '';
  return Boolean(props.href || (props.basePath && hasLinkId));
};
