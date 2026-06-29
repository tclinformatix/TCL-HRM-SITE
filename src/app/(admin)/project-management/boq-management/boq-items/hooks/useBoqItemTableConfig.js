import { useMemo } from 'react';
import { truncateText } from '@/utils/text';
import { formatCeil3Decimals } from '@/utils/numberFormatter';
import CopyButton from '@/components/ui/CopyButton'

const formatQuantity = (value) => formatCeil3Decimals(value);
const formatAmount = (value) => formatCeil3Decimals(value);

export const useBoqItemTableConfig = ({
    uiPermissions,
    selectedCompanyId,
    openEditModal,
    openBudgetCreateModal,
    openDeleteModal,
    openRecordHistory,
    router,
}) => {
    const columns = useMemo(() => [
        {
            key: 'code',
            label: 'Item Code',
            width: 280,
            copyable: true,
            render: (v) => <span className="text-secondary text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 120 }}>{v || '—'}</span>,
        },
        {
            key: 'item_name',
            label: 'Item Name',
            underlineOnHover: true,
            width: 180,
            render: (val) => (
                val !== undefined && val !== null
                    ? <span className='text-wrap d-block' style={{ minWidth: 120 }}>
                        {val}
                    </span>
                    : '—'
            ),
        },
        {
            key: 'boq_header_title',
            label: 'BOQ Header',
            width: 180,
            underlineOnHover: true,
            render: (val, row) => {
                const headerCode = row.boq_header_code;
                const headerPk = row.boq_header_pk ?? row.boq_header;
                return (
                    <div style={{ minWidth: 100, whiteSpace: 'normal' }}>
                        {headerCode && (
                            <div
                                className="text-primary fw-semibold cursor-pointer"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    router.push(`/project-management/boq-management/boq-items/${headerPk}?company_id=${selectedCompanyId}`);
                                }}
                            >
                                {headerCode}
                            </div>
                        )}
                        <span className="text-muted d-block">{val}</span>
                    </div>
                );
            }
        },
        {
            key: 'work_breakdown_name',
            label: 'Work Breakdown',
            render: (val, row) => (
                <div style={{ minWidth: 130, maxWidth: 280, whiteSpace: 'normal' }}>
                    <span className="fw-medium cursor-pointer">{val}</span>
                    {row.work_breakdown_code && (
                        <div className="d-flex align-items-center gap-1 mt-1">
                            <span className="font-monospace fs-13 text-secondary">{row.work_breakdown_code}</span>
                            <CopyButton text={String(row.work_breakdown_code)} label='Work Breakdown Code' />
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'work_type',
            label: 'Work Type',
            render: (val) => (
                <div style={{ maxWidth: 150, whiteSpace: 'normal', overflow: 'hidden', textOverflow: 'ellipsis' }} title={val}>
                    {val ?? '—'}
                </div>
            )
        },
        {
            key: 'description',
            label: 'Description',
            width: 250,
            render: val => (
                <div
                    style={{
                        minWidth: 120,
                        whiteSpace: 'normal',
                        display: '-webkit-box',
                        WebkitLineClamp: 4,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                    }}
                    title={val}
                >
                    {val ?? '—'}
                </div>
            ),
        },
        {
            key: 'reference_to_client_BOQ',
            label: 'Reference',
            width: 200,
            render: val => (
                <div
                    style={{
                        minWidth: 120,
                        whiteSpace: 'normal',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                    }}
                    title={val}
                >
                    {val ?? '—'}
                </div>
            ),
        },
        {
            key: 'unit',
            label: 'Unit',
            render: (val) => (
                <div style={{ maxWidth: 120, whiteSpace: 'normal', overflow: 'hidden', textOverflow: 'ellipsis' }} title={val}>
                    {val ?? '—'}
                </div>
            )
        },
        {
            key: 'quantity',
            label: 'Quantity',
            render: (val) => formatQuantity(val)
        },
        {
            key: 'rate',
            label: 'Rate',
            render: (val) => formatQuantity(val)
        },
        {
            key: 'estimated_cost',
            label: 'Estimated Cost',
            render: (_, row) => formatAmount((Number(row.quantity) || 0) * (Number(row.rate) || 0)),
        },
    ], [selectedCompanyId, router]);

    const actions = useMemo(() => [
        {
            key: 'edit',
            label: 'Edit',
            icon: 'solar:pen-2-broken',
            variant: 'soft-warning',
            visible: uiPermissions.canUpdate,
            onClick: openEditModal,
        },
        {
            key: 'budgeting',
            label: 'Budget Management',
            icon: 'solar:dollar-minimalistic-broken',
            variant: 'soft-info',
            visible: true,
            visibleWhen: (row) => !!row.boq_budgeting_header_pk,
            onClick: (row) => router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${selectedCompanyId}&from=boq-items`),
        },
        {
            key: 'create-budgeting',
            label: 'Create Budget',
            icon: 'solar:add-circle-broken',
            variant: 'soft-success',
            visible: true,
            visibleWhen: (row) => !row.boq_budgeting_header_pk,
            onClick: openBudgetCreateModal,
        },
        {
            key: 'delete',
            label: 'Delete',
            icon: 'solar:trash-bin-minimalistic-broken',
            variant: 'soft-danger',
            visible: uiPermissions.canDelete,
            onClick: openDeleteModal,
        },
        {
            key: 'history',
            label: 'View History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: uiPermissions.canAuditView,
            onClick: openRecordHistory,
        },
    ].filter(action => action.visible !== false), [uiPermissions, selectedCompanyId, router, openEditModal, openBudgetCreateModal, openDeleteModal, openRecordHistory]);

    return { columns, actions };
};
