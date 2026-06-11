'use client'

import { useState, useEffect, useCallback } from 'react'
import { Modal, Button, Form, InputGroup, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import { bankApi } from '../utils/bankApi'
import { fmt, toArray } from '../utils/helper'

const today = () => new Date().toISOString().slice(0, 10)

const HISTORY_COLUMNS = [
  { key: 'from_status', label: 'From', render: (v) => v || '—' },
  { key: 'to_status', label: 'To', render: (v) => <span className="fw-semibold">{v || '—'}</span> },
  { key: 'action_note', label: 'Note', render: (v) => <small className="text-muted">{v || '—'}</small> },
  { key: 'acted_at', label: 'When', render: (v) => (v ? new Date(v).toLocaleString() : '—') },
]

/**
 * Read-only account inspector: GL balance as-of a date + status history.
 */
const AccountDetailsModal = ({ show, account, onHide, showAlert }) => {
  const [asOf, setAsOf] = useState(today())
  const [balance, setBalance] = useState(null)
  const [balLoading, setBalLoading] = useState(false)
  const [history, setHistory] = useState([])
  const [histLoading, setHistLoading] = useState(false)

  const loadBalance = useCallback(async () => {
    if (!account?.id) return
    setBalLoading(true)
    try {
      const data = await bankApi.accounts.glBalance(account.id, asOf)
      setBalance(data?.gl_balance ?? '0')
    } catch (err) {
      showAlert?.(err.message || 'Failed to load GL balance', 'danger')
      setBalance(null)
    } finally {
      setBalLoading(false)
    }
  }, [account, asOf, showAlert])

  useEffect(() => {
    if (!show || !account?.id) return
    setAsOf(today())
    setBalance(null)
    ;(async () => {
      setHistLoading(true)
      try {
        setHistory(toArray(await bankApi.accounts.statusHistory(account.id)))
      } catch {
        setHistory([])
      } finally {
        setHistLoading(false)
      }
    })()
  }, [show, account])

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title className="d-flex align-items-center gap-2 fs-5">
          <IconifyIcon icon="solar:eye-broken" /> {account?.account_name || account?.account_number}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <h6 className="text-muted mb-2">GL Balance</h6>
        <div className="d-flex flex-wrap align-items-end gap-2 mb-2">
          <div>
            <Form.Label className="mb-1 small">As of</Form.Label>
            <InputGroup style={{ width: 220 }}>
              <Form.Control type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
              <Button variant="primary" onClick={loadBalance} disabled={balLoading}>
                {balLoading ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:refresh-broken" />}
              </Button>
            </InputGroup>
          </div>
          <div className="ms-auto text-end">
            <small className="text-muted d-block">Ledger balance</small>
            <span className="fs-4 fw-semibold text-primary">{balance == null ? '—' : fmt(balance)}</span>
          </div>
        </div>
        <p className="text-muted small">Tagged GL account: {account?.tagged_account_code || '—'}. Balance is 0 until bank transactions are posted.</p>

        <hr />
        <h6 className="text-muted mb-2">Status History</h6>
        <TableView data={history} columns={HISTORY_COLUMNS} loading={histLoading} bordered showSerial={false} emptyText="No status changes recorded." />
      </Modal.Body>
      <Modal.Footer>
        <Button variant="light" onClick={onHide}>Close</Button>
      </Modal.Footer>
    </Modal>
  )
}

export default AccountDetailsModal
