import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { truncateText } from '@/utils/text'

export const getStatusBadge = (status) => {
  const lower = String(status).toLowerCase()
  if (['approved', 'issued', 'allocated', 'returned'].includes(lower)) return 'success'
  if (['pending approval', 'submitted', 'return requested', 'modification required'].includes(lower)) return 'warning'
  if (['rejected', 'damaged', 'lost'].includes(lower)) return 'danger'
  return 'secondary'
}

export const useAssetRequestTableConfig = ({
  router,
  company,
  can,
  setSelected,
  setDeleteError,
  deleteConfirmModal,
  recordHistoryModal,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'id',
        label: 'ID',
        render: (val) => <span className="fw-semibold text-primary">#{val}</span>,
      },
      {
        key: 'requester',
        label: 'Requester',
        render: (val) => (
          <div>
            <div className="entity-name-link fw-medium text-dark">{truncateText(val?.employee_name, 20) || 'N/A'}</div>
            <div className="small text-muted">{val?.employee_id}</div>
          </div>
        ),
      },
      {
        key: 'request_type',
        label: 'Type',
        render: (val) => (
          <Badge bg="info" className="bg-opacity-10 text-info fw-normal fs-12">
            {val}
          </Badge>
        ),
      },
      {
        key: 'project',
        label: 'Project',
        render: (val) => (val ? truncateText(val, 20) : <span className="text-muted small">N/A</span>),
      },
      {
        key: 'sub_category',
        label: 'Sub Category',
        render: (val) => <div className="fw-medium text-dark">{truncateText(val, 20) || 'N/A'}</div>,
      },
      {
        key: 'description',
        label: 'Description',
        render: (val) => (
          <div className="small text-muted text-truncate" style={{ maxWidth: '200px' }} title={val}>
            {truncateText(val, 30) || '—'}
          </div>
        ),
      },
      {
        key: 'quantity',
        label: 'Qty',
        align: 'center',
        render: (val) => <span className="badge bg-light text-dark border">{val}</span>,
      },
      {
        key: 'required_date',
        label: 'Required Date',
        render: (val) => <div className="fs-13">{val ? new Date(val).toLocaleDateString() : 'N/A'}</div>,
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => (
          <Badge bg={getStatusBadge(val)} className="px-2 py-1">
            {val}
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
        variant: 'soft-primary',
        onClick: (item) => router.push(`/asset-management/asset-request/${item.id}?company=${company}`),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (item) => {
          setSelected(item)
          setDeleteError('')
          deleteConfirmModal.show()
        },
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (item) => {
          setSelected(item)
          recordHistoryModal.show()
        },
      },
    ],
    [company, router, can, deleteConfirmModal, recordHistoryModal, setSelected, setDeleteError],
  )

  return { columns, actions }
}
