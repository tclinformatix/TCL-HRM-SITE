import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useDepositSlipTableConfig = ({
  uiPermissions,
  setChequesSlip,
  handleShowRecordHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'slip_number',
        label: 'Slip No',
        underlineOnHover: true,
        render: (v, r) => <strong>{r.slip_number}</strong>,
      },
      {
        key: 'deposit_date',
        label: 'Deposit Date',
        align: 'center',
      },
      {
        key: 'cheques',
        label: 'Cheques',
        align: 'center',
        render: (v, r) => <Badge bg="info">{(r.cheques || []).length}</Badge>,
      },
      {
        key: 'remarks',
        label: 'Remarks',
        render: (v, r) => r.remarks || '—',
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'cheques',
        label: 'Cheques',
        icon: 'solar:add-square-broken',
        variant: 'soft-primary',
        visible: uiPermissions.canUpdate,
        onClick: (r) => setChequesSlip(r),
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: uiPermissions.canAuditView,
        onClick: (r) => handleShowRecordHistory(r),
      },
    ],
    [uiPermissions, setChequesSlip, handleShowRecordHistory],
  )

  return { columns, actions }
}
