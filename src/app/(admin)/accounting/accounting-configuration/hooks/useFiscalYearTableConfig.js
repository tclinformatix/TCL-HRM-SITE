import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import formatDate from '@/utils/formatDate';

export const useFiscalYearTableConfig = ({
    uiPermissions,
    submitting,
    handleShowModal,
    handleShowDeleteModal,
    handleShowRecordHistoryModal
}) => {
    const getStatusBadge = (fiscalYear) => {
        if (fiscalYear.is_closed) {
            return <Badge bg="secondary" className="fw-semibold">Closed</Badge>;
        }
        if (fiscalYear.is_active) {
            return <Badge bg="success" className="fw-semibold">Active</Badge>;
        }
        return <Badge bg="info" className="fw-semibold">Inactive</Badge>;
    };

    const columns = useMemo(() => [
        {
            key: 'start_date',
            label: 'Start Date',
            align: 'center',
            render: (value) => <span>{formatDate(value)}</span>
        },
        {
            key: 'end_date',
            label: 'End Date',
            align: 'center',
            render: (value) => <span>{formatDate(value)}</span>
        },
        {
            key: 'duration',
            label: 'Duration',
            align: 'center',
            render: (value, row) => {
                const startDate = new Date(row.start_date);
                const endDate = new Date(row.end_date);
                const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
                return <small className="text-muted">{durationDays} days</small>;
            }
        },
        {
            key: 'status',
            label: 'Status',
            align: 'center',
            render: (value, row) => getStatusBadge(row)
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
            label: 'Edit Fiscal Year',
            icon: 'solar:pen-2-broken',
            variant: 'soft-primary',
            visibleWhen: (record) => uiPermissions.canUpdate && !record.is_closed,
            disabled: submitting,
            onClick: (record) => handleShowModal('edit', record)
        },
        {
            key: 'delete',
            label: 'Delete Fiscal Year',
            icon: 'solar:trash-bin-minimalistic-broken',
            variant: 'soft-danger',
            visibleWhen: (record) => uiPermissions.canDelete && !record.is_active && !record.is_closed,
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
