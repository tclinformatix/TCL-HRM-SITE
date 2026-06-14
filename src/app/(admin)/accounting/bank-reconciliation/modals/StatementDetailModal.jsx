import { useState, useEffect, useCallback, Fragment } from 'react'
import { Modal, Button, Spinner, Badge, Table, Row, Col, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'
import { reconciliationApi, LINE_MATCH_COLORS, STATEMENT_STATUS_COLORS } from '../utils/reconciliationApi'
import { toArray } from '../../accounting-configuration/shared/normalize'

/**
 * Matching workbench for a single statement: auto-match the whole statement, or
 * per-line fetch suggestions → manual match / unmatch.
 */
const StatementDetailModal = ({ statementId, onHide, onChanged, showAlert }) => {
  const [stmt, setStmt] = useState(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [suggestions, setSuggestions] = useState({}) // lineId -> [suggestion]
  const [openLine, setOpenLine] = useState(null)

  const load = useCallback(async () => {
    if (!statementId) { setStmt(null); return }
    try {
      setLoading(true); setError('')
      setStmt(await reconciliationApi.statements.get(statementId))
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [statementId])

  useEffect(() => { load() }, [load])

  const autoMatch = async () => {
    try {
      setBusy(true)
      const res = await reconciliationApi.statements.autoMatch(statementId)
      showAlert?.(res?.message || 'Auto-match complete', 'success')
      await load(); onChanged?.()
    } catch (e) { showAlert?.(e.message, 'danger') } finally { setBusy(false) }
  }

  const suggest = async (line) => {
    if (openLine === line.id) { setOpenLine(null); return }
    setOpenLine(line.id)
    if (suggestions[line.id]) return
    try {
      const res = await reconciliationApi.matching.suggest(line.id)
      setSuggestions((p) => ({ ...p, [line.id]: toArray(res?.suggestions ?? res) }))
    } catch (e) { showAlert?.(e.message, 'danger') }
  }

  const manualMatch = async (line, s) => {
    try {
      setBusy(true)
      await reconciliationApi.matching.manualMatch(line.id, s.journal_line || s.id)
      showAlert?.('Matched', 'success')
      setOpenLine(null)
      await load(); onChanged?.()
    } catch (e) { showAlert?.(e.message, 'danger') } finally { setBusy(false) }
  }

  const unmatch = async (line) => {
    try {
      setBusy(true)
      await reconciliationApi.matching.unmatch(line.id)
      showAlert?.('Unmatched', 'success')
      await load(); onChanged?.()
    } catch (e) { showAlert?.(e.message, 'danger') } finally { setBusy(false) }
  }

  const lines = toArray(stmt?.lines)

  return (
    <Modal show={!!statementId} onHide={onHide} size="xl" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title><IconifyIcon icon="solar:tuning-square-broken" className="me-2" />Matching Workbench</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        {loading || !stmt ? (
          <div className="text-center py-4"><Spinner animation="border" variant="primary" /></div>
        ) : (
          <>
            <Row className="mb-3 align-items-center">
              <Col><div className="text-muted small">Bank A/C</div><div className="fw-semibold">{stmt.bank_account_number}</div></Col>
              <Col><div className="text-muted small">Period</div><div className="fw-semibold">{stmt.period_start} → {stmt.period_end}</div></Col>
              <Col><div className="text-muted small">Opening / Closing</div><div className="fw-semibold">{formatAmount(stmt.opening_balance)} / {formatAmount(stmt.closing_balance)}</div></Col>
              <Col><div className="text-muted small">Status</div><Badge bg={STATEMENT_STATUS_COLORS[stmt.status] || 'secondary'}>{stmt.status}</Badge></Col>
              <Col xs="auto">
                <Button variant="primary" disabled={busy} onClick={autoMatch}>
                  <IconifyIcon icon="solar:magic-stick-3-broken" className="me-1" />Auto-match
                </Button>
              </Col>
            </Row>

            <Table className="align-middle" size="sm">
              <thead className="bg-light-subtle">
                <tr><th>Date</th><th>Description</th><th>Ref</th><th className="text-end">Amount</th><th>Match</th><th style={{ width: 160 }} /></tr>
              </thead>
              <tbody>
                {lines.length === 0 ? (
                  <tr><td colSpan={6} className="text-center text-muted py-3">No statement lines.</td></tr>
                ) : lines.map((l) => (
                  <Fragment key={l.id}>
                    <tr>
                      <td>{l.line_date}</td>
                      <td>{l.description}</td>
                      <td>{l.bank_ref || '—'}</td>
                      <td className="text-end">{formatAmount(l.amount)}</td>
                      <td><Badge bg={LINE_MATCH_COLORS[l.match_status] || 'secondary'}>{l.match_status}</Badge></td>
                      <td className="text-end">
                        {l.match_status === 'MATCHED' ? (
                          <Button variant="soft-danger" size="sm" disabled={busy} onClick={() => unmatch(l)}>
                            <IconifyIcon icon="solar:link-broken-broken" className="me-1" />Unmatch
                          </Button>
                        ) : (
                          <Button variant="soft-primary" size="sm" onClick={() => suggest(l)}>
                            <IconifyIcon icon="solar:magnifer-broken" className="me-1" />Suggest
                          </Button>
                        )}
                      </td>
                    </tr>
                    {openLine === l.id && (
                      <tr>
                        <td colSpan={6} className="bg-light-subtle">
                          {!suggestions[l.id] ? (
                            <div className="py-2 text-center"><Spinner animation="border" size="sm" /></div>
                          ) : suggestions[l.id].length === 0 ? (
                            <div className="py-2 text-muted small">No suggested GL matches.</div>
                          ) : (
                            <div className="d-flex flex-column gap-1 py-1">
                              {suggestions[l.id].map((s, i) => (
                                <div key={i} className="d-flex align-items-center justify-content-between border rounded px-2 py-1 bg-white">
                                  <span className="small">
                                    {s.description || s.narration || s.doc_no || s.journal_line || `Journal line ${i + 1}`}
                                    {s.amount != null ? ` · ${formatAmount(s.amount)}` : ''}
                                    {s.confidence != null ? ` · ${Math.round(s.confidence * 100)}%` : ''}
                                  </span>
                                  <Button variant="soft-success" size="sm" disabled={busy} onClick={() => manualMatch(l, s)}>Match</Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </Table>
          </>
        )}
      </Modal.Body>
      <Modal.Footer><Button variant="secondary" onClick={onHide}>Close</Button></Modal.Footer>
    </Modal>
  )
}

export default StatementDetailModal
