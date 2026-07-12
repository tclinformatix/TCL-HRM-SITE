import { useMemo } from 'react';
import { formatCeil3Decimals } from '@/utils/numberFormatter';

const formatQuantity = (value) => formatCeil3Decimals(value);
const formatAmount = (value) => formatCeil3Decimals(value);

export const useBudgetItemTableConfig = ({
    uiPermissions,
    openEditModal,
    openDeleteModal,
    openRecordHistory,
    openRecordConsumption,
    itemLoading,
    loadingItemId,
}) => {
    const columns = useMemo(() => [
        {
            key: 'sku',
            label: 'SKU',
            render: (_, row) => row.boq_item?.sku || '—',
        },
        {
            key: 'name',
            label: 'Name',
            render: (_, row) => row.boq_item?.name || '—',
        },
        {
            key: 'sub_category',
            label: 'Sub-category',
            render: (_, row) => row.boq_item?.sub_category_name || '—',
        },
        {
            key: 'planned_quantity',
            label: 'Planned Quantity',
            render: (v) => formatQuantity(v),
        },
        {
            key: 'base_uom',
            label: 'Base Unit',
            render: (_, row) => row.boq_item?.base_uom_name || '—',
        },
        {
            key: 'purchase_uom',
            label: 'Purchase Unit',
            render: (_, row) => row.boq_item?.purchase_uom_name || '—',
        },
        {
            key: 'sale_uom',
            label: 'Sale Unit',
            render: (_, row) => row.boq_item?.sale_uom_name || '—',
        },
        {
            key: 'planned_rate',
            label: 'Unit Price',
            render: (v) => formatAmount(v),
        },
        {
            key: 'planned_cost',
            label: 'Total Planned Cost',
            render: (v) => formatAmount(v),
        },
        {
            key: 'consumption',
            label: 'Consumption',
            render: (v) => formatQuantity(v),
        },
        {
            key: 'available',
            label: 'Available',
            render: (v, row) => formatQuantity(v ?? (Number(row.planned_quantity || 0) - Number(row.consumption || 0))),
        },
    ], []);

    const actions = useMemo(() => [
        {
            key: 'edit',
            label: 'Edit',
            icon: 'solar:pen-2-broken',
            variant: 'soft-warning',
            visible: uiPermissions.canUpdate,
            onClick: openEditModal,
            disabled: itemLoading,
            loading: r => loadingItemId === r.id,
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
            key: 'record-consumption',
            label: 'Record Consumption',
            icon: 'solar:cart-large-minimalistic-broken',
            variant: 'soft-primary',
            visible: uiPermissions.canUpdate && !!openRecordConsumption,
            onClick: openRecordConsumption,
        },
        {
            key: 'history',
            label: 'View History',
            icon: 'solar:history-broken',
            variant: 'soft-secondary',
            visible: uiPermissions.canAuditView,
            onClick: openRecordHistory,
        },
    ].filter(action => action.visible !== false), [uiPermissions, itemLoading, loadingItemId, openEditModal, openDeleteModal, openRecordConsumption, openRecordHistory]);

    return {
 columns,
actions 
};
};
export default useBudgetItemTableConfig;
