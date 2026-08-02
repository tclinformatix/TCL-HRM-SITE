'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { manualTaxApi } from '../utils/manualTaxApi'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const CreateManualTaxModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  companyId = '',
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    company: '',
    employee: '',
    amount: '',
  })

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
  } = useDependencyDropdowns(
    manualTaxApi.getUtils,
    {
      company: { value: formData.company, queryParamKey: 'company_id' },
      employee: {
        dependsOn: 'company',
        apiKey: 'employee',
        queryParamKey: 'employee_id',
        responseKey: 'employees',
        searchParam: 'employee_search',
        pageParam: 'employees_page',
        label: 'Employee',
        valueKey: 'employee_id',
        labelKey: (emp) => `${emp.employee_id} - ${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ')}`,
      },
    },
    { syncUrl: false }
  )

  const employeeField = fields.find((f) => f.queryParamKey === 'employee_id')

  useEffect(() => {
    if (show) {
      handleClearFilters()
      setFormData({
        company: companyId || '',
        employee: '',
        amount: '',
      })
    }
  }, [show, companyId, handleClearFilters])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()

    if (!formData.company) {
      showToast('Company is required.', 'danger')
      return
    }
    if (!formData.employee) {
      showToast('Employee is required.', 'danger')
      return
    }
    if (formData.amount === '' || isNaN(Number(formData.amount)) || Number(formData.amount) <= 0) {
      showToast('Valid positive Amount is required.', 'danger')
      return
    }

    const payload = {
      company: Number(formData.company),
      employee: formData.employee,
      amount: Number(formData.amount),
    }

    onSubmit(payload)
  }

  const isFormValid =
    formData.company &&
    formData.employee &&
    formData.amount !== ''

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Add Manual Tax"
      size="md"
      onSubmit={handleSubmit}
      submitLabel="Add Manual Tax"
      submitting={submitting}
      submitDisabled={!isFormValid || submitting}>
      <Row className="g-3">
        {companies.length > 0 && (
          <Col md={12}>
            <CompanyFilter
              options={companies}
              value={formData.company}
              onChange={(e) => {
                handleChange('company', e.target.value)
                handleChange('employee', '')
              }}
              disabled={!!companyId}
              valueKey="id"
              labelKey={(c) => c.name || c.company_name}
            />
          </Col>
        )}

        <Col md={12}>
          <Form.Group>
            <Form.Label className="d-flex align-items-center gap-2">
              Employee <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={employeeField?.options || []}
              fetchOptions={employeeField?.fetchOptions}
              value={formData.employee}
              onChange={(e) => {
                handleChange('employee', e.target.value)
                handleFilterChange('employee_id', e.target.value)
              }}
              placeholder="Select Employee"
              showIcon={false}
              isClearable={false}
              disabled={!formData.company}
              name="employee"
              hasMore={employeeField?.hasMore}
              nextUrl={employeeField?.nextUrl}
            />
          </Form.Group>
        </Col>

        <Col md={12}>
          <Form.Group>
            <Form.Label>
              Tax Amount <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              min="0"
              value={formData.amount}
              onChange={(e) => handleChange('amount', e.target.value)}
              placeholder="0.00"
              required
            />
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  )
}

export default CreateManualTaxModal
