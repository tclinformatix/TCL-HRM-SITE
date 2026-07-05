import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useItemCategoryTableConfig = ({ can, onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Category Code',
        width: 120,
        copyable: true,
        render: (value, record) => (
          <div className="text-secondary text-wrap fw-semibold font-monospace fs-13" style={{ whiteSpace: 'normal', minWidth: '100px' }}>
            {record.code || '—'}
          </div>
        ),
      },
      {
        key: 'name',
        label: 'Category Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark fs-13" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      // {
      //   key: 'parent_name',
      //   label: 'Parent Category',
      //   width: 120,
      //   render: (value) => (
      //     <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '120px' }}>
      //       {value || '—'}
      //     </div>
      //   ),
      // },
      {
        key: 'valuation_method_display',
        label: 'Valuation Method',
        width: 110,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '110px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'inventory_account_name',
        label: 'Inventory Account',
        width: 140,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'cogs_account_name',
        label: 'COGS Account',
        width: 140,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'adjustment_account_name',
        label: 'Adjustment Account',
        width: 140,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'category_priority',
        label: 'Priority',
        align: 'center',
        width: 70,
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill font-monospace fs-12 px-2.5 py-1">
            {value ?? 0}
          </Badge>
        ),
      },
      // {
      //   key: 'children_count',
      //   label: 'Children Count',
      //   align: 'center',
      //   width: 90,
      //   render: (value) => (
      //     <Badge bg="light" className="text-dark border border-light-subtle rounded-pill font-monospace fs-12 px-2.5 py-1">
      //       {value ?? 0}
      //     </Badge>
      //   ),
      // },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 80,
        render: (value) => (
          <Badge bg={value ? 'success' : 'secondary'} className="fw-semibold">
            {value ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onView,
      },

      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onHistory,
      },
    ],
    [can.delete, can.auditView, onView, onDelete, onHistory],
  )

  return { columns, actions, searchPlaceholder: 'search by category name...' }
}
