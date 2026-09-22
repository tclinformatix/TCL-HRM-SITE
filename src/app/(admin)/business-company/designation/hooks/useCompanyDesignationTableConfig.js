import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import formatDateText from '@/utils/formatDateText';

export const useCompanyDesignationTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'title',
                label: 'Designation Title',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                minWidth: 200,
                whiteSpace: 'normal',
                render: (value, row) => (
                    <div className="d-flex flex-column text-wrap">
                        <span className="fw-semibold text-dark fs-13">
                            {value || row?.title || '—'}
                        </span>
                        {row?.description && (
                            <small className="text-muted text-wrap mt-0.5" style={{ maxWidth: 300 }}>
                                {row.description}
                            </small>
                        )}
                    </div>
                ),
            },
            {
                key: 'designation_code',
                label: 'Code',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                minWidth: 120,
                render: (value) => (
                    <span className="badge bg-light text-dark border font-monospace fs-11 fw-normal px-2 py-1">
                        {value || '—'}
                    </span>
                ),
            },
            {
                key: 'designation_weight',
                label: 'Weight',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                minWidth: 80,
                render: (value) => (
                    <span className="badge bg-secondary-subtle text-secondary font-monospace fs-12 fw-medium px-2 py-1">
                        {value !== undefined && value !== null && value !== '' ? value : 0}
                    </span>
                ),
            },
            {
                key: 'is_management',
                label: 'Management',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                minWidth: 120,
                render: (value) => (
                    value ? (
                        <Badge bg="primary" className="badge-soft-primary fs-11 fw-medium px-2 py-1">
                            Management
                        </Badge>
                    ) : (
                        <span className="text-muted fs-12">No</span>
                    )
                ),
            },
            {
                key: 'is_executive',
                label: 'Executive',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                minWidth: 120,
                render: (value) => (
                    value ? (
                        <Badge bg="warning" className="badge-soft-warning fs-11 fw-medium px-2 py-1">
                            Executive
                        </Badge>
                    ) : (
                        <span className="text-muted fs-12">No</span>
                    )
                ),
            },
            {
                key: 'employee_count',
                label: 'Employees',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                minWidth: 100,
                render: (value) => (
                    <Badge bg="info" className="badge-soft-info fs-11 fw-semibold px-2 py-1">
                        {value || 0}
                    </Badge>
                ),
            },
            {
                key: 'created_at',
                label: 'Created At',
                headerClassName: 'text-start',
                className: 'text-start',
                minWidth: 120,
                render: (value) => (
                    <span className="text-muted fs-12 font-monospace">
                        {value ? formatDateText(value) : '—'}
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
                label: 'Record Audit History',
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

export default useCompanyDesignationTableConfig;
