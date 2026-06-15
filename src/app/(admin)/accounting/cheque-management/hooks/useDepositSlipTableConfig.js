import { useMemo } from 'react'
import { Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export const useDepositSlipTableConfig = ({
  uiPermissions,
  setChequesSlip,
}) => {
  return useMemo(
    () => [
      { key: 'slip_number', label: 'Slip No', underlineOnHover: true, render: (v, r) => <strong>{r.slip_number}</strong> },
      { key: 'deposit_date', label: 'Deposit Date', align: 'center' },
      { key: 'cheques', label: 'Cheques', align: 'center', render: (v, r) => <Badge bg="info">{(r.cheques || []).length}</Badge> },
      { key: 'remarks', label: 'Remarks', render: (v, r) => r.remarks || '—' },
      {
        key: 'actions', label: 'Actions', align: 'end',
        render: (v, r) => (
          uiPermissions.canUpdate ? (
            <div className="d-flex justify-content-end" onClick={(e) => e.stopPropagation()}>
              <Button variant="soft-primary" size="sm" onClick={() => setChequesSlip(r)}>
                <IconifyIcon icon="solar:add-square-broken" className="me-1" />Cheques
              </Button>
            </div>
          ) : null
        ),
      },
    ],
    [uiPermissions, setChequesSlip]
  )
}
