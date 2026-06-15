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
  const [splits, setSplits] = useState({}) // lineId -> [combo]
  const [openSplit, setOpenSplit] = useState(null)
  const [groups, setGroups] = useState({}) // lineId -> [combo]
  const [openGroup, setOpenGroup] = useState(null)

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
    setOpenLine(line.id); setOpenSplit(null); setOpenGroup(null)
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

  const suggestSplit = async (line) => {
    if (openSplit === line.id) { setOpenSplit(null); return }
    setOpenSplit(line.id); setOpenLine(null); setOpenGroup(null)
    if (splits[line.id]) return
    try {
      const res = await reconciliationApi.matching.suggestSplit(line.id)
      setSplits((p) => ({ ...p, [line.id]: toArray(res?.combinations ?? res) }))
    } catch (e) { showAlert?.(e.message, 'danger') }
  }

  const applySplit = async (line, combo) => {
    try {
      setBusy(true)
      await reconciliationApi.matching.splitMatch(line.id, combo.lines.map((l) => l.journal_line))
      showAlert?.('Split matched', 'success')
      setOpenSplit(null)
      await load(); onChanged?.()
    } catch (e) { showAlert?.(e.message, 'danger') } finally { setBusy(false) }
  }

  const suggestGroup = async (line) => {
    if (openGroup === line.id) { setOpenGroup(null); return }
    setOpenGroup(line.id); setOpenLine(null); setOpenSplit(null)
    if (groups[line.id]) return
    try {
      const res = await reconciliationApi.matching.suggestGroup(line.id)
      setGroups((p) => ({ ...p, [line.id]: toArray(res?.combinations ?? res) }))
    } catch (e) { showAlert?.(e.message, 'danger') }
  }

  const applyGroup = async (combo) => {
    try {
      setBusy(true)
      await reconciliationApi.matching.groupMatch(combo.statement_lines.map((s) => s.id), combo.journal_line)
      showAlert?.('Grouped & matched', 'success')
      setOpenGroup(null)
      await load(); onChanged?.()
    } catch (e) { showAlert?.(e.message, 'danger') } finally { setBusy(false) }
  }

  const exportStatement = async (format) => {
    try {
      setBusy(true)
      await reconciliationApi.statements.export(statementId, format)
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
              <Col xs="auto" className="d-flex gap-2">
                <Button variant="primary" disabled={busy} onClick={autoMatch}>
                  <IconifyIcon icon="solar:magic-stick-3-broken" className="me-1" />Auto-match
                </Button>
                <Button variant="soft-danger" disabled={busy} onClick={() => exportStatement('pdf')} title="Export PDF">
                  <IconifyIcon icon="solar:file-text-broken" className="me-1" />PDF
                </Button>
                <Button variant="soft-success" disabled={busy} onClick={() => exportStatement('xlsx')} title="Export Excel">
                  <IconifyIcon icon="solar:file-download-broken" className="me-1" />XLSX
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
                          <div className="d-inline-flex gap-1">
                            <Button variant="soft-primary" size="sm" onClick={() => suggest(l)}>
                              <IconifyIcon icon="solar:magnifer-broken" className="me-1" />Suggest
                            </Button>
                            <Button variant="soft-secondary" size="sm" onClick={() => suggestSplit(l)} title="One statement line → several GL lines">
                              <IconifyIcon icon="solar:square-share-line-broken" className="me-1" />Split
                            </Button>
                            <Button variant="soft-info" size="sm" onClick={() => suggestGroup(l)} title="Several statement lines → one GL line">
                              <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-1" />Group
                            </Button>
                          </div>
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
                    {openGroup === l.id && (
                      <tr>
                        <td colSpan={6} className="bg-light-subtle">
                          <div className="small text-muted mb-1">
                            Group this line ({formatAmount(l.amount)}) with sibling statement lines that together equal one GL line:
                          </div>
                          {!groups[l.id] ? (
                            <div className="py-2 text-center"><Spinner animation="border" size="sm" /></div>
                          ) : groups[l.id].length === 0 ? (
                            <div className="py-2 text-muted small">No statement-line groups sum to a single GL line.</div>
                          ) : (
                            <div className="d-flex flex-column gap-2 py-1">
                              {groups[l.id].map((combo, ci) => (
                                <div key={ci} className="border rounded px-2 py-2 bg-white">
                                  <div className="d-flex align-items-center justify-content-between mb-1">
                                    <span className="fw-semibold small">
                                      {combo.statement_lines.length} statement lines · total {formatAmount(combo.total)} → GL {combo.gl_doc_no || '—'} ({formatAmount(combo.gl_signed_amount)})
                                    </span>
                                    <Button variant="soft-success" size="sm" disabled={busy} onClick={() => applyGroup(combo)}>
                                      Apply group
                                    </Button>
                                  </div>
                                  <ul className="mb-0 ps-3 small text-muted">
                                    {combo.statement_lines.map((s, si) => (
                                      <li key={si}>{s.line_date} · {s.description || '—'} · {formatAmount(s.amount)}</li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                    {openSplit === l.id && (
                      <tr>
                        <td colSpan={6} className="bg-light-subtle">
                          <div className="small text-muted mb-1">
                            Split this line ({formatAmount(l.amount)}) across several GL lines that sum to it:
                          </div>
                          {!splits[l.id] ? (
                            <div className="py-2 text-center"><Spinner animation="border" size="sm" /></div>
                          ) : splits[l.id].length === 0 ? (
                            <div className="py-2 text-muted small">No GL combinations sum to this amount.</div>
                          ) : (
                            <div className="d-flex flex-column gap-2 py-1">
                              {splits[l.id].map((combo, ci) => (
                                <div key={ci} className="border rounded px-2 py-2 bg-white">
                                  <div className="d-flex align-items-center justify-content-between mb-1">
                                    <span className="fw-semibold small">
                                      {combo.lines.length} GL lines · total {formatAmount(combo.total)} · avg gap {combo.avg_day_gap}d
                                    </span>
                                    <Button variant="soft-success" size="sm" disabled={busy} onClick={() => applySplit(l, combo)}>
                                      Apply split
                                    </Button>
                                  </div>
                                  <ul className="mb-0 ps-3 small text-muted">
                                    {combo.lines.map((gl, gi) => (
                                      <li key={gi}>
                                        {gl.entry_date} · {gl.doc_no || '—'} · {gl.description || '—'} · {formatAmount(gl.signed_amount)}
                                      </li>
                                    ))}
                                  </ul>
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
