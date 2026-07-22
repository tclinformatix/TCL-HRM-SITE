'use client'

import { useEffect, useMemo, useState } from 'react'
import { Modal, Form, Row, Col, Table, Badge, Spinner } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import { materialIssueApi } from '../utils/materialIssueApi'

/**
 * Create a Material Issue from a specific GRN.
 *
 * This is the only creation path with an exact, user-asserted provenance: each line
 * records the GRN line it draws on, so the issue can later be traced to the receipt and
 * the PO without inference.
 *
 * Mirrors the GRN-from-PO modal: pick the source document, then an editable grid of its
 * lines showing Received / Already Issued / Remaining, with the input clamped to what is
 * actually issuable. The clamp is a convenience — the server re-validates every quantity.
 */
const CreateFromGrnModal = ({ show, onHide, companyId }) => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [loadingLines, setLoadingLines] = useState(false)

  const [grnId, setGrnId] = useState('')
  const [grnLabel, setGrnLabel] = useState('')
  const [grnMeta, setGrnMeta] = useState(null)
  const [rows, setRows] = useState([])

  const [formProject, setFormProject] = useState('')
  const [formCostCenter, setFormCostCenter] = useState('')
  const [formIssueDate, setFormIssueDate] = useState(() => new Date().toISOString().split('T')[0])
  const [formPurpose, setFormPurpose] = useState('')
  const [formRemarks, setFormRemarks] = useState('')

  useEffect(() => {
    if (!show) return
    setGrnId('')
    setGrnLabel('')
    setGrnMeta(null)
    setRows([])
    setFormProject('')
    setFormCostCenter('')
    setFormIssueDate(new Date().toISOString().split('T')[0])
    setFormPurpose('')
    setFormRemarks('')
  }, [show])

  // Load the selected GRN's issuable lines. remaining_issuable is already clamped
  // server-side to live available stock, so the grid never offers stock that QC
  // rejected or that a transfer has since moved away.
  useEffect(() => {
    if (!show || !grnId) {
      setRows([])
      setGrnMeta(null)
      return
    }
    let cancelled = false
    ;(async () => {
      setLoadingLines(true)
      try {
        const res = await materialIssueApi.issuableGrnLines(grnId)
        if (cancelled) return
        const data = res?.data || {}
        setGrnMeta(data)
        setRows(
          (data.lines || []).map((line) => ({
            ...line,
            // Pre-fill to everything that can be issued — the common case is issuing it all.
            quantity: Number(line.remaining_issuable) > 0 ? String(line.remaining_issuable) : '0',
            remarks: '',
          }))
        )
      } catch (err) {
        if (!cancelled) showToast(err.message || 'Failed to load GRN lines.', 'danger')
      } finally {
        if (!cancelled) setLoadingLines(false)
      }
    })()
    return () => { cancelled = true }
  }, [show, grnId])

  const updateRow = (grnLineId, patch) => {
    setRows((prev) => prev.map((r) => (r.grn_line_id === grnLineId ? { ...r, ...patch } : r)))
  }

  const issuableRows = useMemo(() => rows.filter((r) => Number(r.remaining_issuable) > 0), [rows])
  const blockedRows = useMemo(() => rows.filter((r) => Number(r.remaining_issuable) <= 0), [rows])

  const selectedCount = useMemo(
    () => rows.filter((r) => Number(r.quantity) > 0).length,
    [rows]
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!grnId) {
      showToast('Select a GRN to issue from.', 'warning')
      return
    }

    const lines = []
    for (const row of rows) {
      const qty = Number(row.quantity)
      if (!qty || qty <= 0) continue
      if (qty > Number(row.remaining_issuable)) {
        showToast(
          `Line ${row.line_no} (${row.item_name}): ${qty} exceeds the issuable quantity of ${row.remaining_issuable}.`,
          'warning'
        )
        return
      }
      lines.push({
        grn_line_id: row.grn_line_id,
        quantity: qty,
        bin_id: row.bin_id || undefined,
        batch_id: row.batch_id || undefined,
        remarks: row.remarks || undefined,
      })
    }

    if (!lines.length) {
      showToast('Enter an issue quantity on at least one line.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        grn_id: grnId,
        issue_date: formIssueDate,
        project_code: formProject || undefined,
        cost_center_id: formCostCenter || undefined,
        purpose: formPurpose || undefined,
        remarks: formRemarks || undefined,
        lines,
      }
      const res = await materialIssueApi.createFromGrn(payload)
      showToast('Material Issue created from GRN successfully.', 'success')
      onHide()
      const newId = res?.data?.id || res?.id
      if (newId) {
        router.push(`/inventory-management/material-issue/${newId}?company=${companyId}`)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Material Issue from GRN.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={() => !submitting && onHide()} backdrop="static" centered size="xl">
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton={!submitting}>
          <Modal.Title className="fs-16 fw-semibold">Create From GRN</Modal.Title>
        </Modal.Header>

        <Modal.Body className="py-3">
          <Row className="gy-3">
            <Col xs={12} md={6}>
              <UniversalSearchableDropdown
                key={`grn-picker-${companyId}`}
                valueKey="id"
                labelKey="label"
                fetchOptions={(search, page) =>
                  materialIssueApi.lookups.grns({ company_id: companyId }, search, page)}
                value={grnId}
                initialLabel={grnLabel}
                onChange={(e, picked) => {
                  setGrnId(e.target.value)
                  setGrnLabel(picked?.label || '')
                }}
                label="Goods Receipt Note"
                placeholder="Search by GRN, challan or PO number"
                showIcon={false}
                required
              />
            </Col>

            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Issue Date</Form.Label>
                <Form.Control
                  type="date"
                  value={formIssueDate}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setFormIssueDate(e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            <Col xs={12} md={6}>
              <UniversalSearchableDropdown
                key={`proj-${companyId}`}
                valueKey="id"
                labelKey="label"
                fetchOptions={(search, page) =>
                  materialIssueApi.lookups.projects({ company_id: companyId }, search, page)}
                value={formProject}
                onChange={(e) => {
                  setFormProject(e.target.value)
                  setFormCostCenter('')
                }}
                label="Project"
                placeholder="Search Project"
                showIcon={false}
              />
            </Col>

            <Col xs={12} md={6}>
              <UniversalSearchableDropdown
                key={`cc-${companyId}-${formProject}`}
                valueKey="id"
                labelKey="label"
                fetchOptions={(search, page) =>
                  materialIssueApi.lookups.costCenters(
                    { company_id: companyId, project: formProject }, search, page)}
                value={formCostCenter}
                onChange={(e) => setFormCostCenter(e.target.value)}
                label="Cost Center"
                placeholder="Search Cost Center"
                showIcon={false}
                disabled={!formProject}
              />
            </Col>

            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Purpose</Form.Label>
                <Form.Control
                  type="text"
                  value={formPurpose}
                  onChange={(e) => setFormPurpose(e.target.value)}
                  placeholder="Enter purpose of issue"
                />
              </Form.Group>
            </Col>

            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Remarks</Form.Label>
                <Form.Control
                  type="text"
                  value={formRemarks}
                  onChange={(e) => setFormRemarks(e.target.value)}
                  placeholder="Optional remarks"
                />
              </Form.Group>
            </Col>
          </Row>

          {grnMeta && (
            <div className="d-flex flex-wrap gap-3 mt-3 text-muted fs-12">
              <span>
                <IconifyIcon icon="solar:box-broken" className="me-1" />
                Warehouse: <span className="text-dark fw-medium">{grnMeta.warehouse_name || '—'}</span>
              </span>
              <span>
                <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                PO: <span className="text-dark fw-medium font-monospace">{grnMeta.po_no || '—'}</span>
              </span>
            </div>
          )}

          <hr className="my-3" />

          {loadingLines && (
            <div className="text-center py-4 text-muted">
              <Spinner animation="border" size="sm" className="me-2" />
              Loading GRN lines…
            </div>
          )}

          {!loadingLines && !grnId && (
            <InfoAlert>
              Select a GRN to see what of that receipt is still available to issue.
            </InfoAlert>
          )}

          {!loadingLines && grnId && rows.length === 0 && (
            <InfoAlert variant="warning">
              This GRN has no lines available to issue.
            </InfoAlert>
          )}

          {!loadingLines && issuableRows.length > 0 && (
            <>
            <div className="text-muted fs-11 mb-1 d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:info-circle-broken" className="fs-13" />
              Unit cost is indicative (live moving-average of available stock). The final
              value is set when the issue is approved.
            </div>
            <div className="table-responsive">
              <Table size="sm" className="align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: 50 }}>#</th>
                    <th>Item</th>
                    <th>UoM</th>
                    <th>Batch</th>
                    <th className="text-end">Received</th>
                    <th className="text-end">QC Accepted</th>
                    <th className="text-end">Already Issued</th>
                    <th className="text-end">Remaining</th>
                    <th style={{ width: 140 }} className="text-end">Issue Qty</th>
                    <th className="text-end">Unit Cost</th>
                    <th className="text-end">Value</th>
                    <th style={{ width: 160 }}>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {issuableRows.map((row) => {
                    const unitCost = row.indicative_unit_cost
                    const lineValue = unitCost != null
                      ? (Number(row.quantity || 0) * Number(unitCost))
                      : null
                    return (
                    <tr key={row.grn_line_id}>
                      <td className="text-muted">{row.line_no}</td>
                      <td>
                        <div className="d-flex flex-column">
                          <span className="text-dark fw-medium">{row.item_name}</span>
                          <small className="text-muted font-monospace">{row.item_sku}</small>
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-secondary-subtle text-secondary fs-11 fw-medium">
                          {row.base_uom_symbol || row.order_uom_symbol || '—'}
                        </span>
                      </td>
                      <td className="text-muted font-monospace fs-12">{row.batch_number || '—'}</td>
                      <td className="text-end font-monospace text-muted">{row.received_quantity}</td>
                      <td className="text-end font-monospace text-muted">{row.qc_accepted_quantity}</td>
                      <td className="text-end font-monospace text-muted">{row.already_issued}</td>
                      <td className="text-end font-monospace fw-semibold text-dark">
                        {row.remaining_issuable}
                      </td>
                      <td>
                        <Form.Control
                          type="number"
                          size="sm"
                          className="text-end font-monospace"
                          min="0"
                          max={row.remaining_issuable}
                          step="0.001"
                          value={row.quantity}
                          onChange={(e) => updateRow(row.grn_line_id, { quantity: e.target.value })}
                          isInvalid={Number(row.quantity) > Number(row.remaining_issuable)}
                        />
                      </td>
                      <td className="text-end font-monospace text-muted">
                        {unitCost != null ? Number(unitCost).toFixed(3) : '—'}
                      </td>
                      <td className="text-end font-monospace fw-semibold text-dark">
                        {lineValue != null ? lineValue.toFixed(3) : '—'}
                      </td>
                      <td>
                        <Form.Control
                          type="text"
                          size="sm"
                          value={row.remarks}
                          onChange={(e) => updateRow(row.grn_line_id, { remarks: e.target.value })}
                          placeholder="Optional"
                        />
                      </td>
                    </tr>
                    )
                  })}
                </tbody>
              </Table>
            </div>
            </>
          )}

          {/* Blocked lines are shown with the reason rather than silently hidden — the fix
              is usually elsewhere (approve the QC inspection, chase the missing stock). */}
          {!loadingLines && blockedRows.length > 0 && (
            <div className="mt-3">
              <div className="text-muted fs-12 mb-2 fw-semibold">
                Not available to issue ({blockedRows.length})
              </div>
              <div className="table-responsive">
                <Table size="sm" className="align-middle mb-0">
                  <tbody>
                    {blockedRows.map((row) => (
                      <tr key={row.grn_line_id} className="text-muted">
                        <td style={{ width: 50 }}>{row.line_no}</td>
                        <td>
                          <span className="text-dark">{row.item_name}</span>{' '}
                          <small className="font-monospace">({row.item_sku})</small>
                        </td>
                        <td className="text-end font-monospace fs-12">
                          received {row.received_quantity}
                        </td>
                        <td>
                          <Badge bg="light" text="dark" className="fw-normal">
                            {row.unavailable_reason || 'Unavailable'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </div>
          )}
        </Modal.Body>

        <Modal.Footer className="py-2">
          {selectedCount > 0 && (
            <span className="text-muted fs-12 me-auto">
              {selectedCount} line{selectedCount === 1 ? '' : 's'} to issue
            </span>
          )}
          <AppButton variant="outline-secondary" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            size="sm"
            type="submit"
            disabled={submitting || !grnId || issuableRows.length === 0}
          >
            {submitting ? 'Creating…' : 'Create Material Issue'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateFromGrnModal
