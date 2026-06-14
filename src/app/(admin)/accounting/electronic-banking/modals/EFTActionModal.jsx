import { useState, useEffect } from 'react'
import { Modal, Button, Form, Spinner, Alert } from 'react-bootstrap'
import { eftApi } from '../utils/eftApi'

/** acknowledge/settle (settlement_ref) or reject (reason). action = { inst, key, needs, label } */
const EFTActionModal = ({ action, onHide, onDone, showAlert }) => {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { if (action) { setValue(''); setError('') } }, [action])
  if (!action) return null
  const { inst, key, needs, label } = action

  const submit = async (e) => {
    e.preventDefault()
    try {
      setBusy(true); setError('')
      if (key === 'acknowledge') await eftApi.acknowledge(inst.id, value)
      else if (key === 'settle') await eftApi.settle(inst.id, value)
      else if (key === 'reject') await eftApi.reject(inst.id, value)
      showAlert?.(`${label} done`, 'success')
      onDone?.()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <Modal show={!!action} onHide={onHide} centered>
      <Modal.Header closeButton><Modal.Title>{label} · {inst.file_ref || 'EFT file'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group>
            <Form.Label>{needs === 'reason' ? 'Reason' : 'Settlement reference'}</Form.Label>
            {needs === 'reason'
              ? <Form.Control as="textarea" rows={3} value={value} onChange={(e) => setValue(e.target.value)} />
              : <Form.Control value={value} onChange={(e) => setValue(e.target.value)} placeholder="Bank settlement ref" />}
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={busy}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={busy}>
            {busy ? <><Spinner animation="border" size="sm" className="me-1" />Working…</> : `Confirm ${label}`}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default EFTActionModal
