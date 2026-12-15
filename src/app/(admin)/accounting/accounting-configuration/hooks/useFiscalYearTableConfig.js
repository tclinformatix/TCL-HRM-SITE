import React, { useMemo } from 'react';
import { StatusBadge, defineColumn, makeDateColumn } from '@/core';

export const useFiscalYearTableConfig = ({
    canUpdate,
    canDelete,
    canAuditView,
    submitting,
    handleShowModal,
    handleShowDeleteModal,
    handleShowRecordHistoryModal
}) => {
    const getStatusBadge = (fiscalYear) => {
        if (fiscalYear.is_closed) {
            return <StatusBadge value="closed" status_display="Closed" />;
        }
        if (fiscalYear.is_active) {
            return <StatusBadge value="active" status_display="Active" />;
        }
        return <StatusBadge value="inactive" status_display="Inactive" />;
    };

    const columns = useMemo(() => [
        makeDateColumn({
            key: 'start_date',
            label: 'Start Date',
            align: 'center'
        }),
        makeDateColumn({
            key: 'end_date',
            label: 'End Date',
            align: 'center'
        }),
        defineColumn({
            key: 'duration',
            label: 'Duration',
            align: 'center',
            render: (value, row) => {
                const startDate = new Date(row.start_date);
                const endDate = new Date(row.end_date);
                const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
                return <small className="text-muted">{durationDays} days</small>;
            }
        }),
        defineColumn({
            key: 'status',
            label: 'Status',
            align: 'center',
            render: (value, row) => getStatusBadge(row)
        })
    ], []);

    const actions = useMemo(() => [
        {
            key: 'view',
            onClick: (record) => handleShowModal('view', record)
        },
        {
            key: 'edit',
            visibleWhen: (record) => canUpdate && !record.is_closed,
            disabled: submitting,
            onClick: (record) => handleShowModal('edit', record)
        },
        {
            key: 'delete',
            visibleWhen: (record) => canDelete && !record.is_active && !record.is_closed,
            disabled: submitting,
            onClick: handleShowDeleteModal
        },
        {
            key: 'history',
            disabled: submitting,
            onClick: handleShowRecordHistoryModal
        }
    ], [canUpdate, canDelete, submitting, handleShowModal, handleShowDeleteModal, handleShowRecordHistoryModal]);

    return { columns, actions };
};
