'use client'

import { useEffect, useMemo, useState } from 'react'
import { Modal, Row, Col, Form, Alert, Badge, Table } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ModalActions from '@/components/modals/ModalActions'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { glReconciliationApi } from '../utils/glReconciliationApi'
import { bucketMeta, fmtMoney } from './reconHelpers'

/**
 * RouteLineModal — raises the CORRECTING DOCUMENT for a reconciling line.
 *
 * There is deliberately no "adjust to match" button anywhere in this flow. Each cause
 * has one correct fix and the modal names it:
 *   stock-side drift  → a draft Stock Adjustment someone completes and submits
 *   unposted voucher  → post the voucher that already exists (nothing new to raise)
 *   GL-side noise     → a pre-filled manual JV whose contra account the accountant picks
 */

const ROUTE_COPY = {
  STOCK_ADJUSTMENT: {
    icon: 'solar:tuning-2-broken',
    variant: 'warning',
    title: 'Raise a Stock Adjustment',
    body:
      'A draft adjustment is created against this warehouse. Add the correcting lines, ' +
      'then submit it for approval — the quantities are a stock decision someone signs for, ' +
      'so they are never inferred here.',
  },
  EXISTING_VOUCHER: {
    icon: 'solar:clock-circle-broken',
    variant: 'info',
    title: 'Post the existing voucher',
    body:
      'This movement already has a voucher; it simply has not been posted. Raising a ' +
      'correcting entry would double it. Open the voucher and post it instead.',
  },
  JOURNAL_ENTRY: {
    icon: 'solar:document-add-broken',
    variant: 'primary',
    title: 'Raise a correcting voucher',
    body:
      'A prefill is prepared for a manual voucher. Choosing its contra account is the ' +
      "accountant's judgement, so the entry is not created automatically.",
  },
}

const DEFAULT_ROUTE = {
  LEDGER_VS_BALANCE: 'STOCK_ADJUSTMENT',
  ZERO_QTY_RESIDUAL: 'STOCK_ADJUSTMENT',
  STOCK_WITHOUT_VOUCHER: 'STOCK_ADJUSTMENT',
  UNPOSTED_VOUCHER: 'EXISTING_VOUCHER',
  PERIOD_CUTOFF: 'EXISTING_VOUCHER',
}

const RouteLineModal = ({ show, onHide, reconciliation, bucket, lines = [], warehouses = [], warehouseDropdown = {}, costCenters = [], costCenterDropdown = {}, onRouted }) => {
  const [lineId, setLineId] = useState('')
  const [documentType, setDocumentType] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [costCenterId, setCostCenterId] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)

  const selectedLine = useMemo(() => lines.find((l) => String(l.id) === String(lineId)), [lines, lineId])
  const effectiveType = documentType || DEFAULT_ROUTE[bucket?.bucket] || 'JOURNAL_ENTRY'
  const copy = ROUTE_COPY[effectiveType]
  const meta = bucketMeta(bucket?.bucket)

  useEffect(() => {
    if (!show) {
      setLineId('')
      setDocumentType('')
      setWarehouseId('')
      setCostCenterId('')
      setNotes('')
      setResult(null)
      return
    }
    // Pre-select the largest line — the one most worth acting on.
    const biggest = [...lines].sort((a, b) => Math.abs(Number(b.amount || 0)) - Math.abs(Number(a.amount || 0)))[0]
    if (biggest) setLineId(String(biggest.id))
  }, [show, lines])

  useEffect(() => {
    if (selectedLine?.warehouse) setWarehouseId(String(selectedLine.warehouse))
  }, [selectedLine])

  const warehouseOptions = useOpt(warehouses, 'id', (w) => (w.code ? `${w.code} - ${w.name}` : w.name))
  const costCenterOptions = useOpt(costCenters, 'id', 'cost_center_name')
  const typeOptions = useMemo(() => Object.entries(ROUTE_COPY).map(([value, v]) => ({ value, label: v.title })), [])

  const submit = async () => {
    if (!lineId) {
      showToast('Pick the line to route.', 'warning')
      return
    }
    setSaving(true)
    try {
      const res = await glReconciliationApi.routeLine(reconciliation.id, {
        line_id: lineId,
        document_type: effectiveType,
        warehouse_id: warehouseId || null,
        cost_center_id: costCenterId || null,
        notes: notes || null,
      })
      setResult(res?.data || null)
      showToast('Correcting document routed.', 'success')
      onRouted?.(res?.data)
    } catch (e) {
      showToast(e.message || 'Failed to route this line.', 'danger')
    } finally {
      setSaving(false)
    }
  }

  const documentHref = () => {
    if (!result?.document_id) return null
    const companyId = reconciliation?.company || ''
    if (result.document_type === 'STOCK_ADJUSTMENT') {
      return `/inventory-management/stock-adjustment/${result.document_id}?company=${companyId}`
    }
    if (result.document_type === 'EXISTING_VOUCHER') {
      // Voucher detail reads the company as `comp`, matching every other module's link.
      return `/accounting/voucher-details/${result.document_id}/?comp=${companyId}`
    }
    return null
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-bold d-flex align-items-center gap-2">
          <IconifyIcon icon={meta.icon} className={`fs-20 text-${meta.variant}`} />
          Route: {bucket?.label}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {result ? (
          <>
            <Alert variant="soft-success" className="border-0">
              <div className="fw-bold mb-1 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:check-circle-bold" className="fs-18" />
                Routed
              </div>
              <div className="fs-13">{result.next_step}</div>
              {result.document_reference && (
                <div className="mt-2 font-monospace fs-13">
                  {result.document_reference}
                  {result.voucher_status && (
                    <Badge bg="soft-warning" text="warning" className="ms-2">
                      {result.voucher_status}
                    </Badge>
                  )}
                </div>
              )}
            </Alert>
            {result.prefill && (
              <>
                <div className="fw-semibold fs-13 mb-2">Voucher prefill</div>
                <Table size="sm" className="fs-12 mb-0">
                  <tbody>
                    {Object.entries(result.prefill).map(([k, v]) => (
                      <tr key={k}>
                        <td className="text-muted text-capitalize" style={{ width: 140 }}>
                          {k.replace(/_/g, ' ')}
                        </td>
                        <td className="font-monospace">{v == null ? '—' : String(v)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </>
            )}
            {documentHref() && (
              <Link href={documentHref()} className="btn btn-primary btn-sm rounded-3 mt-3">
                Open {result.document_reference || 'document'}
              </Link>
            )}
          </>
        ) : (
          <>
            <Alert variant={`soft-${copy.variant}`} className="border-0 d-flex gap-2">
              <IconifyIcon icon={copy.icon} className="fs-18 flex-shrink-0 mt-1" />
              <div>
                <div className="fw-bold fs-13">{copy.title}</div>
                <div className="fs-12">{copy.body}</div>
              </div>
            </Alert>

            <Row className="g-3">
              <Col md={12}>
                <UniversalSearchableDropdown
                  className="w-100"
                  label="Reconciling line"
                  required
                  options={lines.map((l) => ({
                    value: String(l.id),
                    label: `${l.description} — ${fmtMoney(l.amount)}`,
                  }))}
                  value={lineId}
                  onChange={(e) => setLineId(e.target.value)}
                  placeholder="Pick the line to correct…"
                  showIcon={false}
                />
              </Col>
              <Col md={6}>
                <UniversalSearchableDropdown
                  className="w-100"
                  label="Correcting document"
                  options={typeOptions}
                  value={effectiveType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  showIcon={false}
                />
              </Col>
              {effectiveType === 'STOCK_ADJUSTMENT' && (
                <>
                  <Col md={6}>
                    <UniversalSearchableDropdown
                      className="w-100"
                      label="Warehouse"
                      required
                      {...warehouseDropdown}
                      options={warehouseOptions}
                      value={warehouseId}
                      onChange={(e) => setWarehouseId(e.target.value)}
                      placeholder="Where the correction applies…"
                      showIcon={false}
                    />
                  </Col>
                  <Col md={6}>
                    <UniversalSearchableDropdown
                      className="w-100"
                      label="Cost Center"
                      {...costCenterDropdown}
                      options={costCenterOptions}
                      value={costCenterId}
                      onChange={(e) => setCostCenterId(e.target.value)}
                      placeholder="For the gain/loss posting…"
                      showIcon={false}
                    />
                  </Col>
                </>
              )}
              <Col md={12}>
                <Form.Label className="fs-13 fw-semibold">Notes</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Why this correction is being raised…"
                />
              </Col>
            </Row>
          </>
        )}
      </Modal.Body>

      <Modal.Footer>
        <ModalActions
          onCancel={onHide}
          cancelLabel={result ? 'Close' : 'Cancel'}
          primaryLabel={saving ? 'Routing…' : 'Route'}
          primaryType="button"
          onPrimarySubmit={submit}
          primaryDisabled={saving || !lineId}
          primaryProps={result ? { className: 'd-none' } : {}}
        />
      </Modal.Footer>
    </Modal>
  )
}

export default RouteLineModal
