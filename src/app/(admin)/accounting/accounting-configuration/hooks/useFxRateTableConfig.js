import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import formatDate from '@/utils/formatDate';
import { formatNumber } from '@/utils/numberFormatter';

const formatFxRate = (value) => formatNumber(value, {
 minimumFractionDigits: 6,
maximumFractionDigits: 6 
});

export const useFxRateTableConfig = ({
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
            key: 'from_currency_code',
            label: 'From Currency',
            align: 'center',
            render: (value) => <Badge bg="primary" className="fw-semibold">{value}</Badge>
        },
        {
            key: 'to_currency_code',
            label: 'To Currency',
            align: 'center',
            render: (value) => <Badge bg="info" className="fw-semibold">{value}</Badge>
        },
        {
            key: 'rate',
            label: 'Exchange Rate',
            align: 'end',
            render: (value) => <span className="fw-bold font-monospace">{formatFxRate(value)}</span>
        },
        {
            key: 'date',
            label: 'Date',
            align: 'center',
            render: (value) => <span>{formatDate(value)}</span>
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
