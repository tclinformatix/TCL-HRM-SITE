import { useMemo } from 'react';
import CountBadge from '@/components/ui/CountBadge';
import { truncateText } from '@/utils/text';

export const useWorkTypeTableConfig = ({ onView, onDelete, onHistory, onBreakdownsClick }) => {
    const columns = useMemo(
        () => [
            {
                key: 'work_type',
                label: 'Work Type',
                underlineOnHover: true,
                render: (val) => (
                    <span className="fw-semibold text-dark">
                        {truncateText(val, 30)}
                    </span>
                ),
            },
            {
                key: 'project',
                label: 'Project',
                render: (val, row) => {
                    const projectName = row?.project?.project_name || row?.project_name || '—';
                    const projectCode = row?.project?.project_code || row?.project_code || '';

                    return (
                        <div className="d-flex flex-column">
                            <span className="fw-semibold text-dark fs-13">
                                {truncateText(projectName, 35)}
                            </span>
                            {projectCode && (
                                <small className="text-muted font-monospace fs-12">
                                    {projectCode}
                                </small>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'company_reference_id',
                label: 'Ref. ID',
                render: (val) => (
                    <span className="text-info text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 120 }}>
                        {val ?? '—'}
                    </span>
                ),
            },
            {
                key: 'breakdown_count',
                label: 'Breakdowns',
                align: 'center',
                render: (val, row) => (
                    <CountBadge
                        count={val ?? 0}
                        onClick={onBreakdownsClick ? () => onBreakdownsClick(row) : undefined}
                    />
                ),
            },
        ],
        [onBreakdownsClick]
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
