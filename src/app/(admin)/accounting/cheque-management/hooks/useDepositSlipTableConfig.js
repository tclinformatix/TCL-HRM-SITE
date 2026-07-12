import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useDepositSlipTableConfig = ({
  canUpdate,
  canAuditView,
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
        visible: canUpdate,
        onClick: (r) => setChequesSlip(r),
      },
      {
        key: 'history',
        onClick: (r) => handleShowRecordHistory(r),
      },
    ],
    [canUpdate, canAuditView, setChequesSlip, handleShowRecordHistory],
  )

  return {
 columns,
actions 
}
}
