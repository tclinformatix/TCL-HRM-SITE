'use client'

import { useState, useEffect, useCallback } from 'react'
import Button from '@/components/ui/AppButton';
import { Row, Col, Card, CardBody, CardHeader, Badge, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import VendorBillActionModal from '../modals/VendorBillActionModal'
import { vendorBillApi } from '../utils/vendorBillApi'
import { fmt, STATUS_COLORS, MATCH_COLORS, allowedActions } from '../utils/helper'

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
    if (act.needs) setAction({ bill, ...act })
    else runSimpleAction(act.key)
  }

  if (loading) return <LoadingComponent subName="Procurement" title="Vendor Bill" message="Loading bill…" />
  if (!bill) return <div className="p-4 text-muted">Vendor Bill not found.</div>

  const acts = uiPermissions.canUpdate ? allowedActions(bill) : []
  const lines = bill.line_items || []
  const taxSummary = bill.tax_summary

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
            <Field label="Posted Journal">{bill.journal_doc_no || '— (not posted)'}</Field>
            <Field label="Exchange Rate">{bill.exchange_rate}</Field>
          </Row>
        </CardBody>
      </Card>

      {match && (
        <Card className="mb-3 border-info">
          <CardHeader className="py-2 border-bottom"><span className="fw-medium">Three-way match result</span></CardHeader>
          <CardBody>
            <pre className="mb-0 small" style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(match, null, 2)}</pre>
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
          {taxSummary && (
            <div className="mt-2 small text-muted">
              <pre className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(taxSummary, null, 2)}</pre>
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
    </div>
  )
}

export default VendorBillDetail
