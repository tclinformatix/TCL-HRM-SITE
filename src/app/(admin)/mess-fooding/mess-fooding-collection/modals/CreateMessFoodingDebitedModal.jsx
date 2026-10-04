'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { messFoodingDebitedApi } from '../utils/messFoodingCollectionApi'

const getTodayString = () => new Date().toISOString().split('T')[0]

const toEmployeeOption = (emp) => {
  if (!emp) return { value: '', label: '' }
  const fullName = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
    .filter(Boolean)
    .join(' ')
  const id = emp.employee_id || emp.id
  const dept = emp.employee_department__name ? ` - ${emp.employee_department__name}` : ''
  return {
    value: String(id),
    label: fullName ? `${fullName} (${id})${dept}` : String(id),
  }
}

const INITIAL_FORM = {
  company: '',
  mess_fooding_header: '',
  employee: '',
  date: getTodayString(),
  amount: '',
}

const CreateMessFoodingDebitedModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  preselectedCompany = '',
  submitting = false,
}) => {
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [validated, setValidated] = useState(false)
  const [headers, setHeaders] = useState([])
  const [headersLoading, setHeadersLoading] = useState(false)
  const [employees, setEmployees] = useState([])
  const [employeesLoading, setEmployeesLoading] = useState(false)
  const [employeesHasMore, setEmployeesHasMore] = useState(false)
  const [employeesNext, setEmployeesNext] = useState(null)

  useEffect(() => {
    if (show) {
      setFormData({
        company: preselectedCompany ? String(preselectedCompany) : '',
        mess_fooding_header: '',
        employee: '',
        date: getTodayString(),
        amount: '',
      })
      setValidated(false)
      setEmployees([])
      setEmployeesNext(null)
      setEmployeesHasMore(false)
    }
  }, [show, preselectedCompany])

  // Load Mess Fooding Headers and Employees (Page 1) for selected company
  useEffect(() => {
    let active = true
    const activeCompany = formData.company || preselectedCompany

    if (!show || !activeCompany) {
      setHeaders([])
      setEmployees([])
      setEmployeesNext(null)
      setEmployeesHasMore(false)
      return
    }

    const loadUtils = async () => {
      setHeadersLoading(true)
      setEmployeesLoading(true)
      try {
        const [headersRes, employeesRes] = await Promise.all([
          messFoodingDebitedApi.getUtils({
            mess_fooding_header: 'true',
            company_id: activeCompany,
          }),
          messFoodingDebitedApi.getUtils({
            employee: 'true',
            company_id: activeCompany,
          }),
        ])

        if (active) {
          const rawHeaders = Array.isArray(headersRes?.mess_fooding_header)
            ? headersRes.mess_fooding_header
            : headersRes?.mess_fooding_header?.results || []
          setHeaders(rawHeaders)

          const empData = employeesRes?.employees || employeesRes?.employee || {}
          const rawEmployees = Array.isArray(empData) ? empData : empData?.results || []
          setEmployees(rawEmployees.map(toEmployeeOption))
          setEmployeesNext(empData?.next || null)
          setEmployeesHasMore(Boolean(empData?.next || (empData?.count && empData.count > rawEmployees.length)))
        }
      } catch (err) {
        console.error('[CreateMessFoodingDebitedModal] Error loading utils:', err)
        if (active) {
          setHeaders([])
          setEmployees([])
          setEmployeesNext(null)
          setEmployeesHasMore(false)
        }
      } finally {
        if (active) {
          setHeadersLoading(false)
          setEmployeesLoading(false)
        }
      }
    }

    loadUtils()
    return () => {
      active = false
    }
  }, [show, formData.company, preselectedCompany])

  // Server-side search & pagination fetcher for employees
  const fetchEmployeeOptions = useCallback(
    async (search, page, nextUrl) => {
      const activeCompany = formData.company || preselectedCompany
      if (!activeCompany) return { results: [], next: null }

      const params = {
        employee: 'true',
        company_id: activeCompany,
      }

      if (nextUrl) {
        try {
          const urlObj = new URL(nextUrl, typeof window !== 'undefined' ? window.location.origin : undefined)
          urlObj.searchParams.forEach((val, k) => {
            params[k] = val
          })
        } catch {
          params.employees_page = page
        }
      } else if (page) {
        params.employees_page = page
      }

      if (search && search.trim()) {
        const query = search.trim()
        params.employees_search = query
        params.employee_search = query
        params.search = query
      }

      try {
        const res = await messFoodingDebitedApi.getUtils(params)
        const empData = res?.employees || res?.employee || {}
        const rawList = Array.isArray(empData) ? empData : empData?.results || []

        const formatted = rawList.map(toEmployeeOption)

        return {
          results: formatted,
          next: empData?.next || null,
        }
      } catch (err) {
        console.error('[CreateMessFoodingDebitedModal] fetchEmployeeOptions error:', err)
        return { results: [], next: null }
      }
    },
    [formData.company, preselectedCompany],
  )

  const handleChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'company') {
        next.mess_fooding_header = ''
        next.employee = ''
      }
      return next
    })
    if (field === 'company') {
      setEmployees([])
      setEmployeesNext(null)
      setEmployeesHasMore(false)
    }
  }

  const headerOptions = headers.map((item) => {
    const loc = item.mess_fooding__location__name || item.mess_fooding_location || ''
    const period = item.pay_period__period_name || item.pay_period_name || ''
    const status = item.status ? ` [${item.status}]` : ''
    const label = loc && period ? `${loc} - ${period}${status}` : loc || period || `Header #${item.id || item.pk}`
    return {
      value: String(item.id || item.pk),
      label,
    }
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    setValidated(true)

    if (
      !formData.company ||
      !formData.mess_fooding_header ||
      !formData.employee ||
      !formData.date ||
      !formData.amount ||
      Number(formData.amount) <= 0
    ) {
      return
    }

    onSubmit({
      mess_fooding_header: Number(formData.mess_fooding_header),
      employee: formData.employee,
      date: formData.date,
      amount: String(formData.amount),
    })
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Add Debited Record"
      icon="solar:card-send-broken"
      size="lg"
      submitText="Save Record"
      submitting={submitting}
      onSubmit={handleSubmit}
    >
      <Form noValidate validated={validated} onSubmit={handleSubmit}>
        <Row className="g-3">
          {/* Company */}
          <Col md={12}>
            <CompanyFilter
              options={companies}
              value={formData.company}
              onChange={(e) => handleChange('company', e.target.value)}
              required
              disabled={Boolean(preselectedCompany)}
            />
          </Col>

          {/* Mess Fooding Header */}
          <Col md={6}>
            <UniversalSearchableDropdown
              label="Mess Fooding Header"
              required
              options={headerOptions}
              value={formData.mess_fooding_header}
              onChange={(e) => handleChange('mess_fooding_header', e?.target?.value !== undefined ? e.target.value : e)}
              placeholder={headersLoading ? 'Loading headers...' : 'Select Mess Fooding Header...'}
              disabled={!formData.company || headersLoading}
              showIcon={false}
            />
          </Col>

          {/* Employee with Server Search & Pagination */}
          <Col md={6}>
            <UniversalSearchableDropdown
              label="Employee"
              required
              options={employees}
              fetchOptions={fetchEmployeeOptions}
              hasMore={employeesHasMore}
              nextUrl={employeesNext}
              value={formData.employee}
              onChange={(e) => handleChange('employee', e?.target?.value !== undefined ? e.target.value : e)}
              placeholder={employeesLoading ? 'Loading employees...' : 'Select Employee...'}
              disabled={!formData.company || employeesLoading}
              showIcon={false}
              searchable={true}
            />
          </Col>

          {/* Disbursement Date */}
          <Col md={6}>
            <UniversalDatePicker
              label="Date"
              required
              value={formData.date}
              onChange={(e) => handleChange('date', e.target.value)}
            />
          </Col>

          {/* Amount */}
          <Col md={6}>
            <Form.Group>
              <Form.Label className="fs-13 fw-bold text-dark">
                Amount <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => handleChange('amount', e.target.value)}
                isInvalid={validated && (!formData.amount || Number(formData.amount) <= 0)}
              />
              <Form.Control.Feedback type="invalid">
                Please enter a valid amount greater than 0.
              </Form.Control.Feedback>
            </Form.Group>
          </Col>
        </Row>
      </Form>
    </AppModal>
  )
}

export default CreateMessFoodingDebitedModal
