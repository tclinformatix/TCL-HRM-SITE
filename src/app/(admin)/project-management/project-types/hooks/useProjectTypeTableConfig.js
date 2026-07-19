import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { truncateText } from '@/utils/text';

export const useProjectTypeTableConfig = ({
    can = {},
    onView,
    onDelete,
    onHistory,
    onProjectsClick,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'type_name',
                label: 'Type Name',
                underlineOnHover: true,
                render: (val) => (
                    <span className="fw-medium text-dark">
                        {truncateText(val, 30)}
                    </span>
                ),
            },
            {
                key: 'company_name',
                label: 'Company',
                render: (val) => truncateText(val, 30),
            },
            {
                key: 'project_count',
                label: 'Projects',
                align: 'center',
                render: (val, row) => (
                    <Badge
                        bg="primary"
                        className="bg-opacity-10 text-primary fw-normal"
                        style={{ cursor: 'pointer' }}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (onProjectsClick) {
                                onProjectsClick(row);
                            }
                        }}
                    >
                        {val ?? 0}
                    </Badge>
                ),
            },
        ],
        [onProjectsClick]
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'Project Type Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: true,
                onClick: onView,
            },
            {
                key: 'delete',
                label: 'Delete',
                icon: 'solar:trash-bin-trash-broken',
                variant: 'soft-danger',
                visible: can?.delete,
                onClick: onDelete,
            },
            {
                key: 'history',
                label: 'View History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can?.auditView,
                onClick: onHistory,
            },
        ].filter(action => action.visible !== false),
        [can?.delete, can?.auditView, onView, onDelete, onHistory]
    );

    return {
        columns,
        actions,
    };
};
