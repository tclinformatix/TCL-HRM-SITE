import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { truncateText } from '@/utils/text';
import { formatNumber }   from '@/utils/numberFormatter';

const formatQuantity = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const formatAmount = (value) => formatNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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
            key: 'boq_header_title',
            label: 'BOQ Header',
            underlineOnHover: true,
            render: (val, row) => {
                const headerCode = row.boq_header_code;
                const headerPk = row.boq_header_pk ?? row.boq_header;
                return (
                    <div style={{ maxWidth: 150, whiteSpace: 'normal' }}>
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
                        <small className="text-muted d-block">{truncateText(val, 20)}</small>
                    </div>
                );
            }
        },
        {
            key: 'work_breakdown_name',
            label: 'Work Breakdown',
            underlineOnHover: true,
            render: (val, row) => (
                <div style={{ maxWidth: 280, whiteSpace: 'normal' }}>
                    {row.work_breakdown_code && (
                        <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-12 font-monospace me-1">
                            {row.work_breakdown_code}
                        </Badge>
                    )}
                    <span className="fw-medium text-dark cursor-pointer">{val}</span>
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
            render: val => (
                <div 
                    style={{ 
                        maxWidth: 220, 
                        whiteSpace: 'normal', 
                        display: '-webkit-box', 
                        WebkitLineClamp: 2, 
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
            render: val => (
                <div 
                    style={{ 
                        maxWidth: 150, 
                        whiteSpace: 'normal', 
                        display: '-webkit-box', 
                        WebkitLineClamp: 2, 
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
