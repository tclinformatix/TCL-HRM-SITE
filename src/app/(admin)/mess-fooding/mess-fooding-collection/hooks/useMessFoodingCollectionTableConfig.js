import { useMemo } from 'react'
import { Form, Button, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'

export const useMessFoodingCollectionTableConfig = ({
  can,
  setSelected,
  setDeleteError,
  deleteConfirmModal,
  messFoodingCollectionModal,
  setModalMode,
  router,
  // Inline edit props
  editingId,
  setEditingId,
  editingAmount,
  setEditingAmount,
  onSaveInline,
  submittingInline,
  onOpenDetails,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'employee_name',
        label: 'Employee',
        render: (val, item) => (
          <div 
            className="cursor-pointer" 
            onClick={(e) => {
              e.stopPropagation()
              onOpenDetails(item, 'view')
            }}
          >
            <div className="fw-medium text-dark text-underline-hover">{val || 'N/A'}</div>
            <div className="fs-12 text-muted">{item.employee_id_display}</div>
          </div>
        ),
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        render: (val) => (
          <div className="fw-medium text-dark">
            {val || 'N/A'}
          </div>
        ),
      },
      {
        key: 'date',
        label: 'Date',
        render: (val) => (
          <div className="fw-medium text-dark">
            {formatDate(val) || 'N/A'}
          </div>
        ),
      },
      {
        key: 'amount',
        label: 'Amount',
        width: 160,
        render: (val, item) => {
          if (editingId === item.pk) {
            return (
              <div onClick={(e) => e.stopPropagation()}>
                <InputGroup size="sm" style={{ width: '120px' }}>
                  <Form.Control
                    type="number"
                    className="bg-white border-primary"
                    style={{ fontSize: '12px' }}
                    value={editingAmount}
                    onChange={(e) => setEditingAmount(e.target.value)}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSaveInline(item.pk)
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                  />
                  <Button 
                    variant="primary"
                    disabled={submittingInline}
                    onClick={() => onSaveInline(item.pk)}
                    title="Save"
                  >
                    <IconifyIcon icon="solar:check-read-bold" width={16} />
                  </Button>
                </InputGroup>
              </div>
            )
          }
          return (
            <div className="fw-bold text-danger">
              {val ? Number(val).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}
            </div>
          )
        },
      },
    ],
    [editingId, editingAmount, setEditingAmount, onSaveInline, setEditingId, onOpenDetails, submittingInline],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: (item) => onOpenDetails(item, 'view'),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-new-square-broken',
        variant: 'soft-primary',
        visible: (item) => can.update,
        onClick: (item) => {
          if (editingId === item.pk) {
            setEditingId(null)
          } else {
            setEditingId(item.pk)
            setEditingAmount(item.amount)
          }
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: (item) => can.delete,
        onClick: (item) => {
          setSelected(item)
          setDeleteError('')
          deleteConfirmModal.show()
        },
      },
    ],
    [can, deleteConfirmModal, setSelected, setDeleteError, onOpenDetails, setEditingId, setEditingAmount],
  )

  return { columns, actions }
}
