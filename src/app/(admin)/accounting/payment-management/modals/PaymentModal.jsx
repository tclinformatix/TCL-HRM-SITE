'use client'
import {
  AppButton,
  IconifyIcon,
  UniversalDatePicker,
  UniversalSearchableDropdown,
  useCompanySolver,
} from '@/core'


import { useState, useEffect, useMemo, useCallback } from 'react'
import { Modal, Form, Alert, Row, Col, Badge } from 'react-bootstrap'

import ModalFooter from '@/components/ui/ModalFooter'


import AllocationModal from './AllocationModal'
import VendorSettlementPanel from '../components/VendorSettlementPanel'
import { paymentApi } from '../utils/paymentApi'
import { fmt, PAYMENT_TYPES, PAYMENT_METHODS } from '../utils/helper'

const today = () => new Date().toISOString().slice(0, 10)

const emptyForm = () => ({
  payment_type: 'VENDOR',
  payment_method: 'EFT',
  bank_account: '',
  payment_date: today(),
  payee_name: '',
  ap_account: '',
  ait_account: '',
  withheld_ait: '',
  cost_center: '',
  cheque_book: '',
  cheque_project: '',
  cheque_date: '',
  cheque_number: '',
  amount: '',
  narration: '',
})

const RequiredLabel = ({ children }) => (
  <Form.Label>{children} <span className="text-danger">*</span></Form.Label>
)

/** Dr/Cr lines the payment will post, so the maker sees the voucher before submitting. */
const JournalPreview = ({ billsAmount, advanceAmount, ait }) => {
  const gross = billsAmount + advanceAmount
  if (gross <= 0) return null
  const rows = [
    billsAmount > 0 && ['Dr', 'Accounts Payable (per bill cost center)', billsAmount],
    advanceAmount > 0 && ['Dr', 'Advance to Suppliers', advanceAmount],
    ['Cr', 'Bank', gross - ait],
    ait > 0 && ['Cr', 'AIT Payable', ait],
  ].filter(Boolean)
  return (
    <div className="border rounded p-2 small">
      <div className="text-muted mb-1"><IconifyIcon icon="solar:document-text-broken" className="me-1" />Voucher preview (supplier-tagged)</div>
      {rows.map(([side, account, amount]) => (
        <div key={`${side}-${account}`} className="d-flex justify-content-between">
          <span className={side === 'Cr' ? 'ps-4' : ''}><Badge bg={side === 'Dr' ? 'light' : 'secondary'} text={side === 'Dr' ? 'dark' : undefined} className="me-2">{side}</Badge>{account}</span>
          <span className="fw-semibold">{fmt(amount)}</span>
        </div>
      ))}
    </div>
  )
}

/**
 * Create a payment. Every dropdown is fed by the module-owned lookups (payment-management
 * scoped) and fetches only when opened — i.e. after a company is chosen. Vendor payments are
 * settled through the VendorSettlementPanel (oldest-first lump sum, a hand-picked set of bills,
 * or an advance before billing); other types take a free-text payee + a debit account + a manual
 * amount. Required (must-select) fields are marked with *.
 */
const PaymentModal = ({ show, companyId: propCompanyId, companies: propCompanies, onHide, onSaved, onSubmit }) => {
  const { companyId: solvedCompanyId } = useCompanySolver({
    utilsApi: () => paymentApi.lookups.companies(),
    companies: propCompanies,
    companyId: propCompanyId,
    autoSelectSingle: true,
    enabled: show,
  });
  const companyId = propCompanyId || solvedCompanyId;
  const [form, setForm] = useState(emptyForm())
  const [supplier, setSupplier] = useState(null)   // { id, name }
  // EMPLOYEE payments: who is being paid, their running balance, and (optionally)
  // the purchase this relates to.
  const [employee, setEmployee] = useState(null)   // { id, name }
  const [employeeBalance, setEmployeeBalance] = useState(null)
  const [relatedPo, setRelatedPo] = useState(null) // { id, name }
  const [allocations, setAllocations] = useState([]) // [{ vendor_bill, allocated_amount, bill_no, ait_withheld_on_bill }]
  const [showAlloc, setShowAlloc] = useState(false)
  const [settlement, setSettlement] = useState(null) // VendorSettlementPanel output
  const [settleMeta, setSettleMeta] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const isVendor = form.payment_type === 'VENDOR'
  const isEmployee = form.payment_type === 'EMPLOYEE'
  const isCheque = form.payment_method === 'CHEQUE'

  useEffect(() => {
    if (!show) return
    setForm(emptyForm()); setSupplier(null); setAllocations([]); setSettlement(null); setError('')
    setEmployee(null); setEmployeeBalance(null); setRelatedPo(null)
  }, [show])

  // Fetchers are company-scoped; UniversalSearchableDropdown calls them on open (fetch-after-company).
  const fetchBanks = useCallback((search) => paymentApi.lookups.bankAccounts(companyId, search), [companyId])
  const fetchSuppliers = useCallback((search) => paymentApi.lookups.suppliers(companyId, search), [companyId])
  const fetchAccounts = useCallback((search) => paymentApi.lookups.accounts(companyId, search), [companyId])
  const fetchCostCenters = useCallback((search) => paymentApi.lookups.costCenters(companyId, search), [companyId])
  // Cheque books are per bank account; a book is picked and the backend writes the cheque on its next leaf.
  const fetchChequeBooks = useCallback((search) =>
    paymentApi.lookups.chequeBooks(companyId, form.bank_account, search), [companyId, form.bank_account])
  const fetchProjects = useCallback((search) => paymentApi.lookups.projects(companyId, search), [companyId])
  const fetchEmployees = useCallback(
    (search) => paymentApi.lookups.employees(companyId, search), [companyId],
  )
  const fetchEmployeePos = useCallback(
    (search) => paymentApi.lookups.employeePurchaseOrders(companyId, employee?.id, search),
    [companyId, employee],
  )

  // The balance is the whole point of the hint: it says whether this payment is an
  // advance or a reimbursement, and how much is outstanding either way.
  useEffect(() => {
    if (!isEmployee || !companyId || !employee?.id) {
      setEmployeeBalance(null)
      return
    }
    let cancelled = false
    paymentApi.lookups.employeeBalance(companyId, employee.id)
      .then((result) => { if (!cancelled) setEmployeeBalance(result) })
      .catch(() => { if (!cancelled) setEmployeeBalance(null) })
    return () => { cancelled = true }
  }, [isEmployee, companyId, employee])

  const effectiveAmount = isVendor ? (settlement?.amount || 0) : (parseFloat(form.amount) || 0)
  const advanceAmount = isVendor ? (settlement?.advance_amount || 0) : 0
  // Cash out of the bank — and the cheque's face value: the AIT withheld goes to the tax authority.
  const withheldAit = parseFloat(form.withheld_ait) || 0
  const netAmount = Math.round((effectiveAmount - withheldAit) * 1000) / 1000
  // AIT is withheld once: on the bill or on the payment, never both.
  const billsWithAit = useMemo(() => (isVendor ? settlement?.billsWithAit || [] : []), [isVendor, settlement])

  const set = (field) => (e) => setForm((f) => ({
 ...f,
[field]: e.target.value 
}))

  const onSupplierChange = (e, opt) => {
    const id = e.target.value
    setSupplier(id ? {
 id,
name: opt?.label 
} : null)
    setAllocations([]) // bills are supplier-specific; reset when the supplier changes
  }

  const submit = async () => {
    setError('')
    if (!form.bank_account) return setError('Bank account is required.')
    if (isVendor && !supplier?.id) return setError('Select a supplier for a vendor payment.')
    if (isEmployee && !employee?.id) return setError('Select the employee being paid.')
    if (isVendor && settleMeta.mode === 'FIFO' && settleMeta.leftover > 0 && settleMeta.leftoverChoice !== 'ADVANCE') {
      return setError('Decide what happens to the leftover: pay it as an advance, or reduce the amount.')
    }
    if (isVendor && !(settlement?.allocations?.length) && !(settlement?.advance_amount > 0)) {
      return setError('Allocate the payment to vendor bills, or pay it as an advance.')
    }
    if (isVendor && advanceAmount > 0 && settlement?.allocations?.length && parseFloat(form.withheld_ait) > 0) {
      return setError('AIT cannot be split between bills and an advance. Pay the advance as its own payment.')
    }
    if (billsWithAit.length && parseFloat(form.withheld_ait) > 0) {
      return setError(`AIT was already withheld on ${billsWithAit.join(', ')}. Do not withhold it again on the payment.`)
    }
    if (effectiveAmount <= 0) return setError('Payment amount must be greater than zero.')
    if (withheldAit >= effectiveAmount) return setError('Withheld AIT must be less than the payment amount.')
    if (isCheque && Math.abs(netAmount * 100 - Math.round(netAmount * 100)) > 1e-6) {
      return setError(`A cheque carries at most 2 decimals, but the net amount is ${netAmount.toFixed(3)}.`)
    }
    if (isCheque && !form.cheque_book) return setError('Select a cheque book to write the cheque on.')
    if (isCheque && !form.cheque_project) return setError('Select a project for the cheque.')

    const payload = {
      payment_type: form.payment_type,
      payment_method: form.payment_method,
      bank_account: form.bank_account,
      payment_date: form.payment_date,
      narration: form.narration,
      cost_center: form.cost_center || null,
      withheld_ait: form.withheld_ait || 0,
      ait_account: form.ait_account || null,
      amount: effectiveAmount,
    }
    if (isCheque) {
      // The backend creates the DRAFT cheque from the book's next available leaf and links it.
      payload.cheque_book = form.cheque_book
      payload.cheque_project = form.cheque_project
      payload.cheque_date = form.cheque_date || form.payment_date
      if (form.cheque_number) payload.cheque_number = form.cheque_number
    }
    if (isVendor) {
      payload.supplier = supplier?.id
      payload.allocations = settlement.allocations
      payload.advance_amount = settlement.advance_amount || 0
      payload.advance_purchase_order = settlement.advance_purchase_order
      payload.advance_project = settlement.advance_project
      payload.advance_over_cap_reason = settlement.advance_over_cap_reason
      payload.allocation_strategy = settlement.allocation_strategy
      payload.allocation_criteria = settlement.allocation_criteria
    } else if (isEmployee) {
      payload.payee_employee = employee?.id
      payload.related_purchase_order = relatedPo?.id || null
      payload.payee_name = form.payee_name || employee?.name || ''
      // Left blank, the backend defaults it to the employee purchase account.
      payload.ap_account = form.ap_account || null
    } else {
      payload.payee_name = form.payee_name
      payload.ap_account = form.ap_account || null
    }

    try {
      setBusy(true);
      if (typeof onSubmit === 'function') {
        await onSubmit(payload);
      } else {
        const created = await paymentApi.payments.create(payload);
        onSaved?.(created?.data ?? created);
      }
    } catch (err) {
      setError(err.message || 'Failed to create payment')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Modal show={show} onHide={onHide} size={isVendor ? 'xl' : 'lg'} centered backdrop="static" scrollable>
        <Modal.Header closeButton>
          <Modal.Title>New Payment</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          {!companyId && <Alert variant="warning">Select a company first.</Alert>}

          <Row className="g-3">
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Payment Type" required name="payment_type"
                value={form.payment_type} options={PAYMENT_TYPES}
                onChange={(e) => setForm((f) => ({
 ...f,
payment_type: e.target.value 
}))}
                isClearable={false} showIcon={false}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Method" required name="payment_method"
                value={form.payment_method} options={PAYMENT_METHODS}
                onChange={(e) => setForm((f) => ({
 ...f,
payment_method: e.target.value,
cheque_book: '',
cheque_project: '',
cheque_number: ''
}))}
                isClearable={false} showIcon={false}
              />
            </Col>
            <Col md={4}>
              <RequiredLabel>Payment Date</RequiredLabel>
              <UniversalDatePicker type="date" style={{ height: 42 }} value={form.payment_date} onChange={set('payment_date')} />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Bank Account" required name="bank_account"
                value={form.bank_account}
                valueKey="id" labelKey="label"
                fetchOptions={fetchBanks}
                onChange={(e) => setForm((f) => ({
 ...f,
bank_account: e.target.value,
cheque_book: ''
}))}
                disabled={!companyId} placeholder="Select bank account"
                emptyPlaceholder="No active bank accounts" showIcon={false}
              />
            </Col>
            {isCheque && (
              <Col xs={12}>
                <div className="border rounded p-3 bg-light-subtle">
                  <div className="small text-muted mb-2">
                    <IconifyIcon icon="solar:bill-check-broken" className="me-1" />
                    The cheque is written on the next available leaf of the chosen book — no need to pre-create it.
                  </div>
                  {effectiveAmount > 0 && (
                    <div className="small mb-2">
                      Cheque amount: <strong className="font-monospace">
                        {netAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </strong>
                      {withheldAit > 0 && (
                        <span className="text-muted"> (payment {effectiveAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} less {withheldAit.toLocaleString('en-US', { minimumFractionDigits: 2 })} AIT withheld)</span>
                      )}
                    </div>
                  )}
                  <Row className="g-3">
                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Cheque Book" required name="cheque_book"
                        value={form.cheque_book}
                        valueKey="id" labelKey="label"
                        fetchOptions={fetchChequeBooks}
                        onChange={(e) => setForm((f) => ({
 ...f,
cheque_book: e.target.value
}))}
                        disabled={!form.bank_account}
                        placeholder={form.bank_account ? 'Select a cheque book' : 'Select a bank account first'}
                        emptyPlaceholder="No active cheque books with free leaves" showIcon={false}
                      />
                    </Col>
                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Project" required name="cheque_project"
                        value={form.cheque_project}
                        valueKey="id" labelKey="label"
                        fetchOptions={fetchProjects}
                        onChange={(e) => setForm((f) => ({
 ...f,
cheque_project: e.target.value
}))}
                        disabled={!companyId} placeholder="Select a project" showIcon={false}
                      />
                    </Col>
                    <Col md={6}>
                      <Form.Label>Cheque Date</Form.Label>
                      <UniversalDatePicker type="date" style={{ height: 42 }} value={form.cheque_date || form.payment_date} onChange={set('cheque_date')} />
                    </Col>
                    <Col md={6}>
                      <Form.Label>Cheque Number</Form.Label>
                      <Form.Control style={{ height: 42 }} value={form.cheque_number} onChange={set('cheque_number')} placeholder="Auto from next leaf if blank" />
                    </Col>
                  </Row>
                </div>
              </Col>
            )}

            {isVendor ? (
              <>
                <Col md={6}>
                  <UniversalSearchableDropdown
                    label="Supplier" required name="supplier"
                    value={supplier?.id || ''}
                    valueKey="id" labelKey="label"
                    fetchOptions={fetchSuppliers}
                    onChange={onSupplierChange}
                    disabled={!companyId} placeholder="Select a supplier"
                    emptyPlaceholder="No active vendors" showIcon={false}
                  />
                </Col>
                <Col xs={12}>
                  <VendorSettlementPanel
                    companyId={companyId}
                    supplier={supplier}
                    manualAllocations={allocations}
                    onOpenManualPicker={() => setShowAlloc(true)}
                    onChange={(result, meta) => { setSettlement(result); setSettleMeta(meta || {}) }}
                  />
                </Col>
              </>
            ) : isEmployee ? (
              <>
                <Col md={6}>
                  <UniversalSearchableDropdown
                    label="Employee" required name="payee_employee"
                    value={employee?.id || ''}
                    valueKey="id" labelKey="label"
                    fetchOptions={fetchEmployees}
                    onChange={(e, opt) => {
                      const id = e.target.value
                      setEmployee(id ? { id, name: opt?.label } : null)
                      setRelatedPo(null)
                    }}
                    disabled={!companyId} placeholder="Select the employee"
                    emptyPlaceholder="No employees found" showIcon={false}
                  />
                </Col>
                <Col md={6}>
                  <UniversalSearchableDropdown
                    label="Related purchase (optional)" name="related_purchase_order"
                    value={relatedPo?.id || ''}
                    valueKey="id" labelKey="label"
                    fetchOptions={fetchEmployeePos}
                    onChange={(e, opt) => {
                      const id = e.target.value
                      setRelatedPo(id ? { id, name: opt?.label } : null)
                    }}
                    disabled={!companyId || !employee?.id}
                    placeholder={employee?.id ? 'Link a cash purchase' : 'Pick the employee first'}
                    emptyPlaceholder="No employee-paid purchases" showIcon={false}
                  />
                  <Form.Text className="text-muted">
                    Traceability only — the balance below is what settles.
                  </Form.Text>
                </Col>
                {employeeBalance && (
                  <Col xs={12}>
                    <Alert
                      variant={
                        employeeBalance.company_owes_employee
                          ? 'danger'
                          : employeeBalance.employee_holds_advance ? 'info' : 'success'
                      }
                      className="py-2 mb-0 fs-13"
                    >
                      <IconifyIcon icon="solar:wallet-money-broken" className="me-1" />
                      {employeeBalance.company_owes_employee && (
                        <>
                          The company owes <b>{employee?.name}</b>{' '}
                          {fmt(employeeBalance.amount_to_settle)} — this payment reimburses them.
                        </>
                      )}
                      {employeeBalance.employee_holds_advance && (
                        <>
                          <b>{employee?.name}</b> already holds an advance of{' '}
                          {fmt(employeeBalance.amount_to_settle)}. A further payment adds to it.
                        </>
                      )}
                      {!employeeBalance.company_owes_employee && !employeeBalance.employee_holds_advance && (
                        <>
                          <b>{employee?.name}</b> is settled — nothing is owed either way, so this
                          payment is an advance for a purchase still to come.
                        </>
                      )}
                      {employeeBalance.note && (
                        <span className="d-block text-muted mt-1">{employeeBalance.note}</span>
                      )}
                    </Alert>
                  </Col>
                )}
                <Col md={6}>
                  <UniversalSearchableDropdown
                    label="Debit account" name="ap_account"
                    value={form.ap_account}
                    valueKey="id" labelKey="label"
                    fetchOptions={fetchAccounts}
                    onChange={(e) => setForm((f) => ({ ...f, ap_account: e.target.value }))}
                    disabled={!companyId}
                    placeholder="Employee purchase account (default)"
                    emptyPlaceholder="No accounts" showIcon={false}
                  />
                  <Form.Text className="text-muted">
                    Left blank, the company&apos;s employee purchase account is used.
                  </Form.Text>
                </Col>
              </>
            ) : (
              <>
                <Col md={6}>
                  <Form.Label>Payee Name</Form.Label>
                  <Form.Control value={form.payee_name} onChange={set('payee_name')} placeholder="e.g. NBR / Utility provider" />
                </Col>
                <Col md={6}>
                  <UniversalSearchableDropdown
                    label="Debit (AP / Expense) Account" name="ap_account"
                    value={form.ap_account}
                    valueKey="id" labelKey="label"
                    fetchOptions={fetchAccounts}
                    onChange={(e) => setForm((f) => ({
 ...f,
ap_account: e.target.value 
}))}
                    disabled={!companyId} placeholder="Resolve from config…" showIcon={false}
                  />
                </Col>
                <Col md={6}>
                  <RequiredLabel>Amount</RequiredLabel>
                  <Form.Control type="number" step="0.001" min="0" value={form.amount} onChange={set('amount')} placeholder="0.000" />
                </Col>
              </>
            )}

            <Col md={4}>
              <Form.Label>Withheld AIT</Form.Label>
              <Form.Control type="number" step="0.001" min="0" value={form.withheld_ait} onChange={set('withheld_ait')} placeholder="0.000"
                disabled={billsWithAit.length > 0} isInvalid={billsWithAit.length > 0 && parseFloat(form.withheld_ait) > 0} />
              {billsWithAit.length > 0 && (
                <Form.Text className="text-muted">Already withheld on {billsWithAit.join(', ')}.</Form.Text>
              )}
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="AIT Account" name="ait_account"
                value={form.ait_account}
                valueKey="id" labelKey="label"
                fetchOptions={fetchAccounts}
                onChange={(e) => setForm((f) => ({
 ...f,
ait_account: e.target.value 
}))}
                disabled={!companyId} placeholder="Resolve from config…" showIcon={false}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Cost Center" name="cost_center"
                value={form.cost_center}
                valueKey="id" labelKey="label"
                fetchOptions={fetchCostCenters}
                onChange={(e) => setForm((f) => ({
 ...f,
cost_center: e.target.value 
}))}
                disabled={!companyId} placeholder="—" showIcon={false}
              />
            </Col>
            <Col xs={12}>
              <Form.Label>Narration</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.narration} onChange={set('narration')} />
            </Col>
            {isVendor && (
              <Col xs={12}>
                <JournalPreview billsAmount={effectiveAmount - advanceAmount} advanceAmount={advanceAmount}
                  ait={parseFloat(form.withheld_ait) || 0} />
              </Col>
            )}
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          onSubmit={submit}
          submitLabel="Create Payment"
          submitIcon="solar:diskette-broken"
          submitting={busy}
          submitDisabled={!companyId}
          align="between"
        >
          <span className="fw-semibold">Total: {fmt(effectiveAmount)}</span>
        </ModalFooter>
      </Modal>

      <AllocationModal
        show={showAlloc}
        companyId={companyId}
        supplierId={supplier?.id}
        supplierName={supplier?.name}
        initialAllocations={allocations}
        onHide={() => setShowAlloc(false)}
        onApply={({ supplierId, supplierName, allocations: allocs }) => {
          setSupplier({
 id: supplierId,
name: supplierName 
})
          setAllocations(allocs)
          setShowAlloc(false)
        }}
      />
    </>
  )
}

export default PaymentModal
