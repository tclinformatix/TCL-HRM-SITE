'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import ModalFooter from '@/components/ui/ModalFooter'
import { ipcApi, lookupApi } from '../../../../utils/constructionApi'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const n = (v) => Number(v) || 0

const PostReceiptModal = ({ show, onHide, companyId, ipc, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
    handleClearFilters,
  } = useDependencyDropdowns(
    (params) => lookupApi.bankAccounts(params.company_id, params.search),
    {
      company: {
        value: companyId || '',
        queryParamKey: 'company_id',
      },
      bank_account: {
        dependsOn: 'company',
        apiKey: 'bank_account',
        valueKey: 'id',
        labelKey: 'label',
      },
    },
    {
      syncUrl: false,
    }
  )

  useEffect(() => {
    if (show) {
      handleClearFilters()
      if (ipc) {
        setForm({
          amount: ipc.net_certified_amount,
          receipt_date: new Date().toISOString().slice(0, 10),
        })
      }
    }
  }, [show, ipc, handleClearFilters])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.bank_account || !form.receipt_date) {
      showToast('Bank account and receipt date are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await ipcApi.postReceipt(ipc.id, {
        bank_account: form.bank_account,
        receipt_date: form.receipt_date,
        amount: form.amount ? Number(form.amount) : null,
      })
      showToast('Receipt posted — IPC received.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to post receipt.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Post Client Receipt</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <GLPreviewPanel
            lines={[
              {
                account: 'Bank',
                debit: n(form.amount) 
              },
              {
                account: 'Accounts Receivable',
                credit: n(form.amount) 
              },
            ]}
            title="GL Preview — receipt"
            note="Creates a real Receipt (Dr Bank / Cr AR)."
          />
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>Bank Account <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={options.bank_account || []}
                fetchOptions={fetchers.bank_account}
                value={form.bank_account || ''}
                onChange={(e) => setForm((f) => ({
                  ...f,
                  bank_account: e.target.value
                }))}
                placeholder="Select bank account"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Amount</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                placeholder="0.000"
                value={form.amount || ''}
                onChange={(e) => setForm((f) => ({
                  ...f,
                  amount: e.target.value 
                }))}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Receipt Date <span className="text-danger">*</span></Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.receipt_date || ''}
                onChange={(e) => setForm((f) => ({
                  ...f,
                  receipt_date: e.target.value 
                }))}
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Post Receipt"
          submitVariant="success"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default PostReceiptModal
