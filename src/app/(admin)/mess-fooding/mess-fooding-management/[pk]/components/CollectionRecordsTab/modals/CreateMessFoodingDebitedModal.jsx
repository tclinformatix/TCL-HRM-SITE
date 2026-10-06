'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Col, Form, Row, Table, Button, Card } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { messFoodingDebitedApi } from '../utils/messFoodingCollectionApi'

const getFormattedDate = (date) => {
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getDefaultDateForPeriod = (period) => {
  const today = new Date()
  const todayStr = getFormattedDate(today)

  if (period?.start_date && period?.end_date) {
    const startDate = new Date(period.start_date)
    const endDate = new Date(period.end_date)
    if (today >= startDate && today <= endDate) {
      return todayStr
    }
    if (today.getFullYear() === startDate.getFullYear() && today.getMonth() === startDate.getMonth()) {
      return todayStr
    }
    return period.start_date
  }
  return todayStr
}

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

const CreateMessFoodingDebitedModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  preselectedCompany = '',
  initialHeader = '',
  initialPayPeriod = '',
  payPeriodOptions = [],
  initialDate = '',
  submitting = false,
}) => {
  // Context state
  const [context, setContext] = useState({
    company: '',
    pay_period: '',
    mess_fooding_header: '',
  })

  // Table rows for batch/line-by-line entry
  const [rows, setRows] = useState([])
  const [validated, setValidated] = useState(false)

  // API option utils
  const [headers, setHeaders] = useState([])
  const [headersLoading, setHeadersLoading] = useState(false)
  const [employees, setEmployees] = useState([])
  const [employeesLoading, setEmployeesLoading] = useState(false)
  const [employeesHasMore, setEmployeesHasMore] = useState(false)
  const [employeesNext, setEmployeesNext] = useState(null)
  const [savingRowIdx, setSavingRowIdx] = useState(null)
  const [savedCount, setSavedCount] = useState(0)

  // Find active pay period object
  const activePayPeriod = payPeriodOptions.find(
    (p) => String(p.value || p.id) === String(context.pay_period || initialPayPeriod),
  )

  const prevShowRef = useRef(false)

  // Initialize on modal open
  useEffect(() => {
    if (show && !prevShowRef.current) {
      const selectedPeriod =
        payPeriodOptions.find((p) => String(p.value || p.id) === String(initialPayPeriod)) ||
        payPeriodOptions[0]
      const defaultDate = initialDate || getDefaultDateForPeriod(selectedPeriod)

      const initialPayPeriodId = initialPayPeriod
        ? String(initialPayPeriod)
        : selectedPeriod
          ? String(selectedPeriod.value || selectedPeriod.id)
          : ''

      setContext({
        company: preselectedCompany ? String(preselectedCompany) : '',
        pay_period: initialPayPeriodId,
        mess_fooding_header: initialHeader ? String(initialHeader) : '',
      })

      // Default with 1 clean row
      setRows([
        {
          id: 1,
          employee: '',
          date: defaultDate,
          amount: '',
          saved: false,
          error: '',
        },
      ])
      setValidated(false)
      setSavedCount(0)
      setSavingRowIdx(null)
      setEmployees([])
      setEmployeesNext(null)
      setEmployeesHasMore(false)
    }
    prevShowRef.current = show
  }, [show, preselectedCompany, initialHeader, initialPayPeriod, payPeriodOptions, initialDate])

  // Fetch Headers and Employees when Company or Pay Period changes
  useEffect(() => {
    let active = true
    const activeCompany = context.company || preselectedCompany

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
        const headerParams = {
          mess_fooding_header: 'true',
          company_id: activeCompany,
        }
        if (context.pay_period) {
          headerParams.pay_period_id = context.pay_period
        }

        const [headersRes, employeesRes] = await Promise.all([
          messFoodingDebitedApi.getUtils(headerParams),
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

          // Auto-select header if only 1 exists or if current is invalid
          setContext((prev) => {
            const exists = rawHeaders.some(
              (h) => String(h.id || h.pk) === String(prev.mess_fooding_header),
            )
            if (!exists) {
              return {
                ...prev,
                mess_fooding_header:
                  rawHeaders.length === 1 ? String(rawHeaders[0].id || rawHeaders[0].pk) : '',
              }
            }
            return prev
          })

          const empData = employeesRes?.employees || employeesRes?.employee || {}
          const rawEmployees = Array.isArray(empData) ? empData : empData?.results || []
          setEmployees(rawEmployees.map(toEmployeeOption))
          setEmployeesNext(empData?.next || null)
          setEmployeesHasMore(
            Boolean(empData?.next || (empData?.count && empData.count > rawEmployees.length)),
          )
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
  }, [show, context.company, context.pay_period, preselectedCompany])

  // Server-side search & pagination for employee dropdown
  const fetchEmployeeOptions = useCallback(
    async (search, page, nextUrl) => {
      const activeCompany = context.company || preselectedCompany
      if (!activeCompany) return { results: [], next: null }

      const params = {
        employee: 'true',
        company_id: activeCompany,
      }

      if (nextUrl) {
        try {
          const urlObj = new URL(
            nextUrl,
            typeof window !== 'undefined' ? window.location.origin : undefined,
          )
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

        return {
          results: rawList.map(toEmployeeOption),
          next: empData?.next || null,
        }
      } catch (err) {
        console.error('[CreateMessFoodingDebitedModal] fetchEmployeeOptions error:', err)
        return { results: [], next: null }
      }
    },
    [context.company, preselectedCompany],
  )

  const handleContextChange = (field, value) => {
    setContext((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'company') {
        next.pay_period = ''
        next.mess_fooding_header = ''
      }
      if (field === 'pay_period') {
        next.mess_fooding_header = ''
        const selectedPeriod = payPeriodOptions.find((p) => String(p.value || p.id) === String(value))
        const defaultDate = getDefaultDateForPeriod(selectedPeriod)
        // Update un-saved row dates to match new period
        setRows((prevRows) =>
          prevRows.map((r) => (!r.saved ? { ...r, date: defaultDate } : r)),
        )
      }
      return next
    })
  }

  // Row operations
  const handleAddRow = () => {
    const defaultDate = getDefaultDateForPeriod(activePayPeriod)
    setRows((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        employee: '',
        date: defaultDate,
        amount: '',
        saved: false,
        error: '',
      },
    ])
  }

  const handleRemoveRow = (index) => {
    if (rows.length === 1) {
      const defaultDate = getDefaultDateForPeriod(activePayPeriod)
      setRows([
        {
          id: Date.now(),
          employee: '',
          date: defaultDate,
          amount: '',
          saved: false,
          error: '',
        },
      ])
      return
    }
    setRows((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleRowChange = (index, field, value) => {
    setRows((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value, error: '' }
      return next
    })
  }

  // Save single row
  const handleSaveRow = async (index) => {
    const row = rows[index]
    if (!context.company || !context.pay_period || !context.mess_fooding_header) {
      setValidated(true)
      return
    }

    if (!row.employee) {
      showToast('Please select an employee.', 'warning')
      return
    }

    if (!row.date) {
      showToast('Please select a date.', 'warning')
      return
    }

    if (!row.amount || Number(row.amount) <= 0) {
      showToast('Please enter a valid amount greater than 0.', 'warning')
      return
    }

    setSavingRowIdx(index)
    try {
      await onSubmit({
        mess_fooding_header: Number(context.mess_fooding_header),
        employee: row.employee,
        date: row.date,
        amount: String(row.amount),
      })

      // Mark row as saved
      setRows((prev) => {
        const next = [...prev]
        next[index] = { ...next[index], saved: true, error: '' }
        return next
      })
      setSavedCount((c) => c + 1)

      // If it is the last row, automatically append a fresh row for quick input
      if (index === rows.length - 1) {
        handleAddRow()
      }
    } catch (err) {
      // Error toast is already displayed by the onSubmit handler
    } finally {
      setSavingRowIdx(null)
    }
  }

  // Save all unsaved rows at once
  const handleSaveAll = async () => {
    if (!context.company || !context.pay_period || !context.mess_fooding_header) {
      setValidated(true)
      return
    }

    const unsavedIndices = rows
      .map((r, idx) => ({ ...r, idx }))
      .filter((r) => !r.saved && (r.employee || r.amount))

    if (unsavedIndices.length === 0) {
      onHide()
      return
    }

    for (const item of unsavedIndices) {
      await handleSaveRow(item.idx)
    }
  }

  const headerOptions = headers.map((item) => {
    const loc = item.mess_fooding__location__name || item.mess_fooding_location || ''
    const period = item.pay_period__period_name || item.pay_period_name || ''
    const status = item.status ? ` [${item.status}]` : ''
    const label =
      loc && period ? `${loc} - ${period}${status}` : loc || period || `Header #${item.id || item.pk}`
    return {
      value: String(item.id || item.pk),
      label,
    }
  })

  const totalAmount = rows.reduce((acc, r) => acc + (Number(r.amount) || 0), 0)
  const savedAmount = rows
    .filter((r) => r.saved)
    .reduce((acc, r) => acc + (Number(r.amount) || 0), 0)

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Add Collection Records"
      icon="solar:card-send-broken"
      size="xl"
      showFooter={false}
    >
      {/* 1. Context Information */}
      <div className="p-3 mb-3 border rounded-3 bg-light-subtle">
        <Row className="g-2 align-items-end">
          <Col md={4} sm={12}>
            <CompanyFilter
              options={companies}
              value={context.company}
              onChange={(e) => handleContextChange('company', e.target.value)}
              required
              disabled={Boolean(preselectedCompany)}
            />
          </Col>
          <Col md={4} sm={12}>
            <UniversalSearchableDropdown
              label="Pay Period"
              required
              options={payPeriodOptions}
              value={context.pay_period}
              onChange={(e) =>
                handleContextChange(
                  'pay_period',
                  e?.target?.value !== undefined ? e.target.value : e,
                )
              }
              placeholder="Select Pay Period..."
              disabled={Boolean(initialPayPeriod) || !context.company}
              showIcon={false}
              isClearable={false}
            />
          </Col>
          <Col md={4} sm={12}>
            <UniversalSearchableDropdown
              label="Mess Fooding Header"
              required
              options={headerOptions}
              value={context.mess_fooding_header}
              onChange={(e) =>
                handleContextChange(
                  'mess_fooding_header',
                  e?.target?.value !== undefined ? e.target.value : e,
                )
              }
              placeholder={headersLoading ? 'Loading headers...' : 'Select Mess Fooding Header...'}
              disabled={Boolean(initialHeader) || !context.company || !context.pay_period || headersLoading}
              showIcon={false}
              isClearable={!initialHeader}
            />
          </Col>
        </Row>
      </div>

      {/* 2. Row by Row Header & Add Row Button */}
      <div className="d-flex align-items-center justify-content-between mb-2">
        <div className="d-flex align-items-center gap-2">
          <span className="fs-12 fw-bold text-uppercase text-muted">
            Enter Records Line by Line
          </span>
          {savedCount > 0 && (
            <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-0.5 fs-11">
              ✓ {savedCount} Saved
            </span>
          )}
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={handleAddRow}
          disabled={!context.mess_fooding_header}
          className="d-flex align-items-center gap-1 px-2.5 py-1"
        >
          <IconifyIcon icon="solar:add-circle-bold" className="fs-16" />
          Add Row
        </Button>
      </div>

      {/* Row by Row Entry Table */}
      <div className="table-responsive border rounded-3 mb-3 custom-scrollbar" style={{ maxHeight: '380px' }}>
        <Table hover className="align-middle mb-0 text-nowrap table-sm">
          <thead className="table-light sticky-top" style={{ zIndex: 10 }}>
            <tr className="fs-12 text-muted text-uppercase">
              <th style={{ width: '40px' }} className="text-center">#</th>
              <th style={{ minWidth: '280px' }}>Employee *</th>
              <th style={{ width: '180px' }}>Date *</th>
              <th style={{ width: '160px' }}>Amount (৳) *</th>
              <th style={{ width: '140px' }} className="text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={row.id}>
                {/* Index */}
                <td className="text-center fw-medium text-muted fs-12">{idx + 1}</td>

                {/* Employee dropdown */}
                <td>
                  <UniversalSearchableDropdown
                    options={employees}
                    fetchOptions={fetchEmployeeOptions}
                    hasMore={employeesHasMore}
                    nextUrl={employeesNext}
                    value={row.employee}
                    onChange={(e) =>
                      handleRowChange(
                        idx,
                        'employee',
                        e?.target?.value !== undefined ? e.target.value : e,
                      )
                    }
                    placeholder={employeesLoading ? 'Loading employees...' : 'Select Employee...'}
                    disabled={row.saved || !context.company || employeesLoading}
                    showIcon={false}
                    searchable={true}
                    size="sm"
                  />
                </td>

                {/* Date Picker */}
                <td>
                  <UniversalDatePicker
                    value={row.date}
                    min={activePayPeriod?.start_date || ''}
                    max={activePayPeriod?.end_date || ''}
                    onChange={(e) => handleRowChange(idx, 'date', e.target.value)}
                    disabled={row.saved || !context.company}
                    size="sm"
                  />
                </td>

                {/* Amount */}
                <td>
                  <Form.Control
                    type="number"
                    step="0.01"
                    min="0.01"
                    size="sm"
                    placeholder="0.00"
                    required
                    value={row.amount}
                    onChange={(e) => handleRowChange(idx, 'amount', e.target.value)}
                    disabled={row.saved}
                    isInvalid={Boolean(row.amount !== '' && (isNaN(Number(row.amount)) || Number(row.amount) <= 0))}
                  />
                </td>

                {/* Actions per row */}
                <td className="text-center">
                  <div className="d-flex align-items-center justify-content-center gap-1">
                    {row.saved ? (
                      <span
                        className="btn btn-sm btn-soft-success pe-none d-inline-flex align-items-center gap-1 fw-semibold"
                        style={{ cursor: 'default' }}
                      >
                        <IconifyIcon icon="solar:check-circle-bold" className="fs-14" />
                        Saved
                      </span>
                    ) : (
                      <Button
                        variant="soft-success"
                        size="sm"
                        className="d-inline-flex align-items-center gap-1 px-2.5 fw-semibold"
                        onClick={() => handleSaveRow(idx)}
                        disabled={savingRowIdx === idx || submitting || !context.mess_fooding_header}
                      >
                        {savingRowIdx === idx ? (
                          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                        ) : (
                          'Save'
                        )}
                      </Button>
                    )}

                    <Button
                      variant="soft-danger"
                      size="sm"
                      className="d-inline-flex align-items-center justify-content-center px-2"
                      onClick={() => handleRemoveRow(idx)}
                      disabled={savingRowIdx === idx}
                      title="Remove row"
                    >
                      <IconifyIcon icon="solar:trash-bin-trash-bold" className="fs-14" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      {/* Single Clean Bottom Bar */}
      <div className="d-flex align-items-center justify-content-between pt-3 border-top">
        <div>
          {!context.mess_fooding_header && (
            <span className="text-warning fs-12">⚠ Please select Mess Fooding Header first.</span>
          )}
        </div>

        <div className="d-flex align-items-center gap-3">
          {totalAmount > 0 && (
            <div className="fs-13 d-flex align-items-center">
              <span className="text-muted me-2">Total Collection:</span>
              <span className="fw-bold text-danger font-monospace fs-14">
                ৳{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          )}

          <Button variant="light" size="sm" onClick={onHide} disabled={submitting}>
            {savedCount > 0 ? 'Done' : 'Close'}
          </Button>
        </div>
      </div>
    </AppModal>
  )
}

export default CreateMessFoodingDebitedModal
