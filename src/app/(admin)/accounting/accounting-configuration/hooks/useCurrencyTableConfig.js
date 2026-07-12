import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';

export const useCurrencyTableConfig = ({
    canUpdate,
    canDelete,
    canAuditView,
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
            onClick: (record) => handleShowModal('view', record)
        },
        {
            key: 'edit',
            disabled: submitting,
            onClick: (record) => handleShowModal('edit', record)
        },
        {
            key: 'delete',
            disabled: submitting,
            onClick: handleShowDeleteModal
        },
        {
            key: 'history',
            disabled: submitting,
            onClick: handleShowRecordHistoryModal
        }
    ], [submitting, handleShowModal, handleShowDeleteModal, handleShowRecordHistoryModal]);

    return {
 columns,
actions 
};
};
