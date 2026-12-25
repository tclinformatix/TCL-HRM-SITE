'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import {
  defineColumn,
  IconifyIcon,
  StatusBadge,
  formatDateText,
} from '@/core';

const EmployeeAvatar = ({ photo }) => {
  const [imgError, setImgError] = useState(false);

  if (!photo || imgError) {
    return (
      <div
        className="bg-body-tertiary rounded-circle d-flex align-items-center justify-content-center text-secondary border border-light-subtle"
        style={{ width: 36, height: 36 }}
      >
        <IconifyIcon icon="solar:user-broken" className="fs-18" />
      </div>
    );
  }

  return (
    <Image
      src={photo}
      alt=""
      width={36}
      height={36}
      className="rounded-circle object-fit-cover"
      onError={() => setImgError(true)}
      unoptimized
    />
  );
};

/**
 * Column definitions for the Employee Directory list table.
 */
export const useEmployeeTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'employee_id',
        label: 'ID',
        underlineOnHover: true,
        minWidth: 110,
        render: (val) => (
          <span className="fw-semibold font-monospace text-body">{val || '—'}</span>
        ),
      }),
      defineColumn({
        key: 'employee_full_name',
        label: 'Employee Info',
        minWidth: 230,
        render: (val, row) => {
          const contact = row?.employee_contact_number;
          const photo = row?.employee_photo_url;
          return (
            <div className="d-flex align-items-center gap-2">
              <div className="flex-shrink-0">
                <EmployeeAvatar photo={photo} />
              </div>
              <div className="d-flex flex-column text-truncate">
                <span className="fw-semibold text-body-emphasis fs-13 text-truncate">
                  {val || '—'}
                </span>
                {contact && <small className="text-muted fs-12">{contact}</small>}
              </div>
            </div>
          );
        },
      }),
      defineColumn({
        key: 'employee_department_name',
        label: 'Department',
        minWidth: 140,
        render: (val) => val || <span className="text-muted">Not Assigned</span>,
      }),
      defineColumn({
        key: 'employee_designation_name',
        label: 'Designation',
        minWidth: 140,
        render: (val) => val || <span className="text-muted">Not Assigned</span>,
      }),
      defineColumn({
        key: 'employee_working_location_name',
        label: 'Working Location',
        minWidth: 140,
        render: (val) => val || <span className="text-muted">Not Assigned</span>,
      }),
      defineColumn({
        key: 'employee_joining_date',
        label: 'Joining Date',
        align: 'center',
        minWidth: 120,
        render: (val) =>
          val ? (
            <span className="font-monospace fs-12">{formatDateText(val)}</span>
          ) : (
            <span className="text-muted">Not Specified</span>
          ),
      }),
      defineColumn({
        key: 'employee_status',
        label: 'Status',
        align: 'center',
        minWidth: 100,
        render: (val) => <StatusBadge value={val || 'Active'} />,
      }),
    ],
    []
  );

  return { columns };
};

export default useEmployeeTableConfig;
