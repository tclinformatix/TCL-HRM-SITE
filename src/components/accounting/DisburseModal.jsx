'use client'

import { useCallback, useEffect, useState } from 'react'
import { Alert, Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

/**
 * Pay out a loan or a salary advance, and post the accounting voucher for it.
 *
 * Shared because the two are the same act with different nouns: an amount leaves a named
 * bank account on a named date, and a voucher records it.
 *
 * **Why the bank account is picked here rather than assumed.** A company can hold several,
 * and which one the money left is not a detail — it is what the bank reconciliation is done
 * against next month. The list comes from ERP, which owns it, and only includes accounts
 * with a GL account attached; one without has nowhere to post and would fail at the moment
 * of paying rather than at the moment of choosing. Leaving the field on the default is
 * fine and is the common case, which is why it is preselected rather than left blank.
 *
 * Cash needs no bank account, so choosing it hides the picker entirely.
 */
const DisburseModal = ({
  show,
  onHide,
  onConfirm,
  submitting = false,
  // { label, outstanding, employeeName, employeeId } — whatever is being paid out.
  subject = {},
  fetchBankAccounts,
  companyId,
  title = 'Disburse',
}) => {
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  const [method, setMethod] = useState('BANK')
  const [bankAccountId, setBankAccountId] = useState('')
  const [reference, setReference] = useState('')
  const [remarks, setRemarks] = useState('')

  const [accounts, setAccounts] = useState([])
  const [accountsError, setAccountsError] = useState(null)
  const [accountsLoading, setAccountsLoading] = useState(false)

  const outstanding = parseFloat(subject?.outstanding ?? 0)

  const loadAccounts = useCallback(async () => {
    if (!show || !companyId || !fetchBankAccounts) return
    setAccountsLoading(true)
    setAccountsError(null)
    try {
      const res = await fetchBankAccounts(companyId)
      const list = res?.bank_accounts || []
      setAccounts(list)
      // Preselect the company default so the common case is one click.
      const preferred = res?.default_bank_account_id
        || (list.find((a) => a.is_default) || {}).id
        || ''
      setBankAccountId(preferred)
      if (list.length === 0) {
        setAccountsError(
          'No bank account with a ledger account is set up for this company. Tag a bank '
          + 'account to a Chart of Accounts entry in Accounting, or pay in cash.'
        )
      }
    } catch (err) {
      // A read failure must not block paying: the endpoint falls back to the company
      // default when no account is named, so the disbursement can still go through.
      setAccountsError(err.message || 'Could not load bank accounts from Accounting.')
      setAccounts([])
    } finally {
      setAccountsLoading(false)
    }
  }, [show, companyId, fetchBankAccounts])

  useEffect(() => { loadAccounts() }, [loadAccounts])

  useEffect(() => {
    if (show) {
      setAmount(outstanding > 0 ? String(outstanding) : '')
      setDate(new Date().toISOString().split('T')[0])
      setMethod('BANK')
      setReference('')
      setRemarks('')
    }
  }, [show, outstanding])

  const handleSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    onConfirm({
      disbursed_amount: amount || undefined,
      disbursement_date: date,
      payment_method: method,
      erp_bank_account_id: method === 'CASH' ? null : (bankAccountId || null),
      reference_no: reference,
      remarks,
    })
  }

  const overAmount = amount !== '' && parseFloat(amount) > outstanding

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={title}
      size="md"
      onSubmit={handleSubmit}
      submitLabel={submitting ? 'Disbursing…' : 'Confirm Disbursement'}
      submitting={submitting}
      submitDisabled={submitting || overAmount || !date}
    >
      <div className="bg-light p-3 rounded mb-3 fs-13">
        <div className="mb-1">
          <strong>Employee:</strong> {subject?.employeeName || '—'}
          {subject?.employeeId && (
            <span className="text-muted font-monospace ms-2">{subject.employeeId}</span>
          )}
        </div>
        <div>
          <strong>Still to disburse:</strong>{' '}
          <span className="text-primary fw-bold">{formatCurrency(outstanding)}</span>
        </div>
      </div>

      <Row className="g-2">
        <Col md={6}>
          <Form.Group className="mb-2">
            <Form.Label className="fs-13">Amount</Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              isInvalid={overAmount}
              placeholder={String(outstanding)}
            />
            <Form.Control.Feedback type="invalid">
              Only {formatCurrency(outstanding)} is left to disburse.
            </Form.Control.Feedback>
            <Form.Text muted>Leave as-is to pay the whole outstanding amount.</Form.Text>
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group className="mb-2">
            <Form.Label className="fs-13">Disbursement Date</Form.Label>
            <Form.Control type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Form.Text muted>The date the voucher is posted under.</Form.Text>
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group className="mb-2">
            <Form.Label className="fs-13">Payment Method</Form.Label>
            <Form.Select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="BANK">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
              <option value="CASH">Cash</option>
            </Form.Select>
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group className="mb-2">
            <Form.Label className="fs-13">Reference No.</Form.Label>
            <Form.Control
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Cheque or transfer reference"
            />
          </Form.Group>
        </Col>

        {method !== 'CASH' && (
          <Col md={12}>
            <Form.Group className="mb-2">
              <Form.Label className="fs-13">
                Paid From
                {accountsLoading && <span className="spinner-border spinner-border-sm ms-2" />}
              </Form.Label>
              <Form.Select
                value={bankAccountId}
                onChange={(e) => setBankAccountId(e.target.value)}
                disabled={accountsLoading || accounts.length === 0}>
                <option value="">Company default payroll account</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.bank_name} · {account.account_number}
                    {account.is_default ? ' (default)' : ''}
                    {account.ledger_account_code ? ` → ${account.ledger_account_code}` : ''}
                  </option>
                ))}
              </Form.Select>
              <Form.Text muted>
                Which account the money leaves — this is what next month&apos;s bank
                reconciliation is done against.
              </Form.Text>
            </Form.Group>
          </Col>
        )}

        <Col md={12}>
          <Form.Group className="mb-2">
            <Form.Label className="fs-13">Remarks</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </Form.Group>
        </Col>
      </Row>

      {accountsError && (
        <Alert variant="warning" className="fs-12 mb-2 py-2">
          <IconifyIcon icon="bx:error-circle" className="me-1" />
          {accountsError}
        </Alert>
      )}

      <Alert variant="info" className="mb-0 fs-12 py-2">
        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
        This posts the accounting voucher first and records the disbursement only if it
        succeeds. Recovery from salary starts once it does — if the ledger refuses, nothing
        is changed and the reason is shown.
      </Alert>
    </AppModal>
  )
}

export default DisburseModal
