import { useMemo } from 'react';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';

/**
 * Columns and row actions for the reporting-lines table.
 *
 * Mirrors `employee-list/hooks/useEmployeeTableConfig` so the two tables read the
 * same way; `SmartTableSection` handles the rest.
 */
export const useHierarchyTableConfig = ({ onView, onEdit, onDelete, onDeactivate, onHistory, onGraph }) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee',
                label: 'Employee',
                underlineOnHover: true,
                render: (val, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-semibold text-dark fs-13">
                            {row?.employee_full_name || '—'}
                        </span>
                        <small className="text-muted font-monospace fs-12">{val}</small>
                    </div>
                ),
            },
            {
                key: 'employee_designation',
                label: 'Designation',
                render: (val) => <span className="text-muted fs-13 fw-medium">{val || '—'}</span>,
            },
            {
                key: 'manager',
                label: 'Reports To',
                render: (val, row) => {
                    if (!val) {
                        return <span className="text-muted fs-13 fst-italic">No manager</span>;
                    }
                    return (
                        <div className="d-flex flex-column">
                            <span className="fw-semibold text-dark fs-13">
                                {row?.manager_full_name || '—'}
                            </span>
                            <small className="text-muted fs-12">
                                {row?.manager_designation || val}
                            </small>
                        </div>
                    );
                },
            },
            {
                key: 'hierarchy_level',
                label: 'Level',
                align: 'center',
                render: (val) => (
                    <span className="badge bg-light text-dark border font-monospace">{val}</span>
                ),
            },
            {
                key: 'is_primary',
                label: 'Line Type',
                render: (val) => (
                    <span className={`fs-13 d-inline-flex align-items-center gap-1 ${val ? 'text-dark' : 'text-muted'}`}>
                        <IconifyIcon
                            icon={val ? 'solar:star-bold' : 'solar:star-broken'}
                            className={val ? 'text-warning fs-14' : 'text-secondary fs-14'}
                        />
                        {val ? 'Primary' : 'Secondary'}
                    </span>
                ),
            },
            {
                key: 'department_name',
                label: 'Department',
                render: (val) => <span className="text-dark fs-13">{val || '—'}</span>,
            },
            {
                key: 'is_active',
                label: 'Status',
                align: 'left',
                render: (val) => <StatusBadge value={val ? 'Active' : 'Inactive'} />,
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            { key: 'view', onClick: onView },
            {
                key: 'graph',
                label: 'View Graph',
                icon: 'solar:users-group-rounded-broken',
                onClick: onGraph,
                permission: 'view',
            },
            { key: 'edit', onClick: onEdit },
            {
                key: 'deactivate',
                label: 'Deactivate',
                icon: 'solar:forbidden-circle-broken',
                variant: 'warning',
                onClick: onDeactivate,
                permission: 'update',
                // A line that is already retired has nothing to retire.
                visibleWhen: (row) => Boolean(row?.is_active),
            },
            { key: 'delete', onClick: onDelete },
            { key: 'history', onClick: onHistory },
        ],
        [onView, onEdit, onDelete, onDeactivate, onHistory, onGraph]
    );

    return { columns, actions };
};

export default useHierarchyTableConfig;
