'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import Button from '@/components/ui/AppButton';
import { Row, Col, Card, CardBody, CardHeader, Badge, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { useModal } from '@/hooks/useModalView'
import useActionConfirm from '@/hooks/useActionConfirm'
import VendorBillActionModal from '../modals/VendorBillActionModal'
import { vendorBillApi } from '../utils/vendorBillApi'
import { fmt, STATUS_COLORS, MATCH_COLORS, allowedActions } from '../utils/helper'

// Copy for the confirm dialog of no-input sensitive actions.
const CONFIRM_COPY = {
  submitApproval: {
 variant: 'primary',
message: 'Submit this bill for approval? This starts the signatory approval chain and locks the bill from edits.' 
},
}

const Field = ({ label, children }) => (
  <Col md={3} className="mb-3">
    <div className="text-muted small">{label}</div>
    <div className="fw-semibold">{children ?? '—'}</div>
  </Col>
)

/**
 * Vendor Bill detail — header, three-way-match panel, line items, tax/amount summary,
 * the posted journal reference, and lifecycle actions.
 */
const VendorBillDetail = ({ billId, uiPermissions, showAlert, onBack }) => {
  const [bill, setBill] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [action, setAction] = useState(null)
  const [match, setMatch] = useState(null)
  const historyModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const fetchBill = useCallback(async () => {
    try {
      setLoading(true)
      const res = await vendorBillApi.bills.detail(billId)
      setBill(res?.data ?? res)
    } catch (e) {
      showAlert(`Failed to load bill: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [billId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchBill() }, [fetchBill])

  const loadMatch = async () => {
    try {
      setBusy(true)
      const res = await vendorBillApi.bills.match(billId)
      setMatch(res?.data ?? res)
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const runSimpleAction = async (key) => {
    try {
      setBusy(true)
      await vendorBillApi.bills[key](bill.id, {})
      showAlert('Done', 'success')
      await fetchBill()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const handleAction = (act) => {
    if (act.needs) {
      // reject / reverse need extra input → dedicated modal
      setAction({
 bill,
...act 
})
    } else {
      // submit-for-approval → confirm before it fires (previously ran immediately)
      const copy = CONFIRM_COPY[act.key] || {}
      triggerConfirm({
        actionName: act.label,
        variant: copy.variant || 'primary',
        message: copy.message || `Are you sure you want to ${act.label.toLowerCase()} this bill?`,
        onConfirm: () => runSimpleAction(act.key),
      })
    }
  }

  if (loading) return <LoadingComponent subName="Procurement" title="Vendor Bill" message="Loading bill…" />
  if (!bill) return <div className="p-4 text-muted">Vendor Bill not found.</div>

  const acts = uiPermissions.canUpdate ? allowedActions(bill) : []
  const lines = bill.line_items || []
  const taxSummary = bill.tax_summary
  const matchSummary = match?.summary || {}

  return (
    <div className="p-3">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <Button variant="soft-secondary" size="sm" onClick={onBack}>
            <IconifyIcon icon="solar:arrow-left-broken" className="" /> Back
          </Button>
          <h5 className="mb-0">{bill.bill_no}</h5>
          <Badge bg={STATUS_COLORS[bill.status] || 'secondary'}>{bill.status_display || bill.status}</Badge>
          <Badge bg={MATCH_COLORS[bill.match_status] || 'secondary'}>{bill.match_status_display || bill.match_status}</Badge>
        </div>
        <div className="d-flex gap-1 flex-wrap">
          {uiPermissions.canAuditView && (
            <Button variant="soft-secondary" size="sm" onClick={historyModal.show}>
              <IconifyIcon icon="solar:history-broken" className="" /> History
            </Button>
          )}
          <Button variant="soft-info" size="sm" disabled={busy} onClick={loadMatch}>
            <IconifyIcon icon="solar:checklist-minimalistic-broken" className="" /> Run Match
          </Button>
          {acts.map((a) => (
            <Button key={a.key} variant={a.variant} size="sm" disabled={busy} onClick={() => handleAction(a)}>
              <IconifyIcon icon={a.icon} className="" />{a.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Dynamic signatory approval chain — how a Vendor Bill moves PENDING_APPROVAL → POSTED */}
      <div className="mb-3">
        <SignatoryCard
          signatory_details={bill.signatory_details ?? {}}
          signatory_history={bill.signatory_history ?? {}}
          objectId={bill.id}
          modelName="vendorbill"
          status={bill.status}
          uiPermissions={uiPermissions}
          onActionSuccess={fetchBill}
        />
      </div>

      <Card className="mb-3">
        <CardHeader className="py-2 border-bottom"><span className="fw-medium">Bill details</span></CardHeader>
        <CardBody>
          <Row>
            <Field label="Type">{bill.bill_type_display || bill.bill_type}</Field>
            <Field label="Supplier">{bill.supplier_name}</Field>
            <Field label="Purchase Order">{bill.po_no}</Field>
            <Field label="Supplier Invoice No">{bill.supplier_invoice_no}</Field>
            <Field label="Invoice Date">{bill.supplier_invoice_date}</Field>
            <Field label="Payment Status">{bill.payment_status_display || bill.payment_status}</Field>
            <Field label="Posted Journal">
              {bill.journal_entry ? (
                <Link
                  href={`/accounting/voucher-details/${bill.journal_entry}/?comp=${bill.company || ''}`}
                  className="text-primary fw-semibold font-monospace fs-13"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {bill.journal_doc_no || 'View voucher'}
                </Link>
              ) : (
                '— (not posted)'
              )}
            </Field>
            <Field label="Exchange Rate">{bill.exchange_rate}</Field>
          </Row>
        </CardBody>
      </Card>

      {match && (
        <Card className="mb-3 border-info">
          <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between">
            <span className="fw-medium">Three-way match result</span>
            <span className="d-flex align-items-center gap-2">
              <Badge bg={MATCH_COLORS[match.match_status] || 'secondary'}>{match.match_status || '—'}</Badge>
              {match.tolerance_percentage != null && (
                <span className="small text-muted">tolerance {match.tolerance_percentage}%</span>
              )}
            </span>
          </CardHeader>
          <CardBody>
            <Row>
              <Field label="PO Value">{fmt(matchSummary.po_value)}</Field>
              <Field label="Received Value">{fmt(matchSummary.received_value)}</Field>
              <Field label="Invoice Value">{fmt(matchSummary.invoice_value)}</Field>
              <Field label="Price Variance">{fmt(matchSummary.price_variance_amount)}</Field>
            </Row>
            <div className="d-flex gap-2 flex-wrap">
              <Badge bg="success">Matched: {matchSummary.matched_lines ?? 0}</Badge>
              <Badge bg="warning" className="text-dark">Variance: {matchSummary.variance_lines ?? 0}</Badge>
              <Badge bg="danger">Exception: {matchSummary.exception_lines ?? 0}</Badge>
              <Badge bg="light" className="text-dark">Total lines: {matchSummary.total_lines ?? 0}</Badge>
            </div>
          </CardBody>
        </Card>
      )}

      <Card className="mb-3">
        <CardHeader className="py-2 border-bottom"><span className="fw-medium">Line items</span></CardHeader>
        <CardBody className="p-0">
          {lines.length === 0 ? (
            <div className="p-3 text-muted">No line items.</div>
          ) : (
            <div className="table-responsive">
              <Table className="align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>#</th><th>Item</th><th>GRN</th><th>Charge</th>
                    <th className="text-end">Billed Qty</th><th className="text-end">Inv. Price</th>
                    <th className="text-end">VAT</th><th className="text-end">AIT</th><th className="text-end">Line Total</th>
                    <th>Match</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l) => (
                    <tr key={l.id}>
                      <td>{l.line_no}</td>
                      <td>{l.item_name || l.item || '—'}</td>
                      <td className="small text-muted">{l.grn_no || '—'}</td>
                      <td>{l.charge_type_display || l.charge_type}</td>
                      <td className="text-end">{fmt(l.billed_quantity)}</td>
                      <td className="text-end">{fmt(l.invoice_unit_price)}</td>
                      <td className="text-end">{fmt(l.vat_amount)}</td>
                      <td className="text-end">{fmt(l.ait_amount)}</td>
                      <td className="text-end fw-semibold">{fmt(l.line_total)}</td>
                      <td><Badge bg={MATCH_COLORS[l.line_match_status] || 'secondary'}>{l.match_status_display || l.line_match_status || '—'}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </CardBody>
      </Card>

      <Card className="mb-3">
        <CardHeader className="py-2 border-bottom"><span className="fw-medium">Amounts</span></CardHeader>
        <CardBody>
          <Row>
            <Field label="Gross">{fmt(bill.gross_amount)}</Field>
            <Field label="Discount">{fmt(bill.discount_amount)}</Field>
            <Field label="VAT">{fmt(bill.vat_amount)}</Field>
            <Field label="AIT">{fmt(bill.ait_amount)}</Field>
            <Field label="Other Charges">{fmt(bill.other_charges)}</Field>
            <Field label="Price Variance">{fmt(bill.price_variance_amount)}</Field>
            <Field label="Total Payable">{fmt(bill.total_payable)}</Field>
            <Field label="Settled">{fmt(bill.settled_amount)}</Field>
          </Row>
          {taxSummary?.lines?.length > 0 && (
            <div className="mt-3">
              <div className="text-muted small mb-1">Tax breakdown</div>
              <div className="table-responsive">
                <Table size="sm" className="align-middle mb-0">
                  <thead className="bg-light-subtle">
                    <tr>
                      <th>Tax</th><th>Code</th>
                      <th className="text-end">Rate %</th><th className="text-end">Base</th><th className="text-end">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taxSummary.lines.map((t, i) => (
                      <tr key={i}>
                        <td>{t.tax_type}{t.is_withholding ? ' (withheld)' : ''}</td>
                        <td>{t.tax_code || '—'}</td>
                        <td className="text-end">{t.rate ?? '—'}</td>
                        <td className="text-end">{fmt(t.base)}</td>
                        <td className="text-end">{fmt(t.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="fw-semibold">
                      <td colSpan={4} className="text-end">VAT added / AIT withheld</td>
                      <td className="text-end">{fmt(taxSummary.total_tax_added)} / {fmt(taxSummary.total_tax_withheld)}</td>
                    </tr>
                  </tfoot>
                </Table>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      <VendorBillActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => { setAction(null); fetchBill() }}
        showAlert={showAlert}
      />

      <ActionConfirmModal {...confirmModalProps} submitting={busy} />

      <RecordHistoryModal
        show={historyModal.open}
        onHide={historyModal.hide}
        fetchData={() => vendorBillApi.bills.getHistory(bill.id)}
        modelName={`Vendor Bill: ${bill.bill_no}`}
      />
    </div>
  )
}

export default VendorBillDetail
