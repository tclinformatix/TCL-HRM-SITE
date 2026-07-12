import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import CopyButton from '@/components/ui/CopyButton'

export const useWarehouseTableConfig = ({ onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Warehouse Code',
        width: 120,
        copyable: true,
        render: (value, record) => (
          <div className="text-wrap text-secondary cursor-pointer font-monospace fs-14" style={{ whiteSpace: 'normal', minWidth: '100px' }}>
            {record.code || '—'}
          </div>
        ),
      },
      {
        key: 'name',
        label: 'Warehouse Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark fs-13" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'warehouse_type_display',
        label: 'Warehouse Type',
        width: 140,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'project_name',
        label: 'Project',
        width: 180,
        render: (value, record) => (
          <div className="d-flex flex-column" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            <span className="text-dark fw-medium d-block text-wrap">{value || ''}</span>
            <small className="text-muted d-flex align-items-center gap-1 justify-content-between">
              {record.project_code || '—'}
              {record.project_code && (
                <CopyButton text={String(record.project_code)} label="Project Code" />
              )}
            </small>
          </div>
        ),
      },
      {
        key: 'cost_center_name',
        label: 'Cost Center',
        width: 180,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'address',
        label: 'Address',
        width: 180,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'bin_count',
        label: 'Bins',
        align: 'center',
        width: 90,
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill font-monospace fs-12 px-2.5 py-1">
            {value ?? 0}
          </Badge>
        ),
      },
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
        onClick: onView,
      },
      {
        key: 'delete',
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onDelete, onHistory],
  )

  return { columns, actions, searchPlaceholder: 'search by name, code...' }
}
