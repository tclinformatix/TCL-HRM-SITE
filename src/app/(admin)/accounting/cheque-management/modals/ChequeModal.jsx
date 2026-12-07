import { AppModal, IconifyIcon, UniversalDatePicker, UniversalSearchableDropdown, showToast } from '@/core'
import { useState, useEffect, useMemo } from 'react'
import { Form, Row, Col, Spinner } from 'react-bootstrap'



import { chequeApi } from '../utils/chequeApi'
import { toArray, flattenAccounts } from '../utils/helper'



const emptyForm = (bankAccount = '') => ({
  bank_account: bankAccount || '',
  cheque_book: '',
  cheque_number: '',
  account: '',
  journal_type: '',
  cost_center: '',
  project: '',
  subsidiary_entity: '',
  amount: '',
  cheque_date: '',
  received_or_issued_date: '',
  clearing_date: '',
  payee_name: '',
  drawer_name: '',
  is_post_dated: false,
  remarks: '',
})

/** Create or edit an issued (outgoing) / received (incoming) cheque. Pass `cheque`
 *  (full detail) to edit; editing is only allowed for unposted cheques. */
const ChequeModal = ({ show, direction, cheque = null, companyId, bankAccounts = [], defaultBankAccount = '', onHide, onSaved, showAlert }) => {
  const isEdit = !!cheque
  const issued = (cheque?.direction ?? direction) === 'ISSUED'

  const [form, setForm] = useState(() => emptyForm(defaultBankAccount))
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const [lookups, setLookups] = useState({ accounts: [], journals: [], costCenters: [], projects: [], subsidiaries: [] })
  const [books, setBooks] = useState([])
  const [loadingLookups, setLoadingLookups] = useState(false)
  const [isFirstLoad, setIsFirstLoad] = useState(false)
  const [leaves, setLeaves] = useState([])
  const [loadingLeaves, setLoadingLeaves] = useState(false)

  const change = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }))
    if (errors[field])
      setErrors((p) => {
        const n = { ...p }
        delete n[field]
        return n
      })
  }

  useEffect(() => {
    if (!show) {
      setIsFirstLoad(false)
      return
    }
    if (isEdit && cheque) {
      setForm({
        bank_account: cheque.bank_account || '',
        cheque_book: cheque.cheque_book || '',
        cheque_number: cheque.cheque_number || '',
        account: cheque.account || '',
        journal_type: cheque.journal_type || '',
        cost_center: cheque.cost_center || '',
        project: cheque.project || '',
        subsidiary_entity: cheque.subsidiary_entity || '',
        amount: cheque.amount ?? '',
        cheque_date: cheque.cheque_date || '',
        received_or_issued_date: cheque.received_or_issued_date || '',
        clearing_date: cheque.clearing_date || '',
        payee_name: cheque.payee_name || '',
        drawer_name: cheque.drawer_name || '',
        is_post_dated: cheque.is_post_dated ?? false,
        remarks: cheque.remarks || '',
      })
      setIsFirstLoad(!!cheque.bank_account)
    } else {
      setForm(emptyForm(defaultBankAccount || ''))
      setIsFirstLoad(!!defaultBankAccount)
    }
    setErrors({})
  }, [show, cheque, isEdit, defaultBankAccount])

  // Load all lookup data from cheque utils endpoint
  useEffect(() => {
    if (!show || !companyId || !form.bank_account) {
      setBooks([])
      setLookups({ accounts: [], journals: [], costCenters: [], projects: [], subsidiaries: [] })
      if (show) setIsFirstLoad(false)
      return
    }
    ;(async () => {
      try {
        setLoadingLookups(true)
        const res = await chequeApi.lookups.chequeUtils({
          company_id: companyId,
          create: true,
          bank_account_pk: form.bank_account,
          cheque_books: 'true',
          accounts: 'true',
          journals: 'true',
          cost_center: 'true',
          project: 'true',
          subsidiary: 'true',
        })
        setBooks(toArray(res?.cheque_books).filter((b) => !b.status || b.status === 'ACTIVE'))
        setLookups({
          accounts: flattenAccounts(res?.accounts).filter((a) => a.is_active !== false && !a.is_header),
          journals: toArray(res?.journals ?? res?.journal_types ?? res?.journal),
          costCenters: toArray(res?.cost_centers ?? res?.cost_center ?? res?.costCenters),
          projects: toArray(res?.projects ?? res?.project),
          subsidiaries: toArray(res?.subsidiary_entities ?? res?.subsidiary_entity ?? res?.subsidiaries),
        })
      } catch (e) {
        showToast(e.message || 'Failed to load lookup options', 'danger')
      } finally {
        setLoadingLookups(false)
        setIsFirstLoad(false)
      }
    })()
  }, [show, companyId, form.bank_account, isEdit])

  // Load cheque leaves when a cheque book is selected
  useEffect(() => {
    if (!show || !companyId || !form.bank_account || !form.cheque_book) {
      setLeaves([])
      return
    }
    ;(async () => {
      try {
        setLoadingLeaves(true)
        const res = await chequeApi.lookups.chequeUtils({
          company_id: companyId,
          create: true,
          bank_account_pk: form.bank_account,
          cheque_book_id: form.cheque_book,
          cheque_leafs: 'true',
        })
        const leafList = toArray(res?.cheque_leafs)
        setLeaves(leafList)

        if (leafList.length > 0) {
          const match = leafList.find((l) => l.cheque_page_number === form.cheque_number)
          if (!match) {
            change('cheque_number', leafList[0].cheque_page_number)
          }
        } else {
          change('cheque_number', '')
        }
      } catch (e) {
        showToast(e.message || 'Failed to load cheque leaves', 'danger')
      } finally {
        setLoadingLeaves(false)
      }
    })()
  }, [show, companyId, form.bank_account, form.cheque_book])

  const validate = () => {
    const e = {}
    if (!form.bank_account) e.bank_account = 'Required'
    if (issued && !form.cheque_book) e.cheque_book = 'Required'
    if (!form.account) e.account = 'Required'
    if (!form.journal_type) e.journal_type = 'Required'
    if (!form.cost_center) e.cost_center = 'Required'
    if (!form.project) e.project = 'Required'
    if (!form.cheque_number) e.cheque_number = 'Required'
    if (form.amount === '' || Number(form.amount) <= 0) e.amount = 'Enter a positive amount'
    if (!form.cheque_date) e.cheque_date = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    const payload = {
      company: companyId,
      bank_account: form.bank_account,
      cheque_book: form.cheque_book || null,
      cheque_number: form.cheque_number || undefined,
      account: form.account,
      journal_type: form.journal_type,
      cost_center: form.cost_center,
      project: form.project,
      subsidiary_entity: form.subsidiary_entity || null,
      amount: Number(form.amount),
      cheque_date: form.cheque_date,
      received_or_issued_date: form.received_or_issued_date || form.cheque_date,
      clearing_date: form.clearing_date || form.cheque_date,
      payee_name: issued ? form.payee_name : '',
      drawer_name: issued ? '' : form.drawer_name,
      is_post_dated: form.is_post_dated,
      remarks: form.remarks,
    }
    try {
      setSubmitting(true)
      if (isEdit) {
        await chequeApi.cheques.update(cheque.id, payload)
        showAlert?.('Cheque updated', 'success')
      } else if (issued) {
        await chequeApi.cheques.createIssued(payload)
        showAlert?.('Issued cheque created', 'success')
      } else {
        await chequeApi.cheques.createReceived(payload)
        showAlert?.('Received cheque created', 'success')
      }
      onSaved?.()
    } catch (e) {
      showToast(e.message || 'An error occurred', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const bankAccountOpts = useMemo(
    () =>
      (bankAccounts || []).map((a) => ({
        value: String(a.id),
        label: `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`,
      })),
    [bankAccounts]
  )
  const bookOpts = useMemo(
    () =>
      (books || []).map((b) => ({
        value: String(b.id),
        label: `${b.cheque_book_no}${b.cheque_book_name ? ` — ${b.cheque_book_name}` : ''}${
          b.available_count !== undefined && b.available_count !== null ? ` (${b.available_count} left)` : ''
        }`,
      })),
    [books]
  )
  const leafOpts = useMemo(
    () =>
      (leaves || []).map((l) => ({
        value: String(l.cheque_page_number),
        label: `${l.cheque_page_number} (#${l.numeric_number})`,
      })),
    [leaves]
  )
  const accountOpts = useMemo(
    () =>
      (lookups.accounts || []).map((a) => ({
        value: String(a.id),
        label: `${a.code ? `${a.code} — ` : ''}${a.name}`,
      })),
    [lookups.accounts]
  )
  const journalOpts = useMemo(
    () =>
      (lookups.journals || []).map((j) => ({
        value: String(j.id),
        label: `${j.code ? `${j.code} — ` : ''}${j.name}`,
      })),
    [lookups.journals]
  )
  const costCenterOpts = useMemo(
    () =>
      (lookups.costCenters || []).map((c) => ({
        value: String(c.id),
        label: c.cost_center_name,
      })),
    [lookups.costCenters]
  )
  const projectOpts = useMemo(
    () =>
      (lookups.projects || []).map((p) => ({
        value: String(p.project_code || p.id),
        label: p.project_name || p.name || p.project_code || p.id,
      })),
    [lookups.projects]
  )
  const subsidiaryOpts = useMemo(
    () =>
      (lookups.subsidiaries || []).map((s) => ({
        value: String(s.id),
        label: s.display_name || s.code || s.id,
      })),
    [lookups.subsidiaries]
  )

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="xl"
      title={
        <span className="d-flex align-items-center gap-2">
          <IconifyIcon icon={issued ? 'solar:arrow-right-up-broken' : 'solar:arrow-left-down-broken'} className={issued ? 'text-primary' : 'text-info'} />
          <span>{isEdit ? 'Edit' : 'New'} {issued ? 'Issued' : 'Received'} Cheque</span>
        </span>
      }
      onSubmit={submit}
      submitLabel={isEdit ? 'Update' : 'Create'}
      submitIcon={<IconifyIcon icon="solar:check-circle-broken" className="me-1" />}
      submitting={submitting}
      submitDisabled={submitting || loadingLookups}
      loading={loadingLookups && isFirstLoad}
      loadingMessage="Loading form data…"
      bodyClassName="px-4 py-3 custom-scrollbar"
      scrollable={true}
    >
      <div className="d-flex flex-column gap-4 py-2">
        {/* Section 1: Cheque Details */}
        <div className="mb-2">
          <div className="d-flex align-items-center gap-2 mb-3">
            <IconifyIcon icon="solar:card-broken" className="text-primary fs-18" />
            <span className="fw-semibold text-body fs-12 text-uppercase" style={{ letterSpacing: '0.5px' }}>
              Cheque & Payment Details
            </span>
          </div>
          <Row className="g-4 mb-4">
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Bank Account"
                required
                options={bankAccountOpts}
                value={form.bank_account}
                onChange={(e) => {
                  const val = e.target.value
                  setForm((p) => ({
                    ...p,
                    bank_account: val,
                    cheque_book: '',
                    cheque_number: '',
                  }))
                  if (errors.bank_account) {
                    setErrors((p) => {
                      const n = { ...p }
                      delete n.bank_account
                      return n
                    })
                  }
                }}
                placeholder="Select Bank Account..."
                showIcon={false}
                isInvalid={!!errors.bank_account}
              />
              {errors.bank_account && <div className="text-danger small mt-1">{errors.bank_account}</div>}
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Cheque Book"
                required={issued}
                options={bookOpts}
                value={form.cheque_book}
                onChange={(e) => {
                  const val = e.target.value
                  change('cheque_book', val)
                  setForm((p) => ({ ...p, cheque_number: '' }))
                }}
                placeholder="Select Cheque Book..."
                showIcon={false}
                disabled={!form.bank_account || isEdit}
                isInvalid={!!errors.cheque_book}
              />
              {errors.cheque_book && <div className="text-danger small mt-1">{errors.cheque_book}</div>}
            </Col>
          </Row>

          <Row className="g-4">
            <Col md={4}>
              {issued ? (
                <>
                  <UniversalSearchableDropdown
                    label="Cheque Number"
                    required
                    options={leafOpts}
                    value={form.cheque_number}
                    onChange={(e) => change('cheque_number', e.target.value)}
                    placeholder={loadingLeaves ? 'Loading cheque leaves…' : 'Select Cheque Leaf...'}
                    showIcon={false}
                    disabled={!form.cheque_book || loadingLeaves || isEdit}
                    isInvalid={!!errors.cheque_number}
                    loading={loadingLeaves}
                  />
                  {errors.cheque_number && <div className="text-danger small mt-1">{errors.cheque_number}</div>}
                </>
              ) : (
                <>
                  <Form.Label className="fs-12 fw-semibold text-body mb-1.5">
                    Cheque Number <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={form.cheque_number}
                    onChange={(e) => change('cheque_number', e.target.value)}
                    placeholder="Enter Cheque Number..."
                    isInvalid={!!errors.cheque_number}
                  />
                  {errors.cheque_number && <Form.Control.Feedback type="invalid">{errors.cheque_number}</Form.Control.Feedback>}
                </>
              )}
            </Col>
            <Col md={4}>
              <Form.Label className="fs-12 fw-semibold text-body mb-1.5">
                Amount <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min="0"
                value={form.amount}
                onChange={(e) => change('amount', e.target.value)}
                placeholder="0.00"
                isInvalid={!!errors.amount}
              />
              {errors.amount && <Form.Control.Feedback type="invalid">{errors.amount}</Form.Control.Feedback>}
            </Col>
            <Col md={4}>
              <Form.Label className="fs-12 fw-semibold text-body mb-1.5">
                {issued ? 'Payee Name' : 'Drawer / Payer Name'}
                {issued && <span className="text-danger"> *</span>}
              </Form.Label>
              <Form.Control
                type="text"
                value={issued ? form.payee_name : form.drawer_name}
                onChange={(e) => change(issued ? 'payee_name' : 'drawer_name', e.target.value)}
                placeholder={issued ? 'Pay To...' : 'Received From...'}
                isInvalid={!!(issued ? errors.payee_name : errors.drawer_name)}
              />
              {(issued ? errors.payee_name : errors.drawer_name) && (
                <Form.Control.Feedback type="invalid">
                  {issued ? errors.payee_name : errors.drawer_name}
                </Form.Control.Feedback>
              )}
            </Col>
          </Row>
        </div>

        {/* Section 2: Dates & Timeline */}
        <div className="mb-2">
          <div className="d-flex align-items-center gap-2 mb-3">
            <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-18" />
            <span className="fw-semibold text-body fs-12 text-uppercase" style={{ letterSpacing: '0.5px' }}>
              Dates & Clearing Timeline
            </span>
          </div>
          <Row className="g-4">
            <Col md={4}>
              <Form.Label className="fs-12 fw-semibold text-body mb-1.5">
                Cheque Date <span className="text-danger">*</span>
              </Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.cheque_date}
                onChange={(v) => change('cheque_date', v)}
                placeholder="dd/mm/yyyy"
                isInvalid={!!errors.cheque_date}
              />
              {errors.cheque_date && <div className="text-danger small mt-1">{errors.cheque_date}</div>}
            </Col>
            <Col md={4}>
              <Form.Label className="fs-12 fw-semibold text-body mb-1.5">
                {issued ? 'Issued Date' : 'Received Date'}
              </Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.received_or_issued_date}
                onChange={(v) => change('received_or_issued_date', v)}
                placeholder="dd/mm/yyyy"
              />
            </Col>
            <Col md={4}>
              <Form.Label className="fs-12 fw-semibold text-body mb-1.5">Clearing Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.clearing_date}
                onChange={(v) => change('clearing_date', v)}
                placeholder="dd/mm/yyyy"
              />
            </Col>
          </Row>
        </div>

        {/* Section 3: GL Accounts & Cost Allocation */}
        <div className="mb-2">
          <div className="d-flex align-items-center gap-2 mb-3">
            <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-primary fs-18" />
            <span className="fw-semibold text-body fs-12 text-uppercase" style={{ letterSpacing: '0.5px' }}>
              GL Accounts & Cost Allocation
            </span>
          </div>
          <Row className="g-4 mb-4">
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Account Head"
                required
                options={accountOpts}
                value={form.account}
                onChange={(e) => change('account', e.target.value)}
                placeholder="Select GL Account..."
                showIcon={false}
                isInvalid={!!errors.account}
                loading={loadingLookups}
              />
              {errors.account && <div className="text-danger small mt-1">{errors.account}</div>}
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Journal"
                required
                options={journalOpts}
                value={form.journal_type}
                onChange={(e) => change('journal_type', e.target.value)}
                placeholder="Select Journal..."
                showIcon={false}
                isInvalid={!!errors.journal_type}
                loading={loadingLookups}
              />
              {errors.journal_type && <div className="text-danger small mt-1">{errors.journal_type}</div>}
            </Col>
          </Row>

          <Row className="g-4">
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Cost Center"
                options={costCenterOpts}
                value={form.cost_center}
                onChange={(e) => change('cost_center', e.target.value)}
                placeholder="-- None --"
                showIcon={false}
                loading={loadingLookups}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Project"
                options={projectOpts}
                value={form.project}
                onChange={(e) => change('project', e.target.value)}
                placeholder="Select project..."
                showIcon={false}
                isInvalid={!!errors.project}
                loading={loadingLookups}
              />
              {errors.project && <div className="text-danger small mt-1">{errors.project}</div>}
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Subsidiary (subledger)"
                options={subsidiaryOpts}
                value={form.subsidiary_entity}
                onChange={(e) => change('subsidiary_entity', e.target.value)}
                placeholder="-- None --"
                showIcon={false}
                loading={loadingLookups}
              />
            </Col>
          </Row>
        </div>

        {/* Section 4: Remarks & Settings */}
        <div className="pt-2">
          <Row className="g-4 align-items-center">
            <Col md={7}>
              <Form.Label className="fs-12 fw-semibold text-body mb-1.5">Remarks</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.remarks}
                onChange={(e) => change('remarks', e.target.value)}
                placeholder="Optional notes or cheque reference details…"
              />
            </Col>
            <Col md={5}>
              <div className="pt-3 d-flex flex-column justify-content-center">
                <Form.Check
                  type="switch"
                  id="cheque-pdc-switch"
                  label={<span className="fw-semibold text-body fs-13">Post-dated cheque (PDC)</span>}
                  checked={form.is_post_dated}
                  onChange={(e) => change('is_post_dated', e.target.checked)}
                />
                <span className="text-muted fs-11 ms-4 ps-1 mt-0.5">
                  Hold in PDC register until clearance
                </span>
              </div>
            </Col>
          </Row>
        </div>
      </div>
    </AppModal>
  )
}

export default ChequeModal
