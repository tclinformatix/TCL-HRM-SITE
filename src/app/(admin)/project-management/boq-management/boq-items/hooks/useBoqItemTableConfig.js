import { useMemo } from 'react'
import { formatCeil3Decimals } from '@/utils/numberFormatter'
import CopyButton from '@/components/ui/CopyButton'

const formatQuantity = (value) => formatCeil3Decimals(value)
const formatAmount = (value) => formatCeil3Decimals(value)

export const useBoqItemTableConfig = ({
    uiPermissions,
    selectedCompanyId,
    onEdit,
    onBudget,
    onCreateBudget,
    onDelete,
    onHistory,
    onExportPdf,
    exportingRowId,
    router,
}) => {
    const columns = useMemo(() => [
        {
            key: 'code',
            label: 'Item Code',
            width: 180,
            copyable: true,
            render: (v) => <span className="text-secondary text-wrap d-block fw-normal font-monospace fs-12" style={{ minWidth: 90 }}>{v || 'â€”'}</span>,
        },
        {
            key: 'item_name',
            label: 'Item Name',
            underlineOnHover: true,
            width: 130,
            render: (val) => (
                val !== undefined && val !== null
                    ? <span className='text-wrap d-block fs-13' style={{ minWidth: 90 }}>
                        {val}
                    </span>
                    : 'â€”'
            ),
        },
        {
            key: 'boq_header_title',
            label: 'BOQ Header',
            width: 130,
            underlineOnHover: true,
            render: (val, row) => {
                const headerCode = row.boq_header_code;
                const headerPk = row.boq_header_pk ?? row.boq_header;
                return (
                    <div className="fs-13" style={{ minWidth: 90, whiteSpace: 'normal' }}>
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
                        <span className="text-muted d-block fs-12">{val}</span>
                    </div>
                );
            }
        },
        {
            key: 'work_breakdown_name',
            label: 'Work Breakdown',
            width: 160,
            render: (val, row) => (
                <div className="fs-13" style={{ minWidth: 100, whiteSpace: 'normal' }}>
                    <span className="fw-medium cursor-pointer">{val}</span>
                    {row.work_breakdown_code && (
                        <div className="d-flex align-items-center gap-1 mt-1">
                            <span className="font-monospace fs-11 text-secondary">{row.work_breakdown_code}</span>
                            <CopyButton text={String(row.work_breakdown_code)} label='Work Breakdown Code' />
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'work_type',
            label: 'Work Type',
            width: 110,
            render: (val) => (
                <div className="fs-13 text-wrap" style={{ maxWidth: 110 }} title={val}>
                    {val ?? 'â€”'}
                </div>
            )
        },
        {
            key: 'description',
            label: 'Description',
            width: 160,
            render: val => (
                <div
                    className="fs-13 text-wrap"
                    style={{
                        minWidth: 100,
                        whiteSpace: 'normal',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                    }}
                    title={val}
                >
                    {val ?? 'â€”'}
                </div>
            ),
        },
        {
            key: 'reference_to_client_BOQ',
            label: 'Reference',
            width: 120,
            render: val => (
                <div
                    className="fs-13 text-wrap"
                    style={{
                        minWidth: 90,
                        whiteSpace: 'normal',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                    }}
                    title={val}
                >
                    {val ?? 'â€”'}
                </div>
            ),
        },
        {
            key: 'unit',
            label: 'Unit',
            width: 60,
            render: (val) => (
                <div className="fs-13 text-wrap" style={{ maxWidth: 60 }} title={val}>
                    {val ?? 'â€”'}
                </div>
            )
        },
        {
            key: 'quantity',
            label: 'Quantity',
            width: 90,
            render: (val) => <span className="fs-13">{formatQuantity(val)}</span>
        },
        {
            key: 'rate',
            label: 'Rate',
            width: 90,
            render: (val) => <span className="fs-13">{formatQuantity(val)}</span>
        },
        {
            key: 'estimated_cost',
            label: 'Estimated Cost',
            width: 110,
            render: (_, row) => <span className="fs-13 fw-semibold">{formatAmount((Number(row.quantity) || 0) * (Number(row.rate) || 0))}</span>,
        },
    ], [selectedCompanyId, router])

    const actions = useMemo(() => [
        {
            key: 'export-pdf',
            label: 'Export PDF',
            icon: 'solar:download-minimalistic-broken',
            variant: 'soft-info',
            visible: uiPermissions.export,
            onClick: onExportPdf,
            disabled: () => exportingRowId !== null,
            loading: (row) => exportingRowId === row.id,
        },
        {
            key: 'edit',
            label: 'Edit',
            icon: 'solar:pen-2-broken',
            variant: 'soft-warning',
            visible: uiPermissions.update,
            onClick: onEdit,
        },
        {
            key: 'budgeting',
            label: 'Budget Management',
            icon: 'solar:dollar-minimalistic-broken',
            variant: 'soft-info',
            visible: true,
            visibleWhen: (row) => !!row.boq_budgeting_header_pk,
            onClick: onBudget,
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
            icon: 'solar:trash-bin-trash-broken',
            variant: 'soft-danger',
            visible: uiPermissions.delete,
            onClick: onDelete,
        },
        {
            key: 'history',
            label: 'View History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: uiPermissions.auditView,
            onClick: onHistory,
        },
    ], [uiPermissions, onEdit, onBudget, onCreateBudget, onDelete, onHistory, onExportPdf, exportingRowId])

    return { columns, actions }
}
