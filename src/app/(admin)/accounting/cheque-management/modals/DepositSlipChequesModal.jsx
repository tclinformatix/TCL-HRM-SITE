import { useState, useEffect, useMemo, useRef } from 'react'
import { Modal, Form, Spinner, Table, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { chequeApi } from '../utils/chequeApi'
import { toArray, fmt, STATUS_COLORS } from '../utils/helper'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

/**
 * Add received cheques to a deposit slip. Candidates = incoming cheques in
 * RECEIVED / DEPOSITED state for the company that aren't already on a slip.
 */
const DepositSlipChequesModal = ({ slip, companyId, autoSelectChequeId, onHide, onSaved, showAlert }) => {
  const [candidates, setCandidates] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState({})
  const [busy, setBusy] = useState(false)

  const selectAllRef = useRef(null)

  // Sync indeterminate state for Select All checkbox
  useEffect(() => {
    if (selectAllRef.current) {
      const selectedCount = candidates.filter((c) => selected[c.id]).length
      selectAllRef.current.indeterminate = selectedCount > 0 && selectedCount < candidates.length
    }
  }, [selected, candidates])

  useEffect(() => {
    if (!slip) { setCandidates([]); setSelected({}); return }
    ;(async () => {
      try {
        setLoading(true)
        const res = await chequeApi.lookups.depositSlipUtils(companyId)
        const list = toArray(res?.cheques)
        setCandidates(list)
        if (autoSelectChequeId) {
          setSelected({ [autoSelectChequeId]: true })
        } else {
          setSelected({})
        }
      } catch (e) {
        showToast(e.message || 'Failed to fetch candidate cheques', 'danger')
      } finally {
        setLoading(false)
      }
    })()
  }, [slip, companyId, autoSelectChequeId])

  const chosen = useMemo(() => Object.keys(selected).filter((k) => selected[k]), [selected])

  const save = async () => {
    if (chosen.length === 0) return
    try {
      setBusy(true)
      await chequeApi.slips.addCheques(slip.id, chosen)
      showAlert?.(`${chosen.length} cheque(s) added`, 'success')
      onSaved?.()
    } catch (e) {
      showToast(e.message || 'Failed to add cheques', 'danger')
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
        {loading ? (
          <div className="text-center py-4"><Spinner animation="border" variant="primary" /></div>
        ) : candidates.length === 0 ? (
          <p className="text-muted text-center mb-0">No received cheques available to deposit.</p>
        ) : (
          <>
            <div className="d-flex justify-content-between align-items-center mb-2 px-1">
              <span className="text-muted small">{candidates.length} cheque(s) available</span>
              <AppButton 
                variant="soft-primary" 
                size="sm"
                className="py-1 px-2 text-xs"
                onClick={() => {
                  const allSelected = candidates.length > 0 && candidates.every((c) => !!selected[c.id])
                  const next = {}
                  candidates.forEach((c) => {
                    next[c.id] = !allSelected
                  })
                  setSelected(next)
                }}
              >
                {candidates.length > 0 && candidates.every((c) => !!selected[c.id]) ? 'Deselect All' : 'Select All'}
              </AppButton>
            </div>
            <Table size="sm" className="align-middle mb-0">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input
                      type="checkbox"
                      ref={selectAllRef}
                      className="form-check-input"
                      checked={candidates.length > 0 && candidates.every((c) => !!selected[c.id])}
                      onChange={(e) => {
                        const checked = e.target.checked
                        const next = {}
                        candidates.forEach((c) => {
                          next[c.id] = checked
                        })
                        setSelected(next)
                      }}
                    />
                  </th>
                  <th>Cheque No</th>
                  <th>Drawer</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Form.Check
                        checked={!!selected[c.id]}
                        onChange={(e) => setSelected((p) => ({
 ...p,
[c.id]: e.target.checked 
}))}
                      />
                    </td>
                    <td>{c.cheque_number}</td>
                    <td>{c.drawer_name || '—'}</td>
                    <td>{fmt(c.amount)}</td>
                    <td>
                      <Badge bg={STATUS_COLORS[c.status] || 'info'}>
                        {c.status_display || c.status || 'Received'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        <AppButton variant="outline-secondary" onClick={onHide} disabled={busy}>Cancel</AppButton>
        <AppButton variant="primary" onClick={save} disabled={busy || chosen.length === 0}>
          {busy ? <><Spinner animation="border" size="sm" className="" />Adding…</> : `Add ${chosen.length || ''} cheque(s)`}
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default DepositSlipChequesModal
