import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { truncateText } from '@/utils/text';
import { formatAmount } from '@/utils/numberFormatter';

export const useProjectTableConfig = ({
    can,
    setSelectedProject,
    setDeleteError,
    setShowDeleteModal,
    recordHistory,
    openModal,
    router,
}) => {
    const columns = useMemo(
        () => [
            {
                key: 'project_code',
                label: 'Project Code',
                width: 220,
                copyable: true,
                render: (v) => <span className="text-secondary text-wrap d-block fw-normal font-monospace fs-13" style={{ minWidth: 120 }}>{v || '—'}</span>,
            },
            {
                key: 'project_name',
                label: 'Project Name',
                underlineOnHover: true,
                render: (val) => (
                    <span className="fw-medium text-dark">
                        {truncateText(val, 30)}
                    </span>
                ),
            },
            {
                key: 'short_name',
                label: 'Short Name',
                render: (val) => (val ? truncateText(val, 20) : '—'),
            },
            {
                key: 'project_type_name',
                label: 'Type',
                width: 130,
                render: (val) => truncateText(val, 20),
            },
            {
                key: 'location_name',
                label: 'Location',
                render: (val) => truncateText(val, 20),
            },
            {
                key: 'manager_name',
                label: 'Manager',
                width: 230,
                render: (val) => (
                    val !== undefined && val !== null
                        ? <span className='text-wrap d-block' style={{ minWidth: 180 }}>
                            {val}
                        </span>
                        : '—'
                ),
            },
            {
                key: 'project_value',
                label: 'Project Value',
                render: (val) => (val !== undefined && val !== null ? formatAmount(val) : '—'),
            },
            {
                key: 'works_count',
                label: 'Works Count',
                render: (val) => (val !== undefined && val !== null ? val : '—'),
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'Project Works',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: true,
                onClick: (p) => router.push(`project-works/${p.project_code}`),
            },
            {
                key: 'edit',
                label: 'Edit',
                icon: 'solar:pen-2-broken',
                variant: 'soft-warning',
                visible: can.update,
                onClick: (p) => openModal('edit', p),
            },
            {
                key: 'delete',
                label: 'Delete',
                icon: 'solar:trash-bin-minimalistic-broken',
                variant: 'soft-danger',
                visible: can.delete,
                onClick: (p) => {
                    setSelectedProject(p);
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
                onClick: (p) => {
                    setSelectedProject(p);
                    recordHistory.show();
                },
            },
        ].filter(action => action.visible !== false),
        [can.update, can.delete, can.auditView, recordHistory, setSelectedProject, setDeleteError, setShowDeleteModal, openModal, router]
    );

    return { columns, actions };
};
