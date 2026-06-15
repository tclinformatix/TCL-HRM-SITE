import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';

export const useVoucherTypeTableConfig = ({
    uiPermissions,
    selectedCompany,
    openJournalModal,
    handleDeleteClick,
    handleShowRecordHistory,
}) => {
    const columns = useMemo(() => [
        {
            key: 'code',
            label: 'Code',
            align: 'center',
            render: (value) => <span className="font-monospace">{value || '—'}</span>
        },
        {
            key: 'name',
            label: 'Name',
            underlineOnHover: true,
            render: (value) => (
                <span className="fw-semibold text-dark">
                    {value || '—'}
                </span>
            )
        },
        {
            key: 'category',
            label: 'Type',
            align: 'center',
            render: (value, record) => (
                <Badge
                    bg="primary"
                    className="bg-opacity-10 text-primary fw-semibold text-decoration-underline"
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => {
                        e.stopPropagation();
                        window.open(`/accounting/voucher-management?company=${selectedCompany}&journal_id=${record.id}`, '_blank');
                    }}
                    title="Filter vouchers by this type"
                >
                    {value}
                </Badge>
            )
        },
        {
            key: 'company_name',
            label: 'Company',
        },
        {
            key: 'default_currency_name',
            label: 'Currency',
            align: 'center',
        }
    ], [selectedCompany]);

    const actions = useMemo(() => [
        {
            key: 'view',
            label: 'View',
            icon: 'solar:eye-broken',
            variant: 'soft-info',
            onClick: (record) => openJournalModal('view', record)
        },
        {
            key: 'edit',
            label: 'Edit',
            icon: 'solar:pen-2-broken',
            variant: 'soft-warning',
            visible: uiPermissions.canUpdate,
            onClick: (record) => openJournalModal('edit', record)
        },
        {
            key: 'delete',
            label: 'Delete',
            icon: 'solar:trash-bin-minimalistic-broken',
            variant: 'soft-danger',
            visible: uiPermissions.canDelete,
            onClick: (record) => handleDeleteClick(record)
        },
        {
            key: 'history',
            label: 'View History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: uiPermissions.canAuditView,
            onClick: (record) => handleShowRecordHistory(record)
        }
    ], [uiPermissions, openJournalModal, handleDeleteClick, handleShowRecordHistory]);

    return { columns, actions };
};
