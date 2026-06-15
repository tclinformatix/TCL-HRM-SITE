import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';

export const useCurrencyTableConfig = ({
    uiPermissions,
    submitting,
    handleShowModal,
    handleShowDeleteModal,
    handleShowRecordHistoryModal
}) => {
    const columns = useMemo(() => [
        {
            key: 'code',
            label: 'Code',
            align: 'center',
            render: (value) => <Badge bg="primary" className="fw-semibold">{value}</Badge>
        },
        {
            key: 'name',
            label: 'Name',
            underlineOnHover: true
        },
        {
            key: 'symbol',
            label: 'Symbol',
            align: 'center',
            render: (value) => <span className="fw-bold">{value}</span>
        },
        {
            key: 'precision',
            label: 'Precision',
            align: 'center',
            render: (value) => <span><strong className="font-monospace">{value}</strong> decimals</span>
        }
    ], []);

    const actions = useMemo(() => [
        {
            key: 'view',
            label: 'View Details',
            icon: 'solar:eye-broken',
            variant: 'soft-info',
            onClick: (record) => handleShowModal('view', record)
        },
        {
            key: 'edit',
            label: 'Edit Currency',
            icon: 'solar:pen-2-broken',
            variant: 'soft-primary',
            visible: uiPermissions.canUpdate,
            disabled: submitting,
            onClick: (record) => handleShowModal('edit', record)
        },
        {
            key: 'delete',
            label: 'Delete Currency',
            icon: 'solar:trash-bin-minimalistic-broken',
            variant: 'soft-danger',
            visible: uiPermissions.canDelete,
            disabled: submitting,
            onClick: handleShowDeleteModal
        },
        {
            key: 'history',
            label: 'View Edit History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: uiPermissions.canAuditView,
            disabled: submitting,
            onClick: handleShowRecordHistoryModal
        }
    ], [uiPermissions, submitting, handleShowModal, handleShowDeleteModal, handleShowRecordHistoryModal]);

    return { columns, actions };
};
