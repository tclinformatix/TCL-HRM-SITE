import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { truncateText } from '@/utils/text';

export const useProjectTypeTableConfig = ({
    can,
    setSelectedProjectType,
    setDeleteError,
    setShowDeleteModal,
    recordHistory,
    openProjectTypeModal,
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
                key: 'company_reference_id',
                label: 'Ref. ID',
                render: (val) => (
                    <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
                        {val ?? '—'}
                    </Badge>
                ),
            },
            {
                key: 'project_count',
                label: 'Projects',
                align: 'center',
                render: (val) => (
                    <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                        {val ?? 0}
                    </Badge>
                ),
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'Project Type Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: true,
                onClick: (pt) => openProjectTypeModal('view', pt),
            },
            {
                key: 'edit',
                label: 'Edit',
                icon: 'solar:pen-2-broken',
                variant: 'soft-warning',
                visible: can.update,
                onClick: (pt) => openProjectTypeModal('edit', pt),
            },
            {
                key: 'delete',
                label: 'Delete',
                icon: 'solar:trash-bin-minimalistic-broken',
                variant: 'soft-danger',
                visible: can.delete,
                onClick: (pt) => {
                    setSelectedProjectType(pt);
                    setDeleteError('');
                    setShowDeleteModal(true);
                },
            },
            {
                key: 'history',
                label: 'View History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can.auditView,
                onClick: (pt) => {
                    setSelectedProjectType(pt);
                    recordHistory.show();
                },
            },
        ].filter(action => action.visible !== false),
        [can.update, can.delete, can.auditView, recordHistory, setSelectedProjectType, setDeleteError, setShowDeleteModal, openProjectTypeModal]
    );

    return { columns, actions };
};
