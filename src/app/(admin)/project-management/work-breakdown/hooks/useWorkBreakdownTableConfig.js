import { useMemo } from 'react';
import { truncateText } from '@/utils/text';

/**
 * Reusable hook to construct column and action definitions for Work Breakdown tables.
 * Fully compatible with both TreeTableView and standard SmartTableSection (via backward compatibility params).
 */
export const useWorkBreakdownTableConfig = ({
    recordActions,
    can = {},
    onCreateChild,
    onEdit,
    // Backward compatibility for work-type details page
    onView,
    onDelete,
    onHistory,
}) => {
    const columns = useMemo(() => [
        {
            key: 'name',
            label: 'Work Breakdown',
            underlineOnHover: true,
            width: '35%',
            render: (value, row) => {
                const isRoot = !row?.level;
                return (
                    <span
                        className={`tree-table-hover-underline ${isRoot ? 'fw-semibold text-primary' : 'fw-medium text-dark'}`}
                        style={{ textDecoration: 'none' }}
                    >
                        {truncateText(value, 40)}
                    </span>
                );
            },
        },
        {
            key: 'code',
            label: 'Code',
            width: '15%',
            render: (value, row) => (
                <span
                    className="text-primary fw-semibold fs-14"
                    style={{ cursor: 'pointer', textDecoration: 'none' }}
                    onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
                    onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (recordActions?.handleView) {
                            recordActions.handleView(row);
                        } else {
                            onView?.(row);
                        }
                    }}
                >
                    {value || '—'}
                </span>
            ),
        },
        {
            key: 'work_type_name',
            label: 'Work Type',
            width: '18%',
            render: (value, row) => (
                <span className="text-muted fw-medium fs-13">
                    {truncateText(row.work_type_name || row.work_type || '—', 30)}
                </span>
            ),
        },
        {
            key: 'project',
            label: 'Project',
            width: '20%',
            render: (value, row) => (
                <div className="d-flex flex-column">
                    <span className="fw-semibold text-dark fs-13">
                        {truncateText(row.project?.project_name || row.project_name || '—', 35)}
                    </span>
                    {(row.project?.project_code || row.project_code) && (
                        <small className="text-muted font-monospace fs-12">
                            {row.project?.project_code || row.project_code}
                        </small>
                    )}
                </div>
            ),
        },
    ], [recordActions, onView]);

    const actions = useMemo(() => [
        {
            key: 'create_child',
            title: 'Create Child Breakdown',
            icon: 'solar:add-folder-bold',
            variant: 'soft-success',
            visible: () => !!can.create,
            onClick: onCreateChild,
        },
        {
            key: 'view',
            title: 'View Details',
            onClick: (row) => {
                if (recordActions?.handleView) {
                    recordActions.handleView(row);
                } else {
                    onView?.(row);
                }
            },
        },
        {
            key: 'edit',
            title: 'Edit Work Breakdown',
            visible: () => !!can.update,
            onClick: onEdit,
        },
        {
            key: 'delete',
            title: 'Delete Work Breakdown',
            visible: (row) => {
                const deleteAllowed = can.delete !== undefined ? can.delete : true;
                return deleteAllowed && !row.has_children;
            },
            onClick: (row) => {
                if (recordActions?.deleteConfirmModal?.show) {
                    recordActions.deleteConfirmModal.show(row);
                } else {
                    onDelete?.(row);
                }
            },
        },
        {
            key: 'history',
            title: 'View Edit History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: () => {
                const historyAllowed = (can.auditView !== undefined || can.auditViewModel !== undefined)
                    ? (can.auditView || can.auditViewModel)
                    : true;
                return historyAllowed;
            },
            onClick: (row) => {
                if (recordActions?.recordHistoryModal?.show) {
                    recordActions.recordHistoryModal.show(row);
                } else {
                    onHistory?.(row);
                }
            },
        },
    ], [can, recordActions, onCreateChild, onEdit, onView, onDelete, onHistory]);

    return {
        columns,
        actions,
    };
};
