import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import Image from 'next/image';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const useEmployeeTableConfig = ({ onView, onDelete, onHistory }) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee_id',
                label: 'ID',
                underlineOnHover: true,
                render: (val) => (
                    <span className="fw-semibold font-monospace text-dark">
                        {val}
                    </span>
                ),
            },
            {
                key: 'employee_full_name',
                label: 'Employee Info',
                render: (val, row) => {
                    const contact = row?.employee_contact_number;
                    const photo = row?.employee_photo_url;
                    return (
                        <div className="d-flex align-items-center gap-2">
                            <div className="avatar-sm flex-shrink-0">
                                {photo ? (
                                    <Image
                                        src={photo}
                                        alt={val || 'Employee'}
                                        width={36}
                                        height={36}
                                        className="rounded-circle object-fit-cover"
                                    />
                                ) : (
                                    <div className="bg-light rounded-circle d-flex align-items-center justify-content-center text-secondary border border-light-subtle" style={{ width: 36, height: 36 }}>
                                        <IconifyIcon icon="solar:user-broken" className="fs-18" />
                                    </div>
                                )}
                            </div>
                            <div className="d-flex flex-column">
                                <span className="fw-semibold text-dark fs-13">
                                    {val || '—'}
                                </span>
                                {contact && (
                                    <small className="text-muted fs-12">
                                        {contact}
                                    </small>
                                )}
                            </div>
                        </div>
                    );
                },
            },
            {
                key: 'employee_department_name',
                label: 'Department',
                render: (val) => <span className="text-dark fs-13">{val || '—'}</span>,
            },
            {
                key: 'employee_designation_name',
                label: 'Designation',
                render: (val) => <span className="text-muted fs-13 fw-medium">{val || '—'}</span>,
            },
            {
                key: 'employee_working_location_name',
                label: 'Working Location',
                render: (val) => (
                    <span className="text-muted fs-13 d-inline-flex align-items-center gap-1">
                        <IconifyIcon icon="solar:map-point-broken" className="text-secondary fs-14" />
                        {val || '—'}
                    </span>
                ),
            },
            {
                key: 'employee_joining_date',
                label: 'Joining Date',
                render: (val) => (
                    <span className="text-dark fs-13 font-monospace">
                        {val || '—'}
                    </span>
                ),
            },
            {
                key: 'employee_status',
                label: 'Status',
                align: 'center',
                render: (val) => {
                    let bg = 'success';
                    if (val === 'Inactive') bg = 'secondary';
                    else if (val === 'On Leave') bg = 'warning';
                    else if (val === 'Resigned' || val === 'Terminated') bg = 'danger';
                    else if (val === 'Retired') bg = 'info';

                    return (
                        <Badge bg={bg} className="bg-opacity-10 text-dark-emphasis border border-light-subtle px-2 py-1 fs-12">
                            {val || 'Active'}
                        </Badge>
                    );
                },
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                onClick: onView,
            },
            {
                key: 'delete',
                onClick: onDelete,
            },
            {
                key: 'history',
                onClick: onHistory,
            },
        ],
        [onView, onDelete, onHistory]
    );

    return {
        columns,
        actions,
    };
};
