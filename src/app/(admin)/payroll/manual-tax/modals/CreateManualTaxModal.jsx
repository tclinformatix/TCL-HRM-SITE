'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Row, Col, Form, Spinner } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { manualTaxApi } from '../utils/manualTaxApi'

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

  const [employees, setEmployees] = useState([])
  const [loadingEmployees, setLoadingEmployees] = useState(false)

  useEffect(() => {
    if (show) {
      setFormData({
        company: companyId || '',
        employee: '',
        amount: '',
      })
      setEmployees([])
    }
  }, [show, companyId])

  useEffect(() => {
    if (!formData.company || !show) {
      setEmployees([])
      return
    }

    let active = true
    const fetchEmployees = async () => {
      setLoadingEmployees(true)
      try {
        let all = []
        let page = 1
        let hasNext = true
        while (hasNext && active) {
          const res = await manualTaxApi.getUtils({
            employee: 'true',
            company_id: formData.company,
            employees_page: page,
          })
          const employeesData = res?.employees
          if (employeesData && employeesData.results) {
            all = [...all, ...employeesData.results]
            hasNext = !!employeesData.next
            page++
          } else {
            hasNext = false
          }
        }
        if (active) {
          setEmployees(all)
        }
      } catch (err) {
        console.error('Failed to load employees:', err)
      } finally {
        if (active) {
          setLoadingEmployees(false)
        }
      }
    }

    fetchEmployees()
    return () => {
      active = false
    }
  }, [formData.company, show])

  const employeeOptions = useMemo(() => {
    return employees.map((emp) => ({
      value: emp.employee_id,
      label: `${emp.employee_id} - ${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ')}`,
    }))
  }, [employees])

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
    formData.amount !== '' &&
    !loadingEmployees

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
              {loadingEmployees && (
                <Spinner animation="border" size="sm" variant="primary" role="status" className="p-0 m-0" />
              )}
            </Form.Label>
            <UniversalSearchableDropdown
              options={employeeOptions}
              value={formData.employee}
              onChange={(e) => handleChange('employee', e.target.value)}
              placeholder={loadingEmployees ? 'Loading employees...' : 'Select Employee'}
              showIcon={false}
              isClearable={false}
              disabled={!formData.company || loadingEmployees}
              name="employee"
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
