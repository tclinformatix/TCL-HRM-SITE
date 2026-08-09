'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import { showToast } from '@/utils/toast'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { raBillApi } from '../../../../utils/constructionApi'

const n = (v) => Number(v) || 0

const PayRaModal = ({ show, onHide, companyId, ra, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
  } = useDependencyDropdowns(raBillApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    bank_account: {
      dependsOn: 'company',
      apiKey: 'bank_account',
      value: form.bank_account || '',
      valueKey: 'id',
      labelKey: (b) => `${b.account_number} — ${b.account_name}`,
    },
    ap_account: {
      dependsOn: 'company',
      apiKey: 'account',
      value: form.ap_account || '',
      valueKey: 'id',
      labelKey: (a) => `${a.code} — ${a.name}`,
    },
    currency: {
      dependsOn: 'company',
      apiKey: 'currency',
      value: form.currency || '',
      valueKey: 'id',
      labelKey: (c) => `${c.code} (${c.symbol})`,
    },
    cost_center: {
      dependsOn: 'company',
      apiKey: 'cost_center',
      value: form.cost_center || '',
      valueKey: 'id',
      labelKey: 'cost_center_name',
    },
    payment_method: {
      apiKey: 'static',
      responseKey: 'payment_method',
      value: form.payment_method || 'EFT',
      valueKey: 'id',
      labelKey: 'name',
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show && ra) {
      setForm({
        amount: ra.net_payable_amount,
        payment_date: new Date().toISOString().slice(0, 10),
        payment_method: 'EFT',
        bank_account: '',
        ap_account: '',
        currency: '',
        cost_center: '',
        narration: '',
      })
    }
  }, [show, ra])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v
  }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.bank_account || !form.payment_date) {
      showToast('Bank account and payment date are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await raBillApi.pay(ra.id, {
        bank_account: form.bank_account,
        payment_date: form.payment_date,
        amount: form.amount ? Number(form.amount) : null,
        ap_account: form.ap_account || null,
        payment_method: form.payment_method || 'EFT',
        currency: form.currency || null,
        cost_center: form.cost_center || null,
        narration: form.narration || null,
      })
      showToast('Payment posted — RA bill paid successfully.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to pay.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Pay Subcontractor RA Bill</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <GLPreviewPanel
            lines={[
              {
                account: 'Accounts Payable',
                debit: n(form.amount),
              },
              {
                account: 'Bank / Cash',
                credit: n(form.amount),
              },
            ]}
            title="GL Preview — payment"
            note="Creates a real payment ledger entry (Dr AP / Cr Cash or Bank Account)."
          />
          <Row className="g-3 mt-1">
            <Col md={6}>
              <Form.Label>Bank Account <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={options.bank_account || []}
                fetchOptions={fetchers.bank_account}
                value={form.bank_account || ''}
                onChange={(e) => set('bank_account', e.target.value)}
                placeholder="Select bank account"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>AP Control Account (override)</Form.Label>
              <UniversalSearchableDropdown
                options={options.ap_account || []}
                fetchOptions={fetchers.ap_account}
                value={form.ap_account || ''}
                onChange={(e) => set('ap_account', e.target.value)}
                placeholder="Defaults to company config AP"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Payment Method</Form.Label>
              <UniversalSearchableDropdown
                options={options.payment_method || []}
                fetchOptions={fetchers.payment_method}
                value={form.payment_method || ''}
                onChange={(e) => set('payment_method', e.target.value)}
                placeholder="Select payment method"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Currency</Form.Label>
              <UniversalSearchableDropdown
                options={options.currency || []}
                fetchOptions={fetchers.currency}
                value={form.currency || ''}
                onChange={(e) => set('currency', e.target.value)}
                placeholder="Select currency"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Cost Center (override)</Form.Label>
              <UniversalSearchableDropdown
                options={options.cost_center || []}
                fetchOptions={fetchers.cost_center}
                value={form.cost_center || ''}
                onChange={(e) => set('cost_center', e.target.value)}
                placeholder="Defaults to package's cost center"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Amount <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                placeholder="0.000"
                value={form.amount || ''}
                onChange={(e) => set('amount', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Payment Date <span className="text-danger">*</span></Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.payment_date || ''}
                onChange={(e) => set('payment_date', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Narration</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                placeholder="Payment description..."
                value={form.narration || ''}
                onChange={(e) => set('narration', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Pay"
          submitting={submitting}
          submitVariant="success"
        />
      </Form>
    </Modal>
  )
}

export default PayRaModal
