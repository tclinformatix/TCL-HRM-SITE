'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'
import { getHeaders } from '../../_shared/planningApi'
import { reportApi, REPORT_CATEGORIES } from '../utils/reportApi'

/**
 * ReportsView — Dashboards & Reports ▸ Reports (frontend doc tier4 reporting Screens A+B).
 * Catalogue (filtered by what the user can run) → dynamic param form from `{code}/schema`
 * → Run (sync 200 done | async 202 queued → poll get-snapshot) → generic result table +
 * multi-format export. One generic renderer drives all 44 providers — no per-report screens.
 */
const TITLE = (s) => String(s || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

// Generic table over a provider's result_json ({ rows:[...], columns?, summary? }).
const ResultTable = ({ result }) => {
  const rows = result?.rows || []
  const columns = useMemo(() => {
    if (Array.isArray(result?.columns) && result.columns.length) {
      return result.columns.map((c) => (typeof c === 'string' ? { key: c, label: TITLE(c) } : { key: c.key || c.field || c.name, label: c.label || TITLE(c.key || c.field || c.name) }))
    }
    if (rows.length) return Object.keys(rows[0]).map((k) => ({ key: k, label: TITLE(k) }))
    return []
  }, [result, rows])

  const summary = result?.summary && typeof result.summary === 'object' ? result.summary : null

  return (
    <>
      {summary && (
        <Row className="g-2 mb-3">
          {Object.entries(summary).filter(([, v]) => v == null || typeof v !== 'object').map(([k, v]) => (
            <Col xs={6} md={3} key={k}>
              <div className="border rounded p-2">
                <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.62rem' }}>{TITLE(k)}</div>
                <div className="fw-semibold">{v == null ? '—' : String(v)}</div>
              </div>
            </Col>
          ))}
        </Row>
      )}
      {rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">Report produced no rows for these parameters.</InfoAlert>
      ) : (
        <div style={{ maxHeight: 420, overflow: 'auto' }}>
          <Table responsive bordered hover size="sm" className="align-middle mb-0">
            <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.74rem' }}>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>{columns.map((c) => {
                  const val = r[c.key]
                  return <td key={c.key} className="small">{val == null ? '—' : typeof val === 'object' ? JSON.stringify(val) : String(val)}</td>
                })}</tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </>
  )
}

// The order report parameters are asked for, regardless of how jsonb hands them back.
// Anything not listed follows, alphabetically.
const PARAM_ORDER = ['scope_ref', 'project', 'as_of', 'report_date', 'date_from', 'date_to', 'period']

const ReportsView = ({ companyId }) => {
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [catalogue, setCatalogue] = useState([])
  const [loadingCat, setLoadingCat] = useState(false)
  const [selected, setSelected] = useState(null) // ReportDefinition list row
  const [schema, setSchema] = useState(null)
  const [params, setParams] = useState({})
  const [running, setRunning] = useState(false)
  const [snapshot, setSnapshot] = useState(null)
  const pollRef = useRef(null)

  const loadCatalogue = useCallback(async () => {
    setLoadingCat(true)
    try {
      const d = await reportApi.catalogue({ company_id: companyId, category, search })
      setCatalogue(d?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load catalogue.', 'danger')
      setCatalogue([])
    } finally {
      setLoadingCat(false)
    }
  }, [companyId, category, search])

  useEffect(() => { loadCatalogue(); return () => clearTimeout(pollRef.current) }, [loadCatalogue])

  const selectReport = useCallback(async (rep) => {
    setSelected(rep)
    setSchema(null)
    setSnapshot(null)
    try {
      const s = await reportApi.schema(rep.code)
      setSchema(s)
      // Seed defaults: company_id + today's as_of when the report declares them.
      const seed = {}
      const ps = s?.params_schema || {}
      if ('company_id' in ps) seed.company_id = companyId
      if ('as_of' in ps) seed.as_of = new Date().toISOString().slice(0, 10)
      setParams(seed)
    } catch (err) {
      showToast(err.message || 'Failed to load report schema.', 'danger')
    }
  }, [companyId])

  const pollSnapshot = useCallback((id) => {
    pollRef.current = setTimeout(async () => {
      try {
        const s = await reportApi.getSnapshot(id)
        setSnapshot(s?.data || s)
        const st = (s?.data || s)?.status
        if (st === 'queued' || st === 'running') pollSnapshot(id)
        else { setRunning(false); if (st === 'done') showToast('Report ready.', 'success'); else if (st === 'failed') showToast('Report failed.', 'danger') }
      } catch { setRunning(false) }
    }, 2500)
  }, [])

  const run = useCallback(async () => {
    if (!selected) return
    setRunning(true)
    setSnapshot(null)
    try {
      const snap = await reportApi.run({ code: selected.code, params })
      setSnapshot(snap)
      if (snap?.status === 'queued' || snap?.status === 'running') { showToast('Report queued…', 'info'); pollSnapshot(snap.id) }
      else setRunning(false)
    } catch (err) {
      showToast(err.message || 'Failed to run report.', 'danger')
      setRunning(false)
    }
  }, [selected, params, pollSnapshot])

  const exportSnapshot = useCallback(async (id, fmt) => {
    try {
      const res = await fetch(reportApi.exportUrl(id, fmt), { headers: getHeaders() })
      if (!res.ok) throw new Error('Export failed')
      const blob = await res.blob()
      // The server already names the file `<code>_<scope>_<date>.<fmt>`; a
      // download called `report_<uuid>` tells the person who opens their
      // Downloads folder nothing at all.
      const disposition = res.headers.get('Content-Disposition') || ''
      const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)
      const serverName = match ? decodeURIComponent(match[1].trim()) : null
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = serverName || `report_${id}.${fmt}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      showToast(err.message || 'Export failed.', 'danger')
    }
  }, [])

  const grouped = useMemo(() => {
    const g = {}
    catalogue.forEach((r) => { (g[r.category] = g[r.category] || []).push(r) })
    return g
  }, [catalogue])

  const setParam = (k, v) => setParams((p) => ({ ...p, [k]: v }))
  // params_schema is a jsonb column, and Postgres stores jsonb keys sorted by length
  // then bytewise — not in the order the provider declared them. Left alone that puts
  // "date_to" (7 chars) above "date_from" (9), so every date-range report asked for
  // To before From. Order the form ourselves: scope first, then the window in reading
  // order, then everything else alphabetically.
  const schemaFields = useMemo(() => {
    const rank = (name) => {
      const i = PARAM_ORDER.indexOf(name)
      return i === -1 ? PARAM_ORDER.length : i
    }
    return Object.entries(schema?.params_schema || {}).sort(
      ([a], [b]) => rank(a) - rank(b) || a.localeCompare(b),
    )
  }, [schema])
  const done = snapshot?.status === 'done'
  const formats = selected?.output_formats || ['json', 'csv']

  if (!companyId) return <InfoAlert variant="info" className="mb-0">Select a company to browse reports.</InfoAlert>

  return (
    <Row>
      {/* Catalogue */}
      <Col lg={4}>
        <Row className="g-2 mb-2">
          <Col xs={7}>
            <Form.Select size="sm" value={category} onChange={(e) => setCategory(e.target.value)}>
              {REPORT_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Form.Select>
          </Col>
          <Col xs={5}>
            <Form.Control size="sm" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </Col>
        </Row>
        {loadingCat ? (
          <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
        ) : catalogue.length === 0 ? (
          <InfoAlert variant="info" className="mb-0">No reports available. (Reports filter to those you can run — pick a company you have report access to.)</InfoAlert>
        ) : (
          <div style={{ maxHeight: 520, overflow: 'auto' }} className="d-flex flex-column gap-2">
            {Object.entries(grouped).map(([cat, reps]) => (
              <div key={cat}>
                <div className="text-muted text-uppercase fw-semibold mb-1" style={{ fontSize: '0.62rem' }}>{TITLE(cat)}</div>
                <div className="d-flex flex-column gap-1">
                  {reps.map((rep) => (
                    <Card key={rep.code} className={`border ${selected?.code === rep.code ? 'border-primary' : ''}`} role="button" onClick={() => selectReport(rep)}>
                      <CardBody className="p-2 px-3">
                        <div className="d-flex align-items-center justify-content-between gap-2">
                          <span className="fs-13 fw-medium">{rep.title}</span>
                          {!rep.is_active && <Badge bg="secondary">soon</Badge>}
                        </div>
                        {rep.description && <div className="text-muted small text-truncate">{rep.description}</div>}
                      </CardBody>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Col>

      {/* Runner + result */}
      <Col lg={8}>
        {!selected ? (
          <InfoAlert variant="info" className="mb-0">Select a report to set parameters and run.</InfoAlert>
        ) : (
          <>
            <Card className="border mb-3">
              <CardBody>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-16" />
                  <h6 className="mb-0 fw-semibold">{selected.title}</h6>
                </div>
                {!schema ? <div className="text-muted small"><Spinner animation="border" size="sm" className="me-2" />Loading parameters…</div> : (
                  <>
                    <Row className="g-2">
                      {schemaFields.length === 0 && <Col xs={12}><span className="text-muted small">No parameters required.</span></Col>}
                      {schemaFields.map(([name, spec]) => {
                        const type = (spec?.type || 'string').toLowerCase()
                        const label = spec?.label || TITLE(name)
                        const required = !!spec?.required
                        if (name === 'company_id') return null // injected automatically
                        return (
                          <Col md={6} key={name}>
                            <Form.Label className="mb-1 small">{label}{required && <span className="text-danger"> *</span>}</Form.Label>
                            {Array.isArray(spec?.choices) ? (
                              <Form.Select size="sm" value={params[name] ?? ''} onChange={(e) => setParam(name, e.target.value)}>
                                <option value="">Select…</option>
                                {spec.choices.map((c) => <option key={c.value ?? c} value={c.value ?? c}>{c.label ?? c}</option>)}
                              </Form.Select>
                            ) : (
                              <Form.Control
                                size="sm"
                                type={type === 'date' ? 'date' : type === 'number' || type === 'integer' ? 'number' : 'text'}
                                value={params[name] ?? ''}
                                onChange={(e) => setParam(name, e.target.value)}
                              />
                            )}
                          </Col>
                        )
                      })}
                    </Row>
                    <div className="d-flex justify-content-end mt-3">
                      <AppButton variant="primary" size="sm" icon="solar:play-broken" loading={running} disabled={!selected.is_active} onClick={run}>Run Report</AppButton>
                    </div>
                  </>
                )}
              </CardBody>
            </Card>

            {snapshot && (
              <Card className="border">
                <CardBody>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <h6 className="mb-0 fw-semibold">Result</h6>
                      <StatusBadge value={snapshot.status} />
                      {snapshot.row_count != null && done && <span className="text-muted small">{snapshot.row_count} rows</span>}
                      {snapshot.duration_ms != null && <span className="text-muted small">· {snapshot.duration_ms} ms</span>}
                    </div>
                    {done && (
                      <div className="d-flex align-items-center gap-1">
                        {formats.map((fmt) => (
                          <AppButton key={fmt} variant="soft-secondary" size="sm" className="text-uppercase" onClick={() => exportSnapshot(snapshot.id, fmt)}>{fmt}</AppButton>
                        ))}
                      </div>
                    )}
                  </div>
                  {snapshot.status === 'queued' || snapshot.status === 'running' ? (
                    <InfoAlert variant="warning" className="mb-0"><Spinner animation="border" size="sm" className="me-2" />Running… results appear here when ready.</InfoAlert>
                  ) : snapshot.status === 'failed' ? (
                    <InfoAlert variant="danger" className="mb-0">{snapshot.error || 'Report failed.'}</InfoAlert>
                  ) : (
                    <ResultTable result={snapshot.result_json} />
                  )}
                  {snapshot.generated_at && <div className="text-muted small mt-2">Generated {formatDate(snapshot.generated_at)}</div>}
                </CardBody>
              </Card>
            )}
          </>
        )}
      </Col>
    </Row>
  )
}

export default ReportsView
