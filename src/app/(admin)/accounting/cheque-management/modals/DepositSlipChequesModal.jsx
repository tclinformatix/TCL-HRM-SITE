import { useState, useEffect, useMemo } from 'react'
import { Modal, Button, Form, Spinner, Alert, Table, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { chequeApi } from '../utils/chequeApi'
import { toArray, fmt } from '../utils/helper'

/**
 * Add received cheques to a deposit slip. Candidates = incoming cheques in
 * RECEIVED / DEPOSITED state for the company that aren't already on a slip.
 */
const DepositSlipChequesModal = ({ slip, companyId, onHide, onSaved, showAlert }) => {
  const [candidates, setCandidates] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!slip) { setCandidates([]); setSelected({}); return }
    ;(async () => {
      try {
        setLoading(true); setError('')
        const res = await chequeApi.cheques.fetch({ company: companyId, direction: 'RECEIVED', pageSize: 200 })
        const list = toArray(res?.results ?? res?.data ?? res)
          .filter((c) => ['RECEIVED', 'DEPOSITED'].includes(c.status))
        setCandidates(list)
        setSelected({})
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [slip, companyId])

  const chosen = useMemo(() => Object.keys(selected).filter((k) => selected[k]), [selected])

  const save = async () => {
    if (chosen.length === 0) return
    try {
      setBusy(true); setError('')
      await chequeApi.slips.addCheques(slip.id, chosen)
      showAlert?.(`${chosen.length} cheque(s) added`, 'success')
      onSaved?.()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={!!slip} onHide={onHide} centered scrollable size="lg">
      <Modal.Header closeButton>
        <Modal.Title><IconifyIcon icon="solar:add-square-broken" className="me-2" />Add Cheques · {slip?.slip_number}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        {loading ? (
          <div className="text-center py-4"><Spinner animation="border" variant="primary" /></div>
        ) : candidates.length === 0 ? (
          <p className="text-muted text-center mb-0">No received cheques available to deposit.</p>
        ) : (
          <Table size="sm" className="align-middle mb-0">
            <thead><tr><th style={{ width: 40 }} /><th>Cheque No</th><th>Drawer</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              {candidates.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Form.Check
                      checked={!!selected[c.id]}
                      onChange={(e) => setSelected((p) => ({ ...p, [c.id]: e.target.checked }))}
                    />
                  </td>
                  <td>{c.cheque_number}</td>
                  <td>{c.drawer_name || '—'}</td>
                  <td>{fmt(c.amount)}</td>
                  <td><Badge bg="info">{c.status_display || c.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide} disabled={busy}>Cancel</Button>
        <Button variant="primary" onClick={save} disabled={busy || chosen.length === 0}>
          {busy ? <><Spinner animation="border" size="sm" className="me-1" />Adding…</> : `Add ${chosen.length || ''} cheque(s)`}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

export default DepositSlipChequesModal
