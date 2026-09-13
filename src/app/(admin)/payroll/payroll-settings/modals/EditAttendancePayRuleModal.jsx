'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const MODE_PER_OCCURRENCE = 'PER_OCCURRENCE'
const MODE_THRESHOLD = 'THRESHOLD'

// See the note in CreateAttendancePayRuleModal: a working day with no attendance record is
// not a day somebody was marked absent, and this is the one status whose count can be a
// whole month at once.
const STATUS_UNRECORDED = 'unrecorded'

const EditAttendancePayRuleModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  statusOptions = [],
  modeOptions = [],
  locationOptions = [],
  locationLoading = false,
  onLocationSearch = null,
  departmentOptions = [],
  departmentLoading = false,
  onDepartmentSearch = null,
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    status: '',
    mode: MODE_PER_OCCURRENCE,
    pay_percentage: '100.00',
    occurrence_threshold: '1',
    penalty_days: '1.00',
    penalty_percentage: '100.00',
    location: '',
    department: '',
    effective_from: '',
    effective_to: '',
    is_active: true,
  })

  useEffect(() => {
    if (show && record) {
      setFormData({
        status: record.status || '',
        mode: record.mode || MODE_PER_OCCURRENCE,
        pay_percentage: record.pay_percentage ?? '100.00',
        occurrence_threshold: record.occurrence_threshold ?? 1,
        penalty_days: record.penalty_days ?? '1.00',
        penalty_percentage: record.penalty_percentage ?? '100.00',
        location: record.location ?? '',
        department: record.department ?? '',
        effective_from: record.effective_from || '',
        effective_to: record.effective_to || '',
        is_active: record.is_active ?? true,
      })
    }
  }, [show, record])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const isThreshold = formData.mode === MODE_THRESHOLD

  // The company-wide late rule is the one place these settings overlap with the
  // General tab: the backend keeps `PayrollSettings.late_*` and this rule in step, in
  // both directions. Saying so here stops it reading as two pages disagreeing.
  const mirrorsPayrollSettings =
    record && record.status === 'late' && !record.location && !record.department

  const preview = useMemo(() => {
    const label =
      statusOptions.find((o) => o.value === formData.status)?.label ||
      record?.status_display ||
      'this status'

    if (isThreshold) {
      const every = Number(formData.occurrence_threshold || 0)
      const days = Number(formData.penalty_days || 0)
      const rate = Number(formData.penalty_percentage || 0)
      if (!every || !days || !rate) return null
      return `Every ${every} day(s) of ${label.toLowerCase()} deducts ${rate}% of ${days} day(s) of wage.`
    }

    const paid = Number(formData.pay_percentage)
    if (Number.isNaN(paid)) return null
    if (paid >= 100) return `${label} is paid in full — this rule costs the employee nothing.`
    return `Each day of ${label.toLowerCase()} is paid at ${paid}% of the daily wage (${(100 - paid).toFixed(2)}% deducted).`
  }, [formData, isThreshold, statusOptions, record])

  // Only warn once the rule would actually take money: at full pay it behaves exactly as
  // the bucket did before it was priceable, which is nothing to warn about.
  const unrecordedDeducts = useMemo(() => {
    if (formData.status !== STATUS_UNRECORDED) return false
    if (isThreshold) return Number(formData.penalty_percentage || 0) > 0
    return Number(formData.pay_percentage) < 100
  }, [formData, isThreshold])

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (!record?.id) return

    if (!formData.status) {
      showToast('Attendance status is required.', 'danger')
      return
    }
    if (!formData.effective_from) {
      showToast('Effective From date is required.', 'danger')
      return
    }
    if (formData.effective_to && formData.effective_from > formData.effective_to) {
      showToast('Effective From date must be on or before Effective To date.', 'danger')
      return
    }
    if (isThreshold) {
      if (!formData.occurrence_threshold || Number(formData.occurrence_threshold) < 1) {
        showToast('Threshold must be at least 1 day.', 'danger')
        return
      }
      const rate = Number(formData.penalty_percentage)
      if (Number.isNaN(rate) || rate < 0 || rate > 100) {
        showToast('Penalty percentage must be between 0 and 100.', 'danger')
        return
      }
    } else {
      const paid = Number(formData.pay_percentage)
      if (Number.isNaN(paid) || paid < 0 || paid > 100) {
        showToast('Paid percentage must be between 0 and 100.', 'danger')
        return
      }
    }

    onSubmit(record.id, {
      status: formData.status,
      mode: formData.mode,
      pay_percentage: String(Number(formData.pay_percentage || 100).toFixed(2)),
      occurrence_threshold: Number(formData.occurrence_threshold || 1),
      penalty_days: String(Number(formData.penalty_days || 0).toFixed(2)),
      penalty_percentage: String(Number(formData.penalty_percentage || 0).toFixed(2)),
      location: formData.location ? Number(formData.location) : null,
      department: formData.department ? Number(formData.department) : null,
      effective_from: formData.effective_from,
      effective_to: formData.effective_to || null,
      is_active: formData.is_active,
    })
  }

  const isFormValid = formData.status && formData.effective_from

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Edit Attendance Pay Rule"
      size="lg"
      onSubmit={handleSubmit}
      submitLabel="Update Rule"
      submitting={submitting}
      submitDisabled={!isFormValid || submitting}>
      <Row className="g-3">
        {mirrorsPayrollSettings && (
          <Col md={12}>
            <InfoAlert className="mb-0" variant="warning" icon="solar:link-broken" alignStart>
              This is the company-wide late rule. Saving it also updates the late penalty
              fields on the <strong>General</strong> tab, and editing those there updates
              this rule — they are two views of the same setting.
            </InfoAlert>
          </Col>
        )}

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Attendance Status <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={statusOptions}
              value={formData.status}
              onChange={(e) => handleChange('status', e.target.value)}
              placeholder="Select Status"
              showIcon={false}
              isClearable={false}
              name="status"
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Rule Type <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={modeOptions}
              value={formData.mode}
              onChange={(e) => handleChange('mode', e.target.value)}
              placeholder="Select Rule Type"
              showIcon={false}
              isClearable={false}
              name="mode"
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Location <span className="text-muted">(Leave empty for all locations)</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={locationOptions}
              value={formData.location}
              onChange={(e) => handleChange('location', e.target.value)}
              loading={locationLoading}
              serverSearch={!!onLocationSearch}
              onSearchChange={onLocationSearch || undefined}
              placeholder="All Locations"
              showIcon={false}
              isClearable={true}
              name="location"
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Department <span className="text-muted">(Leave empty for all departments)</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={departmentOptions}
              value={formData.department}
              onChange={(e) => handleChange('department', e.target.value)}
              loading={departmentLoading}
              serverSearch={!!onDepartmentSearch}
              onSearchChange={onDepartmentSearch || undefined}
              placeholder="All Departments"
              showIcon={false}
              isClearable={true}
              name="department"
            />
          </Form.Group>
        </Col>

        {!isThreshold && (
          <Col md={6}>
            <Form.Group>
              <Form.Label>
                Paid Percentage (%) <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={formData.pay_percentage}
                onChange={(e) => handleChange('pay_percentage', e.target.value)}
                required
              />
              <Form.Text className="text-muted fs-12">
                How much of the daily wage the employee still earns. 100 costs nothing; 0
                deducts the whole day.
              </Form.Text>
            </Form.Group>
          </Col>
        )}

        {isThreshold && (
          <>
            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  Every N Days <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="1"
                  min="1"
                  value={formData.occurrence_threshold}
                  onChange={(e) => handleChange('occurrence_threshold', e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  Penalty Days <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.penalty_days}
                  onChange={(e) => handleChange('penalty_days', e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  Penalty Percentage (%) <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={formData.penalty_percentage}
                  onChange={(e) => handleChange('penalty_percentage', e.target.value)}
                  required
                />
              </Form.Group>
            </Col>
          </>
        )}

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Effective From <span className="text-danger">*</span>
            </Form.Label>
            <UniversalDatePicker
              type="date"
              value={formData.effective_from}
              onChange={(e) => handleChange('effective_from', e.target.value)}
              required
            />
            <Form.Text className="text-muted fs-12">
              Moving this earlier can change pay periods that have already been
              calculated. Recalculate any affected run afterwards.
            </Form.Text>
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Effective To <span className="text-muted">(Leave empty for open-ended)</span>
            </Form.Label>
            <UniversalDatePicker
              type="date"
              value={formData.effective_to}
              onChange={(e) => handleChange('effective_to', e.target.value)}
            />
          </Form.Group>
        </Col>

        <Col md={12}>
          <Form.Group className="mb-0">
            <Form.Check
              type="checkbox"
              id="attendance_rule_is_active_edit"
              label="Is Active"
              checked={formData.is_active}
              onChange={(e) => handleChange('is_active', e.target.checked)}
            />
          </Form.Group>
        </Col>

        {preview && (
          <Col md={12}>
            <InfoAlert className="mb-0" icon="solar:calculator-broken">
              {preview}
            </InfoAlert>
          </Col>
        )}

        {unrecordedDeducts && (
          <Col md={12}>
            <InfoAlert className="mb-0" variant="warning" icon="solar:danger-triangle-broken" alignStart>
              <strong>Unrecorded days have no attendance record at all</strong> — they are not
              days somebody was marked absent. Below full pay, every working day the
              attendance sync has not covered is deducted, so a pay period with no attendance
              imported yet can deduct a whole month&apos;s salary. Recording the attendance
              clears those days and the deduction with them.
            </InfoAlert>
          </Col>
        )}
      </Row>
    </AppModal>
  )
}

export default EditAttendancePayRuleModal
