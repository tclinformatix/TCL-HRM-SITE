import { useMemo } from 'react'

export const useMessFoodingHeaderTableConfig = ({
  can,
  setSelected,
  setDeleteError,
  deleteConfirmModal,
  messFoodingHeaderModal,
  setModalMode,
  router,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'mess_fooding_location',
        label: 'Location',
        width: '400px',
        render: (val) => <div className="fw-medium text-dark text-decoration-none-hover cursor-pointer text-underline-hover">{val || 'N/A'}</div>,
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        width: '200px',
        render: (val) => <div className="fw-medium text-dark text-decoration-none-hover cursor-pointer text-underline-hover">{val || 'N/A'}</div>,
      },
      {
        key: 'status',
        label: 'Status',
        width: '150px',
      },
      {
        // "Collected" as a status only says a payroll run charged this header. It does not
        // say how much reached the ledger, and a voucher that is still awaiting posting or
        // has since been reversed looks identical to one that is posted. This column is the
        // difference, at a glance; the detail page breaks it down per run.
        key: 'payroll_collections',
        label: 'Collected by Payroll',
        width: '220px',
        render: (collections) => {
          const rows = collections || []
          if (!rows.length) return <span className="text-muted">—</span>

          const total = rows.reduce((sum, c) => sum + Number(c.amount || 0), 0)
          const unposted = rows.filter((c) => c.voucher_status !== 'POSTED').length
          return (
            <div>
              <div className="fw-semibold">
                {total.toLocaleString(undefined, {
                  minimumFractionDigits: 2, maximumFractionDigits: 2,
                })}
              </div>
              <small className={unposted ? 'text-warning' : 'text-success'}>
                {unposted
                  ? `${unposted} of ${rows.length} voucher(s) not posted`
                  : `${rows.length} voucher(s) posted`}
              </small>
            </div>
          )
        },
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        visible: true,
        onClick: (item) => {
          router.push(`/mess-fooding/mess-fooding-header/${item.pk}`)
        },
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: (item) => can.delete && item.status !== 'Finalized',
        onClick: (item) => {
          setSelected(item)
          setDeleteError('')
          deleteConfirmModal.show()
        },
      },
    ],
    [can, deleteConfirmModal, setSelected, setDeleteError, router],
  )

  return { columns, actions }
}
