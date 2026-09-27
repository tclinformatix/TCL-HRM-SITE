'use client'

import { useEffect, useState } from 'react'
import { Alert, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'
import { showToast } from '@/utils/toast'
import { payrollDisbursementApi } from '../utils/payrollDisbursementApi'

/**
 * Put one or more salaries on hold.
 *
 * The salary is still calculated and owed; it simply cannot be paid — by this page, a bank
 * advice or an early-collection request — until the hold is released. A reason is required
 * because the release, often weeks later and by someone else, needs to know what it is
 * releasing.
 */
const HoldSalaryModal = ({ show, onHide, runId, rows = [], onHeld }) => {
  const [categories, setCategories] = useState([])
  const [category, setCategory] = useState('CLEARANCE_PENDING')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setCategory('CLEARANCE_PENDING')
    setReason('')
    if (categories.length === 0) {
      payrollDisbursementApi.holdCategories()
        .then((data) => setCategories(Array.isArray(data) ? data : []))
        .catch(() => setCategories([]))
    }
  }, [show, categories.length])

  const total = rows.reduce((sum, row) => sum + (parseFloat(row.outstanding) || 0), 0)

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (!reason.trim() || rows.length === 0) return
    setSubmitting(true)
    try {
      const result = await payrollDisbursementApi.hold(runId, {
        employee_ids: rows.map((row) => row.employee_id),
        category,
        reason: reason.trim(),
      })
      showToast(result?.message || 'Salary put on hold.', 'success')
      onHeld?.()
      onHide()
    } catch (err) {
      showToast(err.message || 'Could not hold the salary.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Hold Salary"
      onSubmit={handleSubmit}
      submitLabel={submitting ? 'Holding…' : `Hold ${rows.length} salar${rows.length === 1 ? 'y' : 'ies'}`}
      submitVariant="danger"
      submitting={submitting}
      submitDisabled={submitting || !reason.trim() || rows.length === 0}
    >
      <Alert variant="warning" className="fs-12 py-2">
        <IconifyIcon icon="solar:hand-stars-broken" className="me-1" />
        {formatCurrency(total)} will not be payable until the hold is released. The salary
        stays calculated and owed.
      </Alert>

      <div className="border rounded mb-3 overflow-auto" style={{ maxHeight: 160 }}>
        {rows.map((row) => (
          <div key={row.employee_id} className="d-flex justify-content-between px-3 py-2 border-bottom fs-13">
            <span>
              <span className="font-monospace fw-semibold">{row.employee_id}</span>
              <span className="text-muted ms-2">{row.employee_full_name}</span>
            </span>
            <span className="font-monospace">{formatCurrency(row.outstanding)}</span>
          </div>
        ))}
      </div>

      <UniversalSearchableDropdown
        label="Why"
        name="hold_category"
        value={category}
        options={categories}
        onChange={(e) => setCategory(e.target.value)}
        showIcon={false}
        disabled={submitting}
      />
      <Form.Group className="mt-3">
        <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
        <Form.Control
          as="textarea"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="What must happen before this salary can be paid?"
          disabled={submitting}
        />
        <Form.Text muted>Shown to whoever releases the hold, and kept in the audit trail.</Form.Text>
      </Form.Group>
    </AppModal>
  )
}

export default HoldSalaryModal
