import React, { useMemo } from 'react';
import { StatusBadge, defineColumn, formatDate, makeDateColumn, makeTextColumn } from '@/core';

export const useFiscalPeriodTableConfig = ({
    canUpdate,
    canDelete,
    canAuditView,
    submitting,
    utilityData,
    handleShowModal,
    handleShowDeleteModal,
    handleShowRecordHistoryModal
}) => {
    const getStatusBadge = (fiscalPeriod) => {
        if (fiscalPeriod.status) {
            if (fiscalPeriod.status === 'CLOSED') {
                return <StatusBadge value="closed" status_display="Closed" />;
            }
            if (fiscalPeriod.status === 'OPEN') {
                return <StatusBadge value="active" status_display="Open" />;
            }
            return <StatusBadge value={fiscalPeriod.status} />;
        }

        if (fiscalPeriod.is_closed) {
            return <StatusBadge value="closed" status_display="Closed" />;
        }
        if (fiscalPeriod.is_active) {
            return <StatusBadge value="active" status_display="Active" />;
        }
        return <StatusBadge value="inactive" status_display="Inactive" />;
    };

    const columns = useMemo(() => [
        makeTextColumn({
            key: 'name',
            label: 'Period Name',
            weight: 'bold',
            tone: 'emphasis',
            fallbackKeys: ['period_name'],
            underlineOnHover: true
        }),
        defineColumn({
            key: 'fiscal_year',
            label: 'Fiscal Year',
            render: (value) => {
                const fyList = Array.isArray(utilityData?.fiscal_years)
                    ? utilityData.fiscal_years
                    : (utilityData?.fiscal_years?.data ?? utilityData?.fiscal_years?.results ?? []);
                const fy = fyList.find(e => e.id === value);
                return fy ? `${formatDate(fy.start_date)} to ${formatDate(fy.end_date)}` : "N/A";
            }
        }),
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
    ], [utilityData]);

    const actions = useMemo(() => [
        {
            key: 'view',
            onClick: (record) => handleShowModal('view', record)
        },
        {
            key: 'edit',
            visibleWhen: (record) => canUpdate && record.status !== 'CLOSED',
            disabled: submitting,
            onClick: (record) => handleShowModal('edit', record)
        },
        {
            key: 'delete',
            visibleWhen: (record) => canDelete && record.status === 'CLOSED',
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
