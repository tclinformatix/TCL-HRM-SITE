import { useMemo } from 'react';
import { formatCeil3Decimals } from '@/utils/numberFormatter';
import CopyButton from '@/components/ui/CopyButton'

const formatQuantity = (value) => formatCeil3Decimals(value);
const formatAmount = (value) => formatCeil3Decimals(value);

export const useBoqDetailTableConfig = ({
    uiPermissions,
    companyId,
    boqHeaderId,
    openEditModal,
    onCreateBudget,
    openDeleteModal,
    openRecordHistory,
    onExportPdf,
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
            key: 'quantity',
            label: 'Quantity',
            render: (val, row) => (
                <span className="text-nowrap" style={{ minWidth: 90 }}>
                    <span className="fw-medium">{formatQuantity(val)}</span>
                    {row.unit_symbol && (
                        <span className="text-muted fs-13 ms-1" title={row.unit || row.unit_symbol}>
                            {row.unit_symbol}
                        </span>
                    )}
                </span>
            )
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
    ], []);

    const actions = useMemo(() => [
        {
            key: 'export-pdf',
            label: 'Export PDF',
            icon: 'solar:download-minimalistic-broken',
            variant: 'soft-info',
            visible: uiPermissions.canExport,
            onClick: onExportPdf,
        },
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
            onClick: (row) => router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${companyId}&from=boq-items&boq_header_id=${boqHeaderId}`),
        },
        {
            key: 'create-budgeting',
            label: 'Create Budget',
            icon: 'solar:add-circle-broken',
            variant: 'soft-success',
            visible: true,
            visibleWhen: (row) => !row.boq_budgeting_header_pk,
            onClick: onCreateBudget,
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
    ].filter(action => action.visible !== false), [uiPermissions, companyId, boqHeaderId, router, openEditModal, onCreateBudget, openDeleteModal, openRecordHistory, onExportPdf]);

    return { columns, actions };
};
