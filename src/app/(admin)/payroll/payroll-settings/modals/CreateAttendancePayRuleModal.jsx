'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const MODE_PER_OCCURRENCE = 'PER_OCCURRENCE'
const MODE_THRESHOLD = 'THRESHOLD'

// `unrecorded` is a working day with no attendance record of any kind, which is not the
// same thing as a day somebody was recorded absent. It is the one status whose count can
// be a whole month at once — a period the attendance sync never covered has every working
// day in it — so setting it below full pay is a much larger decision than it looks, and
// the form says so rather than leaving it to be discovered on a payslip.
const STATUS_UNRECORDED = 'unrecorded'

const emptyForm = (companyId) => ({
  company: companyId || '',
  location: '',
  department: '',
  status: '',
  mode: MODE_PER_OCCURRENCE,
  pay_percentage: '100.00',
  occurrence_threshold: '1',
  penalty_days: '1.00',
  penalty_percentage: '100.00',
  effective_from: '',
  effective_to: '',
  is_active: true,
})

const CreateAttendancePayRuleModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  companyId = '',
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
  const [formData, setFormData] = useState(() => emptyForm(companyId))

  useEffect(() => {
    if (show) {
      setFormData(emptyForm(companyId))
    }
  }, [show, companyId])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const isThreshold = formData.mode === MODE_THRESHOLD

  // The plain-English reading of the numbers as they are typed. The whole point of
  // this form is that somebody can tell what a rule costs before it reaches a payslip,
  // and "50% paid" versus "50% deducted" is exactly the confusion that needs settling
  // at the point of entry rather than at the point of payment.
  const preview = useMemo(() => {
    // Nothing sensible to say before a status is picked - the sentence reads
    // "this status is paid in full", which is neither true nor false yet.
    const label = statusOptions.find((o) => o.value === formData.status)?.label
    if (!label) return null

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
  }, [formData, isThreshold, statusOptions])

  // Only warn once the rule would actually take money: at full pay it behaves exactly as
  // the bucket did before it was priceable, which is nothing to warn about.
  const unrecordedDeducts = useMemo(() => {
    if (formData.status !== STATUS_UNRECORDED) return false
    if (isThreshold) return Number(formData.penalty_percentage || 0) > 0
    return Number(formData.pay_percentage) < 100
  }, [formData, isThreshold])

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()

    if (!formData.company) {
      showToast('Company is required.', 'danger')
      return
    }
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
      if (formData.penalty_days === '' || Number(formData.penalty_days) < 0) {
        showToast('Penalty days cannot be negative.', 'danger')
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

    // Both modes' fields are always sent: the backend model keeps a value for each and
    // switching a rule's mode later must not read back a blank from the mode it was not
    // using at the time.
    onSubmit({
      company: Number(formData.company),
      location: formData.location ? Number(formData.location) : null,
      department: formData.department ? Number(formData.department) : null,
      status: formData.status,
      mode: formData.mode,
      pay_percentage: String(Number(formData.pay_percentage || 100).toFixed(2)),
      occurrence_threshold: Number(formData.occurrence_threshold || 1),
      penalty_days: String(Number(formData.penalty_days || 0).toFixed(2)),
      penalty_percentage: String(Number(formData.penalty_percentage || 0).toFixed(2)),
      effective_from: formData.effective_from,
      effective_to: formData.effective_to || null,
      is_active: formData.is_active,
    })
  }

  const isFormValid = formData.company && formData.status && formData.effective_from

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Create Attendance Pay Rule"
      size="lg"
      onSubmit={handleSubmit}
      submitLabel="Create Rule"
      submitting={submitting}
      submitDisabled={!isFormValid || submitting}>
      <Row className="g-3">
        {companies.length > 0 && (
          <Col md={12}>
            <CompanyFilter
              options={companies}
              value={formData.company}
              onChange={(e) => handleChange('company', e.target.value)}
              disabled={!!companyId}
              valueKey="id"
              labelKey={(c) => c.name || c.company_name}
            />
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
                placeholder="e.g. 50.00"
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
                  placeholder="e.g. 2"
                  required
                />
                <Form.Text className="text-muted fs-12">
                  Penalise once for every this many days.
                </Form.Text>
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
                  placeholder="e.g. 1.00"
                  required
                />
                <Form.Text className="text-muted fs-12">
                  Days of wage one penalty is worth.
                </Form.Text>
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
                  placeholder="e.g. 50.00"
                  required
                />
                <Form.Text className="text-muted fs-12">
                  How much of those days is actually deducted.
                </Form.Text>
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
              Matched against the pay period&apos;s start date, so closed periods keep the
              rule they were calculated with.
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
              id="attendance_rule_is_active_create"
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

export default CreateAttendancePayRuleModal
