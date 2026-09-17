'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Badge, Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import LoadingComponent from '@/components/ui/LoadingComponent'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import SmartTableSection from '@/components/table/SmartTableSection'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import useActionConfirm from '@/hooks/useActionConfirm'
import VendorBillActionModal from '../modals/VendorBillActionModal'
import { vendorBillApi } from '../utils/vendorBillApi'
import { fmt, MATCH_COLORS, allowedActions } from '../utils/helper'
import VoucherLink from '@/components/ui/VoucherLink'

const CONFIRM_COPY = {
  submitApproval: {
    variant: 'primary',
    message: 'Submit this bill for approval? This starts the signatory approval chain and locks the bill from edits.',
  },
}

const lineItemColumns = [
  {
    key: 'line_no',
    label: '#',
    width: 60,
    render: (value) => <span className="font-monospace text-muted">{value ?? '—'}</span>,
  },
  {
    key: 'item_name',
    label: 'Item',
    width: 220,
    whiteSpace: 'normal',
    render: (value, row) => <span className="text-dark fw-medium">{value || row.item || '—'}</span>,
  },
  {
    key: 'grn_no',
    label: 'GRN',
    width: 140,
    render: (value) => <span className="font-monospace text-muted">{value || '—'}</span>,
  },
  {
    key: 'charge_type',
    label: 'Charge',
    width: 130,
    render: (value, row) => row.charge_type_display || value || '—',
  },
  {
    key: 'billed_quantity',
    label: 'Billed Qty',
    align: 'end',
    width: 110,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  },
  {
    key: 'invoice_unit_price',
    label: 'Inv. Price',
    align: 'end',
    width: 120,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  },
  {
    key: 'vat_amount',
    label: 'VAT',
    align: 'end',
    width: 110,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  },
  {
    key: 'ait_amount',
    label: 'AIT',
    align: 'end',
    width: 110,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  },
  {
    key: 'line_total',
    label: 'Line Total',
    align: 'end',
    width: 130,
    render: (value) => <span className="font-monospace fw-semibold">{fmt(value)}</span>,
  },
  {
    key: 'line_match_status',
    label: 'Match',
    align: 'center',
    width: 120,
    render: (value, row) => (
      <Badge bg={MATCH_COLORS[value] || 'secondary'}>
        {row.match_status_display || value || '—'}
      </Badge>
    ),
  },
]

const adjustmentColumns = [
  {
    key: 'name',
    label: 'PO Adjustment',
    width: 220,
    render: (value, row) => (
      <span>
        <span className={`font-monospace fw-bold me-1 ${row.direction === 'DEDUCT' ? 'text-danger' : 'text-success'}`}>
          {row.direction === 'DEDUCT' ? '−' : '+'}
        </span>
        {value}
      </span>
    ),
  },
  {
    key: 'in_item_cost',
    label: 'Accounting',
    width: 230,
    render: (value) => (
      <span className="small text-muted">
        {value ? 'In item cost — clears GR-IR' : 'Not in item cost — PO charges account'}
      </span>
    ),
  },
  {
    key: 'expected_amount',
    label: 'Per PO',
    align: 'end',
    width: 120,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  },
  {
    key: 'amount',
    label: 'Invoiced',
    align: 'end',
    width: 140,
    render: (value, row) => (
      <span className={`font-monospace ${row.amount_overridden ? 'fw-semibold text-warning-emphasis' : ''}`}
        title={row.amount_overridden ? 'Differs from the PO share — the difference posts as price variance' : undefined}>
        {fmt(value)}
      </span>
    ),
  },
]

const taxColumns = [
  {
    key: 'tax_type',
    label: 'Tax',
    width: 180,
    render: (value, row) => `${value || '—'}${row.is_withholding ? ' (withheld)' : ''}`,
  },
  {
    key: 'tax_code',
    label: 'Code',
    width: 140,
    render: (value) => <span className="font-monospace">{value || '—'}</span>,
  },
  {
    key: 'rate',
    label: 'Rate %',
    align: 'end',
    width: 110,
    render: (value) => <span className="font-monospace">{value ?? '—'}</span>,
  },
  {
    key: 'base',
    label: 'Base',
    align: 'end',
    width: 140,
    render: (value) => <span className="font-monospace">{fmt(value)}</span>,
  },
  {
    key: 'amount',
    label: 'Amount',
    align: 'end',
    width: 140,
    render: (value) => <span className="font-monospace fw-semibold">{fmt(value)}</span>,
  },
]

/**
 * Vendor Bill details — overview, three-way match, line items, amounts,
 * tax breakdown, posted journal reference, lifecycle actions, and approvals.
 */
const VendorBillDetail = ({ billId, uiPermissions, permissionsLoading = false, showAlert, onBack }) => {
  const [bill, setBill] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [action, setAction] = useState(null)
  const [match, setMatch] = useState(null)
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const fetchBill = useCallback(async () => {
    try {
      setLoading(true)
      const res = await vendorBillApi.bills.detail(billId)
      setBill(res?.data ?? res)
    } catch (error) {
      showAlert(`Failed to load bill: ${error.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [billId, showAlert])

  useEffect(() => {
    fetchBill()
  }, [fetchBill])

  const loadMatch = async () => {
    try {
      setBusy(true)
      const res = await vendorBillApi.bills.match(billId)
      setMatch(res?.data ?? res)
    } catch (error) {
      showAlert(error.message, 'danger')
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
    } catch (error) {
      showAlert(error.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const handleAction = (lifecycleAction) => {
    if (lifecycleAction.needs) {
      setAction({
        bill,
        ...lifecycleAction,
      })
      return
    }

    const copy = CONFIRM_COPY[lifecycleAction.key] || {}
    triggerConfirm({
      actionName: lifecycleAction.label,
      variant: copy.variant || 'primary',
      message: copy.message || `Are you sure you want to ${lifecycleAction.label.toLowerCase()} this bill?`,
      onConfirm: () => runSimpleAction(lifecycleAction.key),
    })
  }

  if (permissionsLoading || loading || !bill) {
    return <LoadingComponent subName="Procurement" title="Vendor Bill" message="Loading details…" />
  }

  const lifecycleActions = uiPermissions.canUpdate ? allowedActions(bill) : []
  const lineItems = bill.line_items || []
  const taxSummary = bill.tax_summary
  const taxLines = taxSummary?.lines || []
  const matchSummary = match?.summary || {}
  const company = bill.company || 'vendor-bill'
  const headerRecord = {
    id: bill.id,
    bill_no: bill.bill_no,
    status: bill.status,
    status_display: bill.status_display,
  }
  // The signatory modal reads its permissions from `can`; approve / reject rights per layer
  // come from the server's signatory details.
  const headerCan = {
    ...uiPermissions,
    auditView: uiPermissions.canAuditView,
  }

  return (
    <>
      <DetailsPageHeader
        record={headerRecord}
        can={headerCan}
        api={vendorBillApi.bills}
        modelName="Vendor Bill"
        title={
          <div className="d-flex align-items-center gap-2">
            <span className="font-monospace">{bill.bill_no || 'Vendor Bill'}</span>
            <Badge bg={MATCH_COLORS[bill.match_status] || 'secondary'}>
              {bill.match_status_display || bill.match_status || '—'}
            </Badge>
          </div>
        }
        subTitle={bill.supplier_name ? `Supplier: ${bill.supplier_name}` : ''}
        onBack={onBack}
        actions={['history']}
        canHistory={uiPermissions.canAuditView}
        showDelete={false}
        historyFetchData={() => vendorBillApi.bills.getHistory(bill.id)}
        historyModelName={`Vendor Bill: ${bill.bill_no}`}
        signatory_details={bill.signatory_details ?? {}}
        signatory_history={bill.signatory_history ?? {}}
        signatoryModelName="vendorbill"
        signatoryObjectId={bill.id}
        signatoryStatus={bill.status}
        onSignatorySuccess={fetchBill}
        extraActions={
          <>
            <AppButton
              variant="soft-info"
              size="sm"
              disabled={busy}
              loading={busy}
              onClick={loadMatch}
              icon="solar:checklist-minimalistic-broken"
            >
              <span>Run Match</span>
            </AppButton>

            {lifecycleActions.map((lifecycleAction) => (
              <AppButton
                key={lifecycleAction.key}
                variant={lifecycleAction.variant}
                size="sm"
                disabled={busy}
                onClick={() => handleAction(lifecycleAction)}
                icon={lifecycleAction.icon}
              >
                <span>{lifecycleAction.label}</span>
              </AppButton>
            ))}
          </>
        }
      />

      <Row className="gy-3">
        <Col xs={12}>
          <DetailsCard title="Bill Details">
            <DetailsField label="Type" value={bill.bill_type_display || bill.bill_type} />
            <DetailsField label="Supplier" value={bill.supplier_name} />
            <DetailsField label="Purchase Order">
              {bill.purchase_order ? (
                <Link
                  href={`/procurement-management/purchase-order/${bill.purchase_order}${bill.company ? `?company_id=${bill.company}` : ''}`}
                  className="text-primary fw-semibold font-monospace fs-13 text-decoration-none"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {bill.po_no || 'View purchase order'}
                </Link>
              ) : (
                <span className="text-dark fs-13 fw-semibold font-monospace">{bill.po_no || '—'}</span>
              )}
            </DetailsField>
            <DetailsField label="Supplier Invoice No" value={bill.supplier_invoice_no} fontMonospace />
            <DetailsField label="Invoice Date" value={bill.supplier_invoice_date} fontMonospace />
            <DetailsField label="Payment Status" value={bill.payment_status_display || bill.payment_status} />
            <DetailsField label="Accounting Voucher">
              {bill.journal_entry ? (
                <VoucherLink
                  entryId={bill.journal_entry}
                  docNo={bill.journal_doc_no}
                  status={bill.journal_entry_status}
                  company={bill.company}
                />
              ) : (
                <span className="text-dark fs-13 fw-semibold">— (raised when the bill is approved)</span>
              )}
            </DetailsField>
            <DetailsField label="Exchange Rate" value={bill.exchange_rate} fontMonospace />

            <Col xs={12}>
              <hr className="my-2" />
              <div className="d-flex justify-content-end">
                <SignatoryApprovalButton
                  signatory_details={bill.signatory_details ?? {}}
                  signatory_history={bill.signatory_history ?? {}}
                  objectId={bill.id}
                  modelName="vendorbill"
                  status={bill.status}
                  uiPermissions={uiPermissions}
                  onActionSuccess={fetchBill}
                />
              </div>
            </Col>
          </DetailsCard>
        </Col>

        {match && (
          <Col xs={12}>
            <DetailsCard
              title="Three-way Match Result"
              className="border-info"
              titleTrailing={
                <div className="d-flex align-items-center gap-2">
                  <Badge bg={MATCH_COLORS[match.match_status] || 'secondary'}>
                    {match.match_status || '—'}
                  </Badge>
                  {match.tolerance_percentage != null && (
                    <span className="small text-muted">Tolerance {match.tolerance_percentage}%</span>
                  )}
                </div>
              }
            >
              <DetailsField label="PO Value" value={fmt(matchSummary.po_value)} fontMonospace />
              <DetailsField label="Received Value" value={fmt(matchSummary.received_value)} fontMonospace />
              <DetailsField label="Invoice Value" value={fmt(matchSummary.invoice_value)} fontMonospace />
              <DetailsField label="Price Variance" value={fmt(matchSummary.price_variance_amount)} fontMonospace />
              {matchSummary.po_expected_payable != null && (
                <>
                  <DetailsField label="Payable per PO Terms" value={fmt(matchSummary.po_expected_payable)} fontMonospace />
                  <DetailsField label="Invoice vs PO Terms" fontMonospace>
                    <span className={`font-monospace fw-semibold fs-13 ${Math.abs(Number(matchSummary.difference_from_po || 0)) > 0.0005 ? 'text-warning-emphasis' : 'text-success'}`}
                      title="Total payable on this bill minus what the PO's prices, discounts, adjustments and taxes give for the billed quantity">
                      {fmt(matchSummary.difference_from_po)}
                    </span>
                  </DetailsField>
                </>
              )}

              <Col xs={12}>
                <div className="d-flex gap-2 flex-wrap">
                  <Badge bg="success">Matched: {matchSummary.matched_lines ?? 0}</Badge>
                  <Badge bg="warning" className="text-dark">
                    Variance: {matchSummary.variance_lines ?? 0}
                  </Badge>
                  <Badge bg="danger">Exception: {matchSummary.exception_lines ?? 0}</Badge>
                  <Badge bg="light" className="text-dark">
                    Total lines: {matchSummary.total_lines ?? 0}
                  </Badge>
                </div>
              </Col>
            </DetailsCard>
          </Col>
        )}

        <Col xs={12}>
          <SmartTableSection
            data={lineItems}
            columns={lineItemColumns}
            actions={[]}
            company={company}
            label="Line Items"
            titleIcon="solar:list-check-broken"
            recordCount={lineItems.length}
            showSerial={false}
            bordered
            emptyText="No line items."
          />
        </Col>

        {bill.adjustments?.length > 0 && (
          <Col xs={12}>
            <SmartTableSection
              data={bill.adjustments}
              columns={adjustmentColumns}
              actions={[]}
              company={company}
              label="PO Charges & Deductions"
              titleIcon="solar:tuning-2-broken"
              recordCount={bill.adjustments.length}
              showSerial={false}
              bordered
              emptyText="No PO adjustments."
            />
          </Col>
        )}

        <Col xs={12}>
          <DetailsCard title="Amounts">
            <DetailsField label="Gross" value={fmt(bill.gross_amount)} fontMonospace />
            <DetailsField label="Discount" value={fmt(bill.discount_amount)} fontMonospace />
            <DetailsField label="VAT" value={fmt(bill.vat_amount)} fontMonospace />
            <DetailsField label="AIT" value={fmt(bill.ait_amount)} fontMonospace />
            <DetailsField label="PO Charges Added" value={fmt(bill.adjustment_added_amount)} fontMonospace />
            <DetailsField label="PO Deductions" value={fmt(bill.adjustment_deducted_amount)} fontMonospace />
            <DetailsField label="Unplanned Charges (PPV)" value={fmt(bill.other_charges)} fontMonospace />
            <DetailsField label="Price Variance" value={fmt(bill.price_variance_amount)} fontMonospace />
            <DetailsField label="Total Payable" value={fmt(bill.total_payable)} fontMonospace />
            <DetailsField label="Paid" value={fmt(bill.settled_amount)} fontMonospace />
            <DetailsField label="Supplier Credits (Debit Notes)" value={fmt(bill.credited_amount)} fontMonospace />
            <DetailsField label="Still Owed" value={fmt(bill.open_amount)} fontMonospace />
          </DetailsCard>
        </Col>

        {taxLines.length > 0 && (
          <Col xs={12}>
            <SmartTableSection
              data={taxLines}
              columns={taxColumns}
              actions={[]}
              company={company}
              label="Tax Breakdown"
              titleIcon="solar:bill-list-broken"
              recordCount={taxLines.length}
              showSerial={false}
              bordered
              emptyText="No tax breakdown."
              footerCells={[
                {
                  content: <span className="fw-semibold">VAT Added / AIT Withheld</span>,
                  colSpan: 4,
                  align: 'end',
                },
                {
                  content: (
                    <span className="fw-semibold font-monospace">
                      {fmt(taxSummary.total_tax_added)} / {fmt(taxSummary.total_tax_withheld)}
                    </span>
                  ),
                  align: 'end',
                },
              ]}
            />
          </Col>
        )}

      </Row>

      <VendorBillActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => {
          setAction(null)
          fetchBill()
        }}
        showAlert={showAlert}
      />

      <ActionConfirmModal {...confirmModalProps} submitting={busy} />
    </>
  )
}

export default VendorBillDetail
