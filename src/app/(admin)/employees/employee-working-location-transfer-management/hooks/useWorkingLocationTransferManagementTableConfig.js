import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';

export const useWorkingLocationTransferManagementTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee',
                label: 'Employee',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-semibold text-dark fs-13">
                            {row?.employee_details?.employee_full_name || '—'}
                        </span>
                        <div className="d-flex align-items-center gap-1 text-muted fs-11">
                            {row?.employee_details?.employee_id && (
                                <span className="font-monospace text-primary fw-medium">
                                    {row.employee_details.employee_id}
                                </span>
                            )}
                            {row?.employee_details?.employee_designation_name && (
                                <span>• {row.employee_details.employee_designation_name}</span>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                key: 'current_location',
                label: 'Current Location',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-medium text-dark fs-13">
                            {row?.current_location_details?.name || '—'}
                        </span>

                    </div>
                ),
            },
            {
                key: 'transferred_location',
                label: 'Transferred Location',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-semibold text-primary fs-13">
                            {row?.transferred_location_details?.name || '—'}
                        </span>

                    </div>
                ),
            },
            {
                key: 'transfer_date',
                label: 'Transfer Date',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="text-dark fs-12 font-monospace fw-medium">
                        {val ? formatDateText(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'transfer_applied',
                label: 'Applied',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (val ? 'Yes' : 'No'),
            },
            {
                key: 'status',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val, row) => {
                    const statusText = row?.status_display || val || 'Draft';
                    return <StatusBadge value={statusText} />;
                },
            },
            {
                key: 'created_at',
                label: 'Created At',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace">
                        {val ? formatDateText(val) : '—'}
                    </span>
                ),
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: can.view !== false,
                onClick: (row) => onView?.(row),
            },
            {
                key: 'history',
                label: 'Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can.auditView !== false || can.auditViewModel !== false,
                onClick: (row) => onHistory?.(row),
            },
        ],
        [can, onView, onHistory]
    );

    return { columns, actions };
};

export default useWorkingLocationTransferManagementTableConfig;
