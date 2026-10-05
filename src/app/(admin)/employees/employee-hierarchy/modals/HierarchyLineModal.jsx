'use client'

import { useEffect, useState } from 'react'
import { Alert } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HierarchyLineForm from './HierarchyLineForm'

const EMPTY = {
  employee: '',
  manager: '',
  hierarchy_level: 1,
  is_primary: false,
  is_active: true,
  effective_from: '',
}

/**
 * Create or edit one reporting line.
 *
 * One modal for both: `record` decides which. The server owns validation --
 * cycles, duplicate levels and cross-company managers are all rejected there
 * with a readable message, and this surfaces it rather than reimplementing the
 * rules client-side where they would drift.
 */
const HierarchyLineModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  apiError = null,
  employeeField,
  managerField,
}) => {
  const [formData, setFormData] = useState(EMPTY)
  const [errors, setErrors] = useState({})

  const isEdit = Boolean(record?.id)

  useEffect(() => {
    if (!show) return
    setErrors({})
    setFormData(record ? {
      employee: record.employee || '',
      manager: record.manager || '',
      hierarchy_level: record.hierarchy_level ?? 1,
      is_primary: !!record.is_primary,
      is_active: record.is_active !== false,
      effective_from: record.effective_from || '',
    } : EMPTY)
  }, [show, record])

  const validate = () => {
    const next = {}
    if (!formData.employee) next.employee = 'Select an employee.'
    if (!formData.hierarchy_level || Number(formData.hierarchy_level) < 1) {
      next.hierarchy_level = 'Hierarchy level must be at least 1.'
    }
    if (formData.manager && formData.manager === formData.employee) {
      next.manager = 'An employee cannot report to themselves.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    onSubmit({
      employee: formData.employee,
      manager: formData.manager || null,
      hierarchy_level: Number(formData.hierarchy_level),
      is_primary: !!formData.is_primary,
      is_active: !!formData.is_active,
      effective_from: formData.effective_from || null,
    })
  }

  return (
    <AppModal
      guideId="employee-hierarchy.line"
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Reporting Line' : 'Add Reporting Line'}
      size="lg"
      onSubmit={handleSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submitting={submitting}
      submitIcon={isEdit ? 'solar:diskette-broken' : 'solar:add-circle-broken'}
    >
      {apiError && (
        <Alert variant="danger" className="d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="flex-shrink-0 mt-1" />
          <span>{apiError}</span>
        </Alert>
      )}

      <HierarchyLineForm
        formData={formData}
        onChange={setFormData}
        errors={errors}
        employeeOptions={employeeField?.options || []}
        managerOptions={managerField?.options || []}
        employeeField={employeeField}
        managerField={managerField}
        lockEmployee={isEdit}
        record={record}
      />
    </AppModal>
  )
}

export default HierarchyLineModal
