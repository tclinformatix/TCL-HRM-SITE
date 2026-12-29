'use client'

import { useCallback, useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import { useQuery } from '@tanstack/react-query'

import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ChequeLeafPicker from '@/components/accounting/ChequeLeafPicker'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { PAYMENT_METHODS } from '@/utils/paymentSourceApi'

/**
 * How money moves: the method, the account behind it, and — for a cheque — the whole ERP
 * cheque flow.
 *
 * Shared by the loan/advance disburse modal and the payroll batch modal, because the choice
 * is the same choice. A payroll batch adds "one cheque or one each" on top; a single loan
 * payout does not. Nothing else differs, and the parts that are the same must stay the same:
 * a cheque written from payroll and a cheque written for a loan consume a leaf from the same
 * book, and two forms that drifted apart would eventually disagree about which fields a
 * cheque needs.
 *
 * **This component owns no state.** It renders `value` and calls `onChange` with the next
 * value, so the modal around it keeps one object it can submit. Cheque fields are cleared
 * here when the method changes rather than left behind — a stale cheque book on a CASH
 * payment is the kind of thing that posts successfully and is wrong.
 *
 * The value it reads and writes:
 *
 *     {
 *       method: 'BANK' | 'CASH' | 'CHEQUE',
 *       erp_bank_account_id, erp_cash_account_id,
 *       cheque_book_id, cheque_number, cheque_date, payee_name, is_post_dated,
 *       cheque_mode,               // batch payments only — see `showChequeMode`
 *       cheque_leaf_id,            // the page a consolidated cheque is written on
 *       cheque_leaf_ids,           // per-employee: one page per cheque (`leafCount`)
 *       cheque_leaf_labels,        // { [leafId]: pageNumber } — display only
 *     }
 */
const PaymentMethodFields = ({
  value = {},
  onChange,
  companyId,
  /** From `createPaymentSourceApi` — `{ bankAccounts, cashAccounts, chequeBooks, costCenters }`. */
  sources,
  /** Offer "one consolidated cheque / one per employee". Batch payments only. */
  showChequeMode = false,
  /** Explicitly toggle Payee Name / Cheque Number inputs; defaults preserve single & payroll flows. */
  showPayeeName = undefined,
  showChequeNumber = undefined,
  /** Default for the cheque date when the user has not set one. */
  defaultDate = '',
  disabled = false,
  /** Rendered under the method picker — e.g. "this is the company default". */
  methodHint = null,
  /**
   * Cheques this book writes — turns on choosing the page(s). `null` (the default) keeps
   * the old "next free leaf" behaviour, for callers that do not offer the choice.
   */
  leafCount = null,
  /**
   * Money coming in rather than going out, e.g. an employee paying off a loan. The account is
   * then required, and a cheque is the payer's own: it has a number, but no book or page of ours.
   */
  incoming = false,
  /** Messages by field: `{ erp_bank_account_id, erp_cash_account_id, cheque_number }`. */
  errors = {},
}) => {
  const method = value.method || 'BANK'
  const isCheque = method === 'CHEQUE'
  const isCash = method === 'CASH'
  const renderPayeeName = showPayeeName ?? value.cheque_mode !== 'PER_EMPLOYEE'
  const renderChequeNumber = showChequeNumber ?? (!showChequeMode && leafCount == null)

  const set = useCallback((patch) => onChange({ ...value, ...patch }), [onChange, value])

  const onMethodChange = useCallback((next) => {
    // Drop what the previous method needed and the new one does not. Carrying a cheque book
    // across to a cash payment leaves a field that is submitted, ignored, and misleading in
    // the record afterwards.
    const cleared = {
      cheque_book_id: '',
      cheque_number: '',
      cheque_date: '',
      payee_name: '',
      is_post_dated: false,
      erp_cost_center_id: '',
      cheque_leaf_id: '',
      cheque_leaf_ids: [],
      cheque_leaf_labels: {},
    }
    if (next === 'CASH') {
      set({ method: next, erp_bank_account_id: '', ...cleared })
    } else if (next === 'BANK') {
      set({ method: next, erp_cash_account_id: '', ...cleared })
    } else {
      set({ method: next, erp_cash_account_id: '' })
    }
  }, [set])

  const { data: bankAccountsData, isLoading: bankAccountsLoading, error: bankAccountsError } = useQuery({
    queryKey: ['payment-source-bank-accounts', companyId],
    queryFn: () => sources.bankAccounts(companyId),
    enabled: Boolean(companyId && !isCash),
    staleTime: 5 * 60 * 1000,
  })
  const bankAccountOptions = useMemo(() => bankAccountsData?.results || [], [bankAccountsData])

  const { data: cashAccountsData, isLoading: cashAccountsLoading, error: cashAccountsError } = useQuery({
    queryKey: ['payment-source-cash-accounts', companyId],
    queryFn: () => sources.cashAccounts(companyId),
    enabled: Boolean(companyId && isCash),
    staleTime: 5 * 60 * 1000,
  })
  const cashAccountOptions = useMemo(() => cashAccountsData?.results || [], [cashAccountsData])

  const { data: chequeBooksData, isLoading: chequeBooksLoading } = useQuery({
    queryKey: ['payment-source-cheque-books', companyId, value.erp_bank_account_id || ''],
    queryFn: () => sources.chequeBooks(companyId, value.erp_bank_account_id),
    enabled: Boolean(companyId && isCheque && !incoming),
    staleTime: 5 * 60 * 1000,
  })
  const chequeBookOptions = useMemo(() => chequeBooksData?.results || [], [chequeBooksData])

  const fetchBankAccounts = useCallback(
    (search) => sources.bankAccounts(companyId, search), [sources, companyId])
  const fetchCashAccounts = useCallback(
    (search) => sources.cashAccounts(companyId, search), [sources, companyId])
  const fetchChequeBooks = useCallback(
    (search) => sources.chequeBooks(companyId, value.erp_bank_account_id, search),
    [sources, companyId, value.erp_bank_account_id])

  const chequeModes = useMemo(() => ([
    { value: 'CONSOLIDATED', label: 'One cheque for the whole batch' },
    { value: 'PER_EMPLOYEE', label: 'One cheque per employee' },
  ]), [])

  const accountProblem = (message, loadError) => {
    const text = message || (incoming && loadError && (loadError.message || 'Could not load the accounts.'))
    return text ? <div className="text-danger fs-12 mt-1">{text}</div> : null
  }

  return (
    <Row className="g-3">
      <Col md={showChequeMode ? 12 : 6}>
        <UniversalSearchableDropdown
          label="Payment Method" required name="payment_method"
          value={method} options={PAYMENT_METHODS}
          onChange={(e) => onMethodChange(e.target.value)}
          isClearable={false} showIcon={false} disabled={disabled}
        />
        {methodHint && <Form.Text muted>{methodHint}</Form.Text>}
      </Col>

      {/* A cheque is drawn on a bank account, so BANK and CHEQUE both need one. */}
      {!isCash && (
        <Col md={showChequeMode ? 12 : 6}>
          <UniversalSearchableDropdown
            label={incoming ? 'Received Into' : isCheque ? 'Drawn On' : 'Paid From'}
            required={incoming}
            isInvalid={Boolean(errors.erp_bank_account_id)}
            name="erp_bank_account_id"
            value={value.erp_bank_account_id || ''}
            valueKey="id" labelKey="label"
            options={bankAccountOptions}
            loading={bankAccountsLoading}
            fetchOptions={fetchBankAccounts}
            // Changing the account invalidates the book: books belong to accounts.
            onChange={(e) => set({ erp_bank_account_id: e.target.value, cheque_book_id: '' })}
            disabled={disabled || !companyId}
            placeholder={incoming ? 'Select a bank account' : 'Company default payroll account'}
            emptyPlaceholder="No bank account is tagged to a ledger account"
            showIcon={false}
          />
          {accountProblem(errors.erp_bank_account_id, bankAccountsError)}
          <Form.Text muted>
            {incoming
              ? 'Which account the money reached — this is what next month’s bank '
                + 'reconciliation is done against.'
              : 'Which account the money leaves — this is what next month’s bank '
                + 'reconciliation is done against. Leave blank to use the company default.'}
          </Form.Text>
        </Col>
      )}

      {isCash && (
        <Col md={showChequeMode ? 12 : 6}>
          <UniversalSearchableDropdown
            label="Cash Account" name="erp_cash_account_id"
            required={incoming}
            isInvalid={Boolean(errors.erp_cash_account_id)}
            value={value.erp_cash_account_id || ''}
            valueKey="id" labelKey="label"
            options={cashAccountOptions}
            loading={cashAccountsLoading}
            fetchOptions={fetchCashAccounts}
            onChange={(e) => set({ erp_cash_account_id: e.target.value })}
            disabled={disabled || !companyId}
            placeholder={incoming ? 'Select a cash account' : 'Company default cash account'}
            emptyPlaceholder="No cash-on-hand account is set up"
            showIcon={false}
          />
          {accountProblem(errors.erp_cash_account_id, cashAccountsError)}
          <Form.Text muted>
            Which float the money {incoming ? 'goes into' : 'comes out of'}. A site office&apos;s cash is not head
            office&apos;s, and posting both to one account makes neither countable.
          </Form.Text>
        </Col>
      )}

      {isCheque && incoming && (
        <Col xs={12}>
          <div className="border rounded p-3 bg-light-subtle">
            <div className="small text-muted mb-3">
              <IconifyIcon icon="solar:bill-check-broken" className="me-1" />
              The cheque the employee gave you. Record it once it has cleared.
            </div>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label htmlFor="incoming_cheque_number">
                  Cheque Number <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  id="incoming_cheque_number"
                  style={{ height: 42 }}
                  maxLength={50}
                  value={value.cheque_number || ''}
                  onChange={(e) => set({ cheque_number: e.target.value })}
                  isInvalid={Boolean(errors.cheque_number)}
                  placeholder="The number printed on the cheque"
                  disabled={disabled}
                />
                <Form.Control.Feedback type="invalid">{errors.cheque_number}</Form.Control.Feedback>
              </Col>
            </Row>
          </div>
        </Col>
      )}

      {isCheque && !incoming && (
        <Col xs={12}>
          <div className="border rounded p-3 bg-light-subtle">
            <div className="small text-muted mb-3">
              <IconifyIcon icon="solar:bill-check-broken" className="me-1" />
              {leafCount != null
                ? 'Pick the book, then the page each cheque is written on — it opens on the '
                  + 'next free page.'
                : 'The cheque is written on the next available leaf of the chosen book — no '
                  + 'need to pre-create it.'}
            </div>
            <Row className="g-3">
              {showChequeMode && (
                <Col xs={12}>
                  <UniversalSearchableDropdown
                    label="Cheque Scope" required name="cheque_mode"
                    value={value.cheque_mode || 'CONSOLIDATED'} options={chequeModes}
                    onChange={(e) => set({
                      cheque_mode: e.target.value,
                      // A per-employee run is made out to each employee, so a single payee
                      // cannot apply — the backend refuses the combination outright.
                      payee_name: e.target.value === 'PER_EMPLOYEE' ? '' : value.payee_name,
                    })}
                    isClearable={false} showIcon={false} disabled={disabled}
                  />
                </Col>
              )}

              <Col md={6}>
                <UniversalSearchableDropdown
                  label="Cheque Book" required name="cheque_book_id"
                  value={value.cheque_book_id || ''}
                  valueKey="id" labelKey="label"
                  options={chequeBookOptions}
                  loading={chequeBooksLoading}
                  fetchOptions={fetchChequeBooks}
                  // The book belongs to one account, so choosing it settles "Drawn On"
                  // too — no need to pick the bank first.
                  onChange={(e, row) => set({
                    cheque_book_id: e.target.value,
                    // Pages belong to a book; another book's are meaningless here.
                    cheque_leaf_id: '',
                    cheque_leaf_ids: [],
                    cheque_leaf_labels: {},
                    ...(row?.bank_account_id ? { erp_bank_account_id: String(row.bank_account_id) } : {}),
                  })}
                  disabled={disabled || !companyId}
                  placeholder="Select a cheque book"
                  emptyPlaceholder="No active cheque book with free leaves"
                  showIcon={false}
                />
              </Col>

              {leafCount != null && value.cheque_book_id && (
                <Col md={6}>
                  <ChequeLeafPicker
                    companyId={companyId}
                    chequeBookId={value.cheque_book_id}
                    sources={sources}
                    multiple={value.cheque_mode === 'PER_EMPLOYEE'}
                    count={value.cheque_mode === 'PER_EMPLOYEE' ? leafCount : 1}
                    value={value.cheque_mode === 'PER_EMPLOYEE'
                      ? value.cheque_leaf_ids : value.cheque_leaf_id}
                    onChange={(next, labels) => set(value.cheque_mode === 'PER_EMPLOYEE'
                      ? { cheque_leaf_ids: next, cheque_leaf_labels: labels }
                      : { cheque_leaf_id: next, cheque_leaf_labels: labels })}
                    disabled={disabled}
                  />
                </Col>
              )}

              <Col md={6}>
                <Form.Label>Cheque Date</Form.Label>
                <UniversalDatePicker
                  type="date" style={{ height: 42 }}
                  value={value.cheque_date || defaultDate}
                  onChange={(e) => set({ cheque_date: e.target.value })}
                  disabled={disabled}
                />
              </Col>

              {renderPayeeName && (
                <Col md={6}>
                  <Form.Label>Payee Name</Form.Label>
                  <Form.Control
                    style={{ height: 42 }}
                    value={value.payee_name || ''}
                    onChange={(e) => set({ payee_name: e.target.value })}
                    placeholder="Who the cheque is made out to"
                    disabled={disabled}
                  />
                </Col>
              )}

              {/* Choosing the page settles the number. */}
              {renderChequeNumber && (
                <Col md={6}>
                  <Form.Label>Cheque Number</Form.Label>
                  <Form.Control
                    style={{ height: 42 }}
                    value={value.cheque_number || ''}
                    onChange={(e) => set({ cheque_number: e.target.value })}
                    placeholder="Auto from next leaf if blank"
                    disabled={disabled}
                  />
                </Col>
              )}

              <Col xs={12}>
                <Form.Check
                  type="switch" id="is_post_dated"
                  label="Post-dated cheque"
                  checked={Boolean(value.is_post_dated)}
                  onChange={(e) => set({ is_post_dated: e.target.checked })}
                  disabled={disabled}
                />
                <Form.Text muted>
                  A post-dated cheque is recorded now and posts to the ledger on its due date,
                  not today.
                </Form.Text>
              </Col>
            </Row>
          </div>
        </Col>
      )}
    </Row>
  )
}

export default PaymentMethodFields
