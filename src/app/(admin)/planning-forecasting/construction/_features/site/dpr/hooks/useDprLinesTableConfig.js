import { useMemo } from 'react'

const dprLineTypeLabels = {
  labour: 'Labour',
  equipment: 'Equipment',
  work_done: 'Work Done',
  material: 'Material',
}

export const useDprLinesTableConfig = ({
  onHistory,
  onEdit,
  onDelete,
  isDraft,
  can,
}) => {
  const columns = useMemo(() => [
    {
      key: 'line_type',
      label: 'Line Type',
      render: (v, r) => dprLineTypeLabels[v] || r.line_type_display || v || '—',
    },
    {
      key: 'trade_resource_ref',
      label: 'Resource / Trade Reference',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'boq_code',
      label: 'BOQ Code',
      whiteSpace: 'normal',
      render: (v) => <span className="font-monospace fs-13">{v || '—'}</span>,
    },
    {
      key: 'headcount',
      label: 'Headcount',
      align: 'end',
      render: (v) => (v != null ? Number(v).toLocaleString() : '—'),
    },
    {
      key: 'hours',
      label: 'Hours',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(1) : '—'),
    },
    {
      key: 'quantity_done',
      label: 'Quantity Done',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(3) : '—'),
    },
    {
      key: 'remarks',
      label: 'Remarks',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
  ], [])

  const actions = useMemo(() => [
    {
      key: 'edit',
      onClick: onEdit,
      visibleWhen: () => isDraft && can.update,
    },
    {
      key: 'delete',
      onClick: onDelete,
      visibleWhen: () => isDraft && can.update,
    },
    {
      key: 'history',
      onClick: onHistory,
      visibleWhen: () => can.auditView,
    },
  ], [onHistory, onEdit, onDelete, isDraft, can])

  return {
    columns,
    actions,
  }
}

export default useDprLinesTableConfig
