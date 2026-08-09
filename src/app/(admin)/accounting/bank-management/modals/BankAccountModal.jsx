'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useEffect, useCallback } from 'react'
import { Modal, Form, Row, Col, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AssetAccountPicker from '../components/AssetAccountPicker'
import QuickAccountForm from '../components/QuickAccountForm'
import { bankApi } from '../utils/bankApi'
import { toArray, ACCOUNT_TYPE_OPTIONS } from '../utils/helper'

const EMPTY = {
  bank: '',
branch: '',
branch_name: '',
account_number: '',
account_name: '',
  iban: '',
account_type: 'current_account',
currency: '',
  address: '',
city: '',
zip_code: '',
opening_date: '',
}

/**
 * Create / edit a Bank Account.
 * - `tagged_ledger_account` is REQUIRED and must be an ASSET account (enforced
 *   server-side) → uses AssetAccountPicker.
 * - banks + currencies are loaded for the selected company; branches load per bank.
 */
const BankAccountModal = ({ show, mode = 'create', account, companyId, onHide, onSave, submitting, error, showAlert }) => {
  const [form, setForm] = useState(EMPTY)
  const [tagged, setTagged] = useState(null) // { id, code, name }
  const [banks, setBanks] = useState([])
  const [branches, setBranches] = useState([])
  const [currencies, setCurrencies] = useState([])
  const [creating, setCreating] = useState(false) // inline "new ledger account" form

  // Load banks + currencies for the company when the modal opens.
  useEffect(() => {
    if (!show || !companyId) return
    ;(async () => {
      try {
        const [utilsRes, curRes] = await Promise.all([
          bankApi.getBankAccountUtils(companyId),
          bankApi.getCompanyCurrencies(companyId),
        ])
        setBanks(toArray(utilsRes?.banks))
        setCurrencies(toArray(curRes?.company_currency))
      } catch (err) {
        showAlert?.(err.message || 'Failed to load form data', 'danger')
      }
    })()
  }, [show, companyId, showAlert])

  // Prefill on open.
  useEffect(() => {
    if (!show) return
    setCreating(false)
    if (mode === 'edit' && account) {
      setForm({
        bank: account.bank || '',
branch: account.branch || '',
branch_name: account.branch_name || '',
        account_number: account.account_number || '',
account_name: account.account_name || '',
        iban: account.iban || '',
account_type: account.account_type || 'current_account',
        currency: account.currency || '',
address: account.address || '',
city: account.city || '',
        zip_code: account.zip_code || '',
opening_date: account.opening_date || '',
      })
      setTagged(account.tagged_ledger_account ? { id: account.tagged_ledger_account, code: account.tagged_account_code || '', name: account.tagged_account_name || ''} : null)
    } else {
      setForm(EMPTY)
      setTagged(null)
    }
  }, [show, mode, account])

  const loadBranches = useCallback(async (bankId) => {
    if (!bankId) {
      setBranches([])
      return
    }
    try {
      setBranches(toArray(await bankApi.branches.fetchByBank(bankId)))
    } catch {
      setBranches([])
    }
  }, [])

  useEffect(() => {
    loadBranches(form.bank)
  }, [form.bank, loadBranches])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  // Picking a registered branch derives (and locks) the branch name from it;
  // clearing it lets the user type a free-text branch name again.
  const handleBranchSelect = (branchId) => {
    const br = branches.find((b) => String(b.id) === String(branchId))
    setForm((f) => ({ ...f, branch: branchId, branch_name: branchId ? (br?.branch_name || '') : f.branch_name }))
  }

  const submit = (e) => {
    e.preventDefault()
    const payload = { ...form, tagged_ledger_account: tagged?.id || null }
    if (!payload.branch) delete payload.branch
    if (!payload.currency) delete payload.currency
    if (!payload.opening_date) delete payload.opening_date
    onSave(payload)
  }

  // Branch name is required only when no registered branch is picked.
  const isValid = form.bank && (form.branch || form.branch_name) && form.account_number && form.account_type && tagged?.id && form.address && form.city && form.zip_code

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Form onSubmit={submit}>
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center gap-2 fs-5">
            <IconifyIcon icon="solar:card-2-broken" /> {mode === 'edit' ? 'Edit Bank Account' : 'Add Bank Account'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger" className="py-2">{error}</Alert>}
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Bank <span className="text-danger">*</span></Form.Label>
              <Form.Select value={form.bank} onChange={(e) => { set('bank', e.target.value); set('branch', '') }} required>
                <option value="">Select bank…</option>
                {banks.map((b) => <option key={b.id} value={b.id}>{b.name}{b.short_name ? ` (${b.short_name})` : ''}</option>)}
              </Form.Select>
            </Col>
            <Col md={6}>
              <Form.Label>Branch (registered)</Form.Label>
              <Form.Select value={form.branch} onChange={(e) => handleBranchSelect(e.target.value)} disabled={!form.bank}>
                <option value="">— None —</option>
                {branches.map((br) => <option key={br.id} value={br.id}>{br.branch_name}{br.branch_code ? ` (${br.branch_code})` : ''}{br.bank_routing ? ` · Routing ${br.bank_routing}` : ''}</option>)}
              </Form.Select>
            </Col>
            <Col md={6}>
              <Form.Label>
                Branch Name {!form.branch && <span className="text-danger">*</span>}
              </Form.Label>
              <Form.Control
                value={form.branch_name}
                onChange={(e) => set('branch_name', e.target.value)}
                required={!form.branch}
                readOnly={!!form.branch}
                maxLength={100}
                placeholder={form.branch ? 'Auto-filled from the selected branch' : 'Enter branch name'}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Account Number <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.account_number} onChange={(e) => set('account_number', e.target.value)} required maxLength={35} />
            </Col>
            <Col md={6}>
              <Form.Label>Account Name</Form.Label>
              <Form.Control value={form.account_name} onChange={(e) => set('account_name', e.target.value)} maxLength={150} />
            </Col>
            <Col md={6}>
              <Form.Label>IBAN</Form.Label>
              <Form.Control value={form.iban} onChange={(e) => set('iban', e.target.value)} maxLength={40} />
            </Col>
            <Col md={6}>
              <Form.Label>Account Type <span className="text-danger">*</span></Form.Label>
              <Form.Select value={form.account_type} onChange={(e) => set('account_type', e.target.value)} required>
                {ACCOUNT_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Form.Select>
            </Col>
            <Col md={6}>
              <Form.Label>Currency</Form.Label>
              <Form.Select value={form.currency} onChange={(e) => set('currency', e.target.value)}>
                <option value="">— None —</option>
                {currencies.map((c) => <option key={c.id} value={c.id}>{c.code || c.currency_code || c.name}</option>)}
              </Form.Select>
            </Col>
            <Col md={12}>
              <AssetAccountPicker
                companyId={companyId}
                value={tagged}
                required
                onChange={setTagged}
                allowCreate={!creating}
                onRequestCreate={() => setCreating(true)}
              />
              {creating && (
                <QuickAccountForm
                  companyId={companyId}
                  showAlert={showAlert}
                  onCancel={() => setCreating(false)}
                  onCreated={(acc) => { setTagged(acc); setCreating(false) }}
                />
              )}
            </Col>
            <Col md={4}>
              <Form.Label>City <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.city} onChange={(e) => set('city', e.target.value)} required maxLength={50} />
            </Col>
            <Col md={4}>
              <Form.Label>Zip Code <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.zip_code} onChange={(e) => set('zip_code', e.target.value)} required maxLength={50} />
            </Col>
            <Col md={4}>
              <Form.Label>Opening Date</Form.Label>
              <UniversalDatePicker type="date" value={form.opening_date} onChange={(e) => set('opening_date', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Address <span className="text-danger">*</span></Form.Label>
              <Form.Control as="textarea" rows={2} value={form.address} onChange={(e) => set('address', e.target.value)} required />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting} className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" /> Cancel
          </AppButton>
          <AppButton type="submit" variant="primary" disabled={submitting || !isValid} className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:diskette-broken" className="fs-16" /> {submitting ? 'Saving…' : mode === 'edit' ? 'Save Changes' : 'Create Account'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default BankAccountModal
