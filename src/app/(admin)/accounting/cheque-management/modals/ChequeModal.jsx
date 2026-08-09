
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { chequeApi } from '../utils/chequeApi'
import { toArray, flattenAccounts } from '../utils/helper'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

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

  const bankAccountOpts = useOpt(bankAccounts, 'id', (a) => `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`)
  const bookOpts = useOpt(
    books,
    'id',
    (b) =>
      `${b.cheque_book_no}${b.cheque_book_name ? ` — ${b.cheque_book_name}` : ''}${b.available_count !== undefined && b.available_count !== null ? ` (${b.available_count} left)` : ''}`,
  )
  const leafOpts = useOpt(leaves, 'cheque_page_number', (l) => `${l.cheque_page_number} (#${l.numeric_number})`)
  const accountOpts = useOpt(lookups.accounts, 'id', (a) => `${a.code ? `${a.code} — ` : ''}${a.name}`)
  const journalOpts = useOpt(lookups.journals, 'id', (j) => `${j.code ? `${j.code} — ` : ''}${j.name}`)
  const costCenterOpts = useOpt(lookups.costCenters, 'id', 'cost_center_name')
  const projectOpts = useOpt(
    lookups.projects,
    (p) => p.project_code || p.id,
    (p) => p.project_name || p.name || p.project_code || p.id,
  )
  const subsidiaryOpts = useOpt(lookups.subsidiaries, 'id', (s) => s.display_name || s.code || s.id)

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon={issued ? 'solar:arrow-right-up-broken' : 'solar:arrow-left-down-broken'} className="me-2" />
          {isEdit ? 'Edit' : 'New'} {issued ? 'Issued' : 'Received'} Cheque
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body style={{ minHeight: '220px' }}>
          {loadingLookups && isFirstLoad ? (
            <div className="d-flex flex-column align-items-center justify-content-center py-5">
              <Spinner animation="border" variant="primary" className="mb-2" />
              <span className="text-muted small">Loading form data…</span>
            </div>
          ) : (
            <>
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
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
                      placeholder="Select bank account..."
                      showIcon={false}
                      isInvalid={!!errors.bank_account}
                    />
                    {errors.bank_account && <div className="text-danger small mt-1">{errors.bank_account}</div>}
                  </Form.Group>
                </Col>
                {issued && (
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <UniversalSearchableDropdown
                        label="Cheque Book"
                        required
                        options={bookOpts}
                        value={form.cheque_book}
                        onChange={(e) => {
                          const val = e.target.value
                          change('cheque_book', val)
                          if (!val) {
                            change('cheque_number', '')
                          }
                        }}
                        placeholder="Select cheque book..."
                        showIcon={false}
                        disabled={!form.bank_account}
                        loading={loadingLookups}
                        isInvalid={!!errors.cheque_book}
                      />
                      {errors.cheque_book && <div className="text-danger small mt-1">{errors.cheque_book}</div>}
                      <Form.Text className="text-muted">Picking a book auto-draws the next available leaf.</Form.Text>
                    </Form.Group>
                  </Col>
                )}
              </Row>

              <Row>
                <Col md={4}>
                  <Form.Group className="mb-3">
                    {issued ? (
                      <UniversalSearchableDropdown
                        label="Cheque Number"
                        required
                        options={leafOpts}
                        value={form.cheque_number}
                        onChange={(e) => change('cheque_number', e.target.value)}
                        placeholder="Select cheque leaf..."
                        showIcon={false}
                        isInvalid={!!errors.cheque_number}
                        disabled={!form.cheque_book || loadingLeaves}
                        loading={loadingLeaves}
                      />
                    ) : (
                      <>
                        <Form.Label>
                          Cheque Number <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="number"
                          value={form.cheque_number}
                          onChange={(e) => change('cheque_number', e.target.value)}
                          isInvalid={!!errors.cheque_number}
                          placeholder={!form.bank_account ? 'Select bank account first' : 'e.g., 000123'}
                          disabled={!form.bank_account}
                        />
                      </>
                    )}
                    {errors.cheque_number && <div className="text-danger small mt-1">{errors.cheque_number}</div>}
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group className="mb-3">
                    <Form.Label>
                      Amount <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.amount}
                      onChange={(e) => change('amount', e.target.value)}
                      isInvalid={!!errors.amount}
                    />
                    <Form.Control.Feedback type="invalid">{errors.amount}</Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group className="mb-3">
                    <Form.Label>{issued ? 'Payee Name' : 'Drawer Name'}</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={1}
                      value={issued ? form.payee_name : form.drawer_name}
                      onChange={(e) => change(issued ? 'payee_name' : 'drawer_name', e.target.value)}
                      placeholder={issued ? 'Pay to…' : 'Received from…'}
                    />
                  </Form.Group>
                </Col>
              </Row>

              <Row>
                <Col md={4}>
                  <Form.Group className="mb-3">
                    <Form.Label>
                      Cheque Date <span className="text-danger">*</span>
                    </Form.Label>
                    <UniversalDatePicker
                      type="date"
                      value={form.cheque_date}
                      onChange={(e) => change('cheque_date', e.target.value)}
                      isInvalid={!!errors.cheque_date}
                    />
                    <Form.Control.Feedback type="invalid">{errors.cheque_date}</Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group className="mb-3">
                    <Form.Label>{issued ? 'Issued Date' : 'Received Date'}</Form.Label>
                    <UniversalDatePicker
                      type="date"
                      value={form.received_or_issued_date}
                      onChange={(e) => change('received_or_issued_date', e.target.value)}
                    />
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group className="mb-3">
                    <Form.Label>Clearing Date</Form.Label>
                    <UniversalDatePicker type="date" value={form.clearing_date} onChange={(e) => change('clearing_date', e.target.value)} />
                  </Form.Group>
                </Col>
              </Row>

              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <UniversalSearchableDropdown
                      label="Account Head"
                      required
                      options={accountOpts}
                      value={form.account}
                      onChange={(e) => change('account', e.target.value)}
                      placeholder="Select GL account..."
                      showIcon={false}
                      isInvalid={!!errors.account}
                      loading={loadingLookups}
                    />
                    {errors.account && <div className="text-danger small mt-1">{errors.account}</div>}
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <UniversalSearchableDropdown
                      label="Journal"
                      required
                      options={journalOpts}
                      value={form.journal_type}
                      onChange={(e) => change('journal_type', e.target.value)}
                      placeholder="Select journal..."
                      showIcon={false}
                      isInvalid={!!errors.journal_type}
                      loading={loadingLookups}
                    />
                    {errors.journal_type && <div className="text-danger small mt-1">{errors.journal_type}</div>}
                  </Form.Group>
                </Col>
              </Row>

              <Row>
                <Col md={4}>
                  <Form.Group className="mb-3">
                    <UniversalSearchableDropdown
                      label="Cost Center"
                      required
                      options={costCenterOpts}
                      value={form.cost_center}
                      onChange={(e) => change('cost_center', e.target.value)}
                      placeholder="Select cost center..."
                      showIcon={false}
                      isInvalid={!!errors.cost_center}
                      loading={loadingLookups}
                    />
                    {errors.cost_center && <div className="text-danger small mt-1">{errors.cost_center}</div>}
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group className="mb-3">
                    <UniversalSearchableDropdown
                      label="Project"
                      required
                      options={projectOpts}
                      value={form.project}
                      onChange={(e) => change('project', e.target.value)}
                      placeholder="Select project..."
                      showIcon={false}
                      isInvalid={!!errors.project}
                      loading={loadingLookups}
                    />
                    {errors.project && <div className="text-danger small mt-1">{errors.project}</div>}
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group className="mb-3">
                    <UniversalSearchableDropdown
                      label="Subsidiary (subledger)"
                      options={subsidiaryOpts}
                      value={form.subsidiary_entity}
                      onChange={(e) => change('subsidiary_entity', e.target.value)}
                      placeholder="-- None --"
                      showIcon={false}
                      loading={loadingLookups}
                    />
                  </Form.Group>
                </Col>
              </Row>

              <Row className="align-items-center">
                <Col md={8}>
                  <Form.Group className="mb-3">
                    <Form.Label>Remarks</Form.Label>
                    <Form.Control as="textarea" rows={1} value={form.remarks} onChange={(e) => change('remarks', e.target.value)} />
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Check
                    type="switch"
                    id="cheque-pdc-switch"
                    className="mt-2"
                    label="Post-dated cheque (PDC)"
                    checked={form.is_post_dated}
                    onChange={(e) => change('is_post_dated', e.target.checked)}
                  />
                </Col>
              </Row>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting || loadingLookups}>
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" className="" />
                Saving…
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:check-circle-broken" className="" />
                {isEdit ? 'Update' : 'Create'}
              </>
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ChequeModal
