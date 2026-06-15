import { useState, useEffect, useCallback } from 'react'
import { Badge, Button, Card, CardHeader, CardBody, Form, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import { useDepositSlipTableConfig } from '../hooks/useDepositSlipTableConfig'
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

  const columns = useDepositSlipTableConfig({
    uiPermissions,
    setChequesSlip,
  })

  return (
    <>
      <div className="p-3">
        <Card className="border mb-2">
          <CardHeader className="py-2 border-bottom">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <small className="text-muted">
                Showing {filtered.length} deposit slip(s)
              </small>

              <div className="d-flex gap-2 align-items-center">
                <div style={{ maxWidth: 350, width: '100%' }}>
                  <InputGroup size="sm">
                    <InputGroup.Text className="bg-light border-end-0">
                      <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                    </InputGroup.Text>
                    <Form.Control
                      className="border-start-0 bg-light"
                      placeholder="Search by slip number…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    {search && (
                      <Button variant="outline-secondary" size="sm" onClick={() => setSearch('')}>
                        <IconifyIcon icon="solar:close-circle-broken" />
                      </Button>
                    )}
                  </InputGroup>
                </div>

                {uiPermissions.canCreate && (
                  <Button variant="primary" size="sm" style={{ height: 32 }} className="d-inline-flex align-items-center justify-content-center" onClick={() => setShowModal(true)}>
                    <IconifyIcon icon="solar:plus-broken" className="me-1" /> New Deposit Slip
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>

          <CardBody className="p-0">
            <TableView
              data={filtered}
              columns={columns}
              loading={loading}
              emptyText="No deposit slips found."
              onRowClick={(r) => uiPermissions.canUpdate && setChequesSlip(r)}
              rowClassName={() => uiPermissions.canUpdate ? 'cursor-pointer' : ''}
            />
          </CardBody>
        </Card>
      </div>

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
