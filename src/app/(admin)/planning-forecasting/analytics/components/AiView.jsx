'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { predictionApi, insightApi, AI_TARGETS } from '../../_features/ai/aiApi'
import InsightInbox from '../../_features/ai/InsightInbox'

/**
 * AiView — Dashboards & Reports ▸ AI (frontend doc tier4 ai Screens B+C, company-wide).
 * A cross-project early-warning inbox (filterable) + an accuracy/drift table. Configuration
 * (feature sets / model registry / alert rules) is admin-scoped and deferred.
 */
const SEVERITIES = ['', 'critical', 'high', 'medium', 'low']
const STATUSES = ['', 'new', 'acknowledged', 'actioned', 'dismissed']

const AiView = () => {
  const [severity, setSeverity] = useState('')
  const [status, setStatus] = useState('new')
  const [insights, setInsights] = useState([])
  const [loading, setLoading] = useState(false)

  const [accTarget, setAccTarget] = useState('')
  const [accuracy, setAccuracy] = useState([])
  const [accLoading, setAccLoading] = useState(false)

  const loadInsights = useCallback(async () => {
    setLoading(true)
    try {
      const d = await insightApi.list({
 severity,
status 
}).catch(() => null)
      setInsights(d?.results || [])
    } finally {
      setLoading(false)
    }
  }, [severity, status])

  useEffect(() => { loadInsights() }, [loadInsights])

  const loadAccuracy = useCallback(async () => {
    setAccLoading(true)
    try {
      const d = await predictionApi.accuracy({ target: accTarget }).catch(() => null)
      setAccuracy(d?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load accuracy.', 'danger')
    } finally {
      setAccLoading(false)
    }
  }, [accTarget])

  useEffect(() => { loadAccuracy() }, [loadAccuracy])

  return (
    <Row>
      <Col lg={7}>
        <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
          <IconifyIcon icon="solar:bell-bing-broken" className="text-danger fs-16" />
          <h6 className="mb-0 fw-semibold me-auto">Early-Warning Inbox</h6>
          <Form.Select size="sm" style={{ width: 130 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{s ? s[0].toUpperCase() + s.slice(1) : 'All statuses'}</option>)}
          </Form.Select>
          <Form.Select size="sm" style={{ width: 130 }} value={severity} onChange={(e) => setSeverity(e.target.value)}>
            {SEVERITIES.map((s) => <option key={s} value={s}>{s ? s[0].toUpperCase() + s.slice(1) : 'All severities'}</option>)}
          </Form.Select>
        </div>
        <InsightInbox insights={insights} loading={loading} onChanged={loadInsights} />
      </Col>

      <Col lg={5}>
        <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
          <IconifyIcon icon="solar:graph-up-broken" className="text-primary fs-16" />
          <h6 className="mb-0 fw-semibold me-auto">Accuracy &amp; Drift</h6>
          <Form.Select size="sm" style={{ width: 180 }} value={accTarget} onChange={(e) => setAccTarget(e.target.value)}>
            <option value="">All targets</option>
            {AI_TARGETS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Form.Select>
        </div>
        <Card className="border">
          <CardBody className="p-2">
            {accLoading ? (
              <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
            ) : accuracy.length === 0 ? (
              <InfoAlert variant="info" className="mb-0">No accuracy records yet. Accuracy accrues as predictions are evaluated against actuals.</InfoAlert>
            ) : (
              <div style={{
 maxHeight: 460,
overflow: 'auto' 
}}>
                <Table responsive hover size="sm" className="align-middle mb-0">
                  <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.72rem' }}><th>Target</th><th>Hit-rate</th><th>MAE</th><th>Evaluated</th></tr></thead>
                  <tbody>
                    {accuracy.map((a) => {
                      const m = a.error_metric || {}
                      return (
                        <tr key={a.id}>
                          <td className="small text-capitalize">{String(a.target || '').replace(/_/g, ' ')}</td>
                          <td className="small">{m.hit_rate ?? m.hit ?? '—'}</td>
                          <td className="small">{m.mae ?? m.error ?? '—'}</td>
                          <td className="small">{a.evaluated_at ? formatDate(a.evaluated_at) : '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </Table>
              </div>
            )}
          </CardBody>
        </Card>
      </Col>
    </Row>
  )
}

export default AiView
