import { useState, useEffect, useCallback } from 'react'
import { Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DataTablePanel from '../../accounting-configuration/shared/DataTablePanel'
import DepositSlipModal from '../modals/DepositSlipModal'
import DepositSlipChequesModal from '../modals/DepositSlipChequesModal'
import { chequeApi } from '../utils/chequeApi'
import { toArray } from '../utils/helper'

/** Deposit slips: bundle received cheques for a single bank deposit. */
const DepositSlipTableSection = ({ companyId, bankAccount, bankAccounts, uiPermissions, showAlert }) => {
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [chequesSlip, setChequesSlip] = useState(null)

  const fetchData = useCallback(async () => {
    if (!companyId) return
    try {
      setLoading(true)
      const res = await chequeApi.slips.fetch(companyId)
      setItems(toArray(res?.results ?? res?.data ?? res))
    } catch (e) {
      showAlert(`Failed to load deposit slips: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  const filtered = search.trim()
    ? items.filter((s) => [s.slip_number, s.remarks].some((v) => v?.toLowerCase?.().includes(search.trim().toLowerCase())))
    : items

  const columns = [
    { key: 'slip_number', header: 'Slip No', render: (r) => <strong>{r.slip_number}</strong> },
    { key: 'deposit_date', header: 'Deposit Date' },
    { key: 'cheques', header: 'Cheques', render: (r) => <Badge bg="info">{(r.cheques || []).length}</Badge> },
    { key: 'remarks', header: 'Remarks', render: (r) => r.remarks || '—' },
    {
      key: 'actions', header: 'Actions', style: { width: 130 },
      render: (r) => (
        uiPermissions.canUpdate ? (
          <Button variant="soft-primary" size="sm" onClick={() => setChequesSlip(r)}>
            <IconifyIcon icon="solar:add-square-broken" className="me-1" />Cheques
          </Button>
        ) : null
      ),
    },
  ]

  return (
    <>
      <DataTablePanel
        loading={loading}
        items={filtered}
        columns={columns}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search by slip number…"
        canCreate={uiPermissions.canCreate}
        onCreate={() => setShowModal(true)}
        createLabel="New Deposit Slip"
        emptyIcon="solar:bill-check-broken"
        emptyTitle="No deposit slips"
        emptySubtitle="Bundle received cheques onto a deposit slip for the bank."
        footerNote={`Showing ${filtered.length} deposit slip(s)`}
      />

      <DepositSlipModal
        show={showModal}
        companyId={companyId}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => setShowModal(false)}
        onSaved={() => { setShowModal(false); fetchData() }}
        showAlert={showAlert}
      />

      <DepositSlipChequesModal
        slip={chequesSlip}
        companyId={companyId}
        onHide={() => setChequesSlip(null)}
        onSaved={() => { setChequesSlip(null); fetchData() }}
        showAlert={showAlert}
      />
    </>
  )
}

export default DepositSlipTableSection
