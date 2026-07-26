import { useMemo } from 'react';
import { truncateText } from '@/utils/text';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const useWorkBreakdownTableConfig = ({ onView, onDelete, onHistory, expandedIds, loadingIds, onToggleExpand }) => {
    const columns = useMemo(
        () => [
            {
                key: 'code',
                label: 'Code',
                copyable: true,
                render: (val) => (
                    <span className="text-secondary text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 120 }}>
                        {val ?? '—'}
                    </span>
                ),
            },
            {
                key: 'name',
                label: 'Work Breakdown',
                underlineOnHover: true,
                render: (val, row) => {
                    const level = row.level || 0;
                    const hasChildren = !!row.has_children;
                    const isExpanded = expandedIds?.has(row.id);
                    const isLoading = loadingIds?.has(row.id);

                    return (
                        <div className="d-flex align-items-center" style={{ paddingLeft: `${level * 20}px` }}>
                            {hasChildren ? (
                                <span
                                    className="me-2 text-primary d-inline-flex align-items-center justify-content-center"
                                    style={{ cursor: 'pointer', width: 20 }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onToggleExpand?.(row);
                                    }}
                                >
                                    {isLoading ? (
                                        <span className="spinner-border spinner-border-sm text-primary" role="status" style={{ width: 14, height: 14 }} />
                                    ) : (
                                        <IconifyIcon
                                            icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                            className="fs-16 align-middle"
                                        />
                                    )}
                                </span>
                            ) : (
                                <span className="me-2 text-muted text-center d-inline-block" style={{ width: 20 }}>
                                    •
                                </span>
                            )}
                            <span className="fw-semibold text-dark">
                                {truncateText(val, 40)}
                            </span>
                        </div>
                    );
                },
            },
            {
                key: 'work_type_name',
                label: 'Work Type',
                render: (val, row) => {
                    const displayName = row?.work_type_name || row?.work_type || '—';
                    return (
                        <span className="text-muted fw-medium">
                            {truncateText(displayName, 30)}
                        </span>
                    );
                },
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
