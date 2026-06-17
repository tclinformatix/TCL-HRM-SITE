import { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner, Alert, Table, Badge } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import { toArray } from '../../accounting-configuration/shared/normalize'
import useOpt from '@/hooks/useOpt'
import { eftApi } from '../utils/eftApi'

/** Generate an EFT file from approved/released payments on a bank account. */
const EFTGenerateModal = ({ show, companyId, onHide, onSaved, showAlert, channels, formats }) => {
  const [bankAccount, setBankAccount] = useState('')
  const [channel, setChannel] = useState('')
  const [fileFormat, setFileFormat] = useState('')
  const [bankAccounts, setBankAccounts] = useState([])
  const [payments, setPayments] = useState([])
  const [selected, setSelected] = useState({})
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const channelOptions = useOpt(channels)
  const formatOptions = useOpt(formats)

  useEffect(() => {
    if (channelOptions.length > 0 && !channel) {
      setChannel(channelOptions[0].value)
    }
  }, [channelOptions, channel])

  useEffect(() => {
    if (formatOptions.length > 0 && !fileFormat) {
      setFileFormat(formatOptions[0].value)
    }
  }, [formatOptions, fileFormat])

  useEffect(() => {
    if (!show || !companyId) return
    setBankAccount('')
    setSelected({})
    setError('')
    ;(async () => {
      try {
        setLoading(true)
        const [ba, pays] = await Promise.all([
          eftApi.lookups.bankAccounts(companyId).catch(() => ({ results: [] })),
          eftApi.lookups.payments(companyId, 'RELEASED').catch(() => ({ results: [] })),
        ])
        setBankAccounts(toArray(ba?.results ?? ba?.data ?? ba))
        setPayments(toArray(pays?.results ?? pays?.data ?? pays))
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    })()
  }, [show, companyId])

  const chosen = useMemo(() => Object.keys(selected).filter((k) => selected[k]), [selected])
  const total = useMemo(
    () => payments.filter((p) => selected[p.id]).reduce((s, p) => s + Number(p.amount || 0), 0),
    [payments, selected],
  )

  const submit = async (e) => {
    e.preventDefault()
    if (!bankAccount) {
      setError('Select a bank account')
      return
    }
    if (chosen.length === 0) {
      setError('Select at least one payment')
      return
    }
    try {
      setSubmitting(true)
      setError('')
      await eftApi.generate({ bank_account: bankAccount, channel, file_format: fileFormat, payments: chosen })
      showAlert?.('EFT file generated', 'success')
      onSaved?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:server-broken" className="me-2" />
          Generate EFT File
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Row>
            <Col md={5}>
              <Form.Group className="mb-2">
                <Form.Label>
                  Bank Account <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select value={bankAccount} onChange={(e) => setBankAccount(e.target.value)}>
                  <option value="">-- Select --</option>
                  {bankAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.account_number || a.id}
                      {a.bank_name ? ` — ${a.bank_name}` : ''}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-2">
                <Form.Label>Channel</Form.Label>
                <Form.Select value={channel} onChange={(e) => setChannel(e.target.value)}>
                  {channelOptions.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group className="mb-2">
                <Form.Label>Format</Form.Label>
                <Form.Select value={fileFormat} onChange={(e) => setFileFormat(e.target.value)}>
                  {formatOptions.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>

          <div className="d-flex align-items-center justify-content-between mt-2 mb-1">
            <strong>Released payments</strong>
            <span className="text-muted small">
              {chosen.length} selected · {formatAmount(total)}
            </span>
          </div>
          {loading ? (
            <div className="text-center py-4">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : payments.length === 0 ? (
            <p className="text-muted text-center py-3 mb-0">No released payments available for this company.</p>
          ) : (
            <Table size="sm" className="align-middle mb-0">
              <thead>
                <tr>
                  <th style={{ width: 40 }} />
                  <th>Payment</th>
                  <th>Payee</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Form.Check
                        checked={!!selected[p.id]}
                        onChange={(e) => setSelected((s) => ({ ...s, [p.id]: e.target.checked }))}
                      />
                    </td>
                    <td>{p.payment_no}</td>
                    <td>{p.payee_name || '—'}</td>
                    <td>{formatAmount(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting || chosen.length === 0}>
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Generating…
              </>
            ) : (
              <>
                Generate{' '}
                <Badge bg="light" text="dark" className="ms-1">
                  {chosen.length}
                </Badge>
              </>
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default EFTGenerateModal
