import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { defineColumn, makeTextColumn } from '@/core'

export const useDepositSlipTableConfig = ({
  canUpdate,
  canAuditView,
  setChequesSlip,
  handleShowRecordHistory,
}) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'slip_number',
        label: 'Slip No',
        weight: 'bold',
        tone: 'emphasis',
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'deposit_date',
        label: 'Deposit Date',
        align: 'center',
      }),
      defineColumn({
        key: 'cheques',
        label: 'Cheques',
        align: 'center',
        render: (v, r) => <Badge bg="info">{(r.cheques || []).length}</Badge>,
      }),
      makeTextColumn({
        key: 'remarks',
        label: 'Remarks',
      }),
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

  return { columns, actions }
}
