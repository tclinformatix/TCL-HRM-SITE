import { useMemo } from 'react'
import { Badge, Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

export const useSerialTableConfig = ({
  can,
  onDelete,
  onHistory,
  hideItemColumn = false,
  statusOptions = [],
  // Inline editing props
  editingId,
  setEditingId,
  editingSerialNo,
  setEditingSerialNo,
  editingStatus,
  setEditingStatus,
  editingIsActive,
  setEditingIsActive,
  onSaveInline,
  submittingInline,
}) => {
  const resolvedStatusOptions = useMemo(() => {
    return statusOptions || []
  }, [statusOptions])

  const columns = useMemo(
    () => [
      {
        key: 'serial_no',
        label: 'Serial Number',
        underlineOnHover: true,
        width: 220,
        render: (value, record) => {
          if (editingId === record.id) {
            return (
              <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: '200px' }}>
                <Form.Control
                  type="text"
                  size="sm"
                  className="bg-light-subtle font-monospace fw-semibold shadow-sm text-dark px-2 py-1 rounded"
                  style={{
                    fontSize: '12px',
                    height: '34px',
                    borderColor: '#a3b8cc',
                    outline: 'none',
                  }}
                  value={editingSerialNo}
                  onChange={(e) => setEditingSerialNo(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onSaveInline(record.id)
                    if (e.key === 'Escape') setEditingId(null)
                  }}
                  autoFocus
                />
              </div>
            )
          }
          return (
            <div className="fw-semibold text-dark fs-13 font-monospace">
              {value || '—'}
            </div>
          )
        },
      },
      ...(!hideItemColumn
        ? [
            {
              key: 'item_name',
              label: 'Item',
              width: 250,
              render: (value, record) => (
                <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
                  {record.item_code ? (
                    <span className="fw-semibold text-dark d-block">{record.item_code}</span>
                  ) : null}
                  <span className="text-muted fs-12">{record.item_name || value || '—'}</span>
                </div>
              ),
            },
          ]
        : []),
      {
        key: 'status',
        label: 'Status',
        width: 170,
        render: (value, record) => {
          if (editingId === record.id) {
            return (
              <div onClick={(e) => e.stopPropagation()} style={{ minWidth: '150px' }}>
                <UniversalSearchableDropdown
                  options={resolvedStatusOptions}
                  value={editingStatus}
                  onChange={(e) => setEditingStatus(e.target.value)}
                  placeholder="Select Status"
                  showIcon={false}
                  compact={true}
                  renderInPortal={true}
                  style={{ height: '34px', minHeight: '34px', fontSize: '12px' }}
                />
              </div>
            )
          }
          const displayLabel = resolvedStatusOptions.find((opt) => opt.value === value)?.label || value
          return (
            <Badge bg="soft-info" className="text-info fw-semibold font-monospace uppercase fs-11">
              {displayLabel || '—'}
            </Badge>
          )
        },
      },
      {
        key: 'is_active',
        label: 'Active State',
        align: 'center',
        width: 120,
        render: (value, record) => {
          if (editingId === record.id) {
            return (
              <div onClick={(e) => e.stopPropagation()} className="d-flex align-items-center" style={{ height: '34px' }}>
                <Form.Check
                  type="switch"
                  id={`edit-active-${record.id}`}
                  checked={editingIsActive}
                  onChange={(e) => setEditingIsActive(e.target.checked)}
                  style={{ transform: 'scale(1.15)', cursor: 'pointer', marginLeft: '6px' }}
                />
              </div>
            )
          }
          return (
            <Badge bg={value ? 'success' : 'secondary'} className="fw-semibold">
              {value ? 'Active' : 'Inactive'}
            </Badge>
          )
        },
      },
    ],
    [
      hideItemColumn,
      editingId,
      editingSerialNo,
      editingStatus,
      editingIsActive,
      setEditingSerialNo,
      setEditingStatus,
      setEditingIsActive,
      setEditingId,
      onSaveInline,
      resolvedStatusOptions,
    ],
  )

  const actions = useMemo(
    () => [
      {
        key: 'save',
        label: 'Save',
        icon: 'solar:diskette-broken',
        variant: 'soft-success',
        visible: (record) => record.id === editingId,
        onClick: (record) => onSaveInline(record.id),
        disabled: () => submittingInline,
      },
      {
        key: 'cancel',
        label: 'Cancel',
        icon: 'solar:close-circle-broken',
        variant: 'soft-secondary',
        visible: (record) => record.id === editingId,
        onClick: () => setEditingId(null),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-broken',
        variant: 'soft-primary',
        visible: (record) => record.id !== editingId && can.update,
        onClick: (record) => {
          setEditingId(record.id)
          setEditingSerialNo(record.serial_no || '')
          setEditingStatus(record.status || 'AVAILABLE')
          setEditingIsActive(record.is_active !== false)
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: (record) => record.id !== editingId && can.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: (record) => record.id !== editingId && can.auditView,
        onClick: onHistory,
      },
    ],
    [
      editingId,
      can.update,
      can.delete,
      can.auditView,
      onSaveInline,
      setEditingId,
      setEditingSerialNo,
      setEditingStatus,
      setEditingIsActive,
      onDelete,
      onHistory,
      submittingInline,
    ],
  )

  return { columns, actions, searchPlaceholder: 'search by status, item name, item sku' }
}
