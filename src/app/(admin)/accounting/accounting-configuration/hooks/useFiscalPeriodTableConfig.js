import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import formatDate from '@/utils/formatDate';

export const useFiscalPeriodTableConfig = ({
    uiPermissions,
    submitting,
    utilityData,
    handleShowModal,
    handleShowDeleteModal,
    handleShowRecordHistoryModal
}) => {
    const getStatusBadge = (fiscalPeriod) => {
        if (fiscalPeriod.status) {
            if (fiscalPeriod.status === 'CLOSED') {
                return <Badge bg="secondary" className="fw-semibold">Closed</Badge>;
            }
            if (fiscalPeriod.status === 'OPEN') {
                return <Badge bg="success" className="fw-semibold">Open</Badge>;
            }
            return <Badge bg="info" className="fw-semibold">{fiscalPeriod.status}</Badge>;
        }

        if (fiscalPeriod.is_closed) {
            return <Badge bg="secondary" className="fw-semibold">Closed</Badge>;
        }
        if (fiscalPeriod.is_active) {
            return <Badge bg="success" className="fw-semibold">Active</Badge>;
        }
        return <Badge bg="info" className="fw-semibold">Inactive</Badge>;
    };

    const columns = useMemo(() => [
        {
            key: 'name',
            label: 'Period Name',
            underlineOnHover: true,
            render: (value, row) => <strong>{value || row.period_name}</strong>
        },
        {
            key: 'fiscal_year',
            label: 'Fiscal Year',
            render: (value) => {
                const fyList = Array.isArray(utilityData?.fiscal_years)
                    ? utilityData.fiscal_years
                    : (utilityData?.fiscal_years?.data ?? utilityData?.fiscal_years?.results ?? []);
                const fy = fyList.find(e => e.id === value);
                return fy ? `${formatDate(fy.start_date)} to ${formatDate(fy.end_date)}` : "N/A";
            }
        },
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
    ], [utilityData]);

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
            label: 'Edit Fiscal Period',
            icon: 'solar:pen-2-broken',
            variant: 'soft-primary',
            visibleWhen: (record) => uiPermissions.canUpdate && record.status !== 'CLOSED',
            disabled: submitting,
            onClick: (record) => handleShowModal('edit', record)
        },
        {
            key: 'delete',
            label: 'Delete Fiscal Period',
            icon: 'solar:trash-bin-minimalistic-broken',
            variant: 'soft-danger',
            visibleWhen: (record) => uiPermissions.canDelete && record.status === 'CLOSED',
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
