'use client'

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { Col, Form, Row, Table, Button } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { todayDhaka, formatDateText } from '@/core'
import { messFoodingDebitedApi } from '../../../utils/messFoodingCollectionApi'

const getDefaultDateForPeriod = (period) => {
  const todayStr = todayDhaka()

  if (period?.start_date && period?.end_date) {
    if (todayStr >= period.start_date && todayStr <= period.end_date) {
      return todayStr
    }
    return period.start_date
  }
  if (period?.start_date && todayStr < period.start_date) {
    return period.start_date
  }
  if (period?.end_date && todayStr > period.end_date) {
    return period.end_date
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
  parentRecord = null,
  headerRecord = null,
  companies = [],
  preselectedCompany = '',
  initialHeader = '',
  initialPayPeriod = '',
  payPeriodOptions = [],
  initialDate = '',
  submitting = false,
  onSuccess,
  reload,
}) => {
  const activeHeaderRecord = parentRecord || headerRecord || null

  const resolvedCompany = useMemo(() => {
    const val =
      preselectedCompany ||
      activeHeaderRecord?.pay_period_information?.company ||
      activeHeaderRecord?.company_id ||
      activeHeaderRecord?.company ||
      ''
    return val ? String(val) : ''
  }, [preselectedCompany, activeHeaderRecord])

  const resolvedHeaderId = useMemo(() => {
    const val = initialHeader || activeHeaderRecord?.pk || activeHeaderRecord?.id || ''
    return val ? String(val) : ''
  }, [initialHeader, activeHeaderRecord])

  const resolvedPayPeriodObj = useMemo(() => {
    if (activeHeaderRecord?.pay_period_information) {
      return activeHeaderRecord.pay_period_information
    }
    if (initialPayPeriod) {
      return (
        payPeriodOptions.find((p) => String(p.value || p.id) === String(initialPayPeriod)) || null
      )
    }
    return payPeriodOptions[0] || null
  }, [activeHeaderRecord, initialPayPeriod, payPeriodOptions])

  const resolvedPayPeriodId = useMemo(() => {
    const val =
      initialPayPeriod ||
      activeHeaderRecord?.pay_period_information?.id ||
      activeHeaderRecord?.pay_period_id ||
      resolvedPayPeriodObj?.value ||
      resolvedPayPeriodObj?.id ||
      ''
    return val ? String(val) : ''
  }, [initialPayPeriod, activeHeaderRecord, resolvedPayPeriodObj])

  const isLockedToHeader = Boolean(activeHeaderRecord && resolvedCompany && resolvedHeaderId && resolvedPayPeriodId)

  // Context state
  const [context, setContext] = useState({
    company: '',
    pay_period: '',
    mess_fooding_header: '',
  })

  // Table rows for batch/line-by-line entry
  const [rows, setRows] = useState([])
  const rowsRef = useRef(rows)
  rowsRef.current = rows

  // API option utils
  const [headers, setHeaders] = useState([])
  const [headersLoading, setHeadersLoading] = useState(false)
  const [employees, setEmployees] = useState([])
  const [employeesLoading, setEmployeesLoading] = useState(false)
  const [employeesHasMore, setEmployeesHasMore] = useState(false)
  const [employeesNext, setEmployeesNext] = useState(null)
  const [savingRowId, setSavingRowId] = useState(null)
  const [savedCount, setSavedCount] = useState(0)

  // Find active pay period object
  const activePayPeriod = useMemo(() => {
    if (isLockedToHeader && resolvedPayPeriodObj) return resolvedPayPeriodObj
    return (
      payPeriodOptions.find(
        (p) => String(p.value || p.id) === String(context.pay_period || resolvedPayPeriodId)
      ) || resolvedPayPeriodObj
    )
  }, [isLockedToHeader, resolvedPayPeriodObj, payPeriodOptions, context.pay_period, resolvedPayPeriodId])

  const prevShowRef = useRef(false)

  // Initialize on modal open
  useEffect(() => {
    if (show && !prevShowRef.current) {
      const defaultDate = initialDate || getDefaultDateForPeriod(resolvedPayPeriodObj)

      setContext({
        company: resolvedCompany,
        pay_period: resolvedPayPeriodId,
        mess_fooding_header: resolvedHeaderId,
      })

      setRows([
        {
          id: 1,
          employee: '',
          date: defaultDate,
          amount: '',
          saved: false,
          isEditing: false,
          recordId: null,
          savedValues: null,
          error: '',
        },
      ])
      setSavedCount(0)
      setSavingRowId(null)
      setEmployees([])
      setEmployeesNext(null)
      setEmployeesHasMore(false)
    }
    prevShowRef.current = show
  }, [show, resolvedCompany, resolvedHeaderId, resolvedPayPeriodId, resolvedPayPeriodObj, initialDate])

  // Fetch Headers (when standalone) and Employees when Company or Pay Period changes
  useEffect(() => {
    let active = true
    const activeCompany = context.company || resolvedCompany
    const activePeriod = context.pay_period || resolvedPayPeriodId

    if (!show || !activeCompany) {
      setHeaders([])
      setEmployees([])
      setEmployeesNext(null)
      setEmployeesHasMore(false)
      return
    }

    const loadUtils = async () => {
      if (!isLockedToHeader) setHeadersLoading(true)
      setEmployeesLoading(true)
      try {
        const employeeParams = {
          employee: 'true',
          company_id: activeCompany,
          ...(activePeriod ? { pay_period_id: activePeriod } : {}),
        }

        const headerPromise = isLockedToHeader
          ? Promise.resolve(null)
          : messFoodingDebitedApi.getUtils({
              mess_fooding_header: 'true',
              company_id: activeCompany,
              ...(activePeriod ? { pay_period_id: activePeriod } : {}),
            })

        const [headersRes, employeesRes] = await Promise.all([
          headerPromise,
          messFoodingDebitedApi.getUtils(employeeParams),
        ])

        if (!active) return

        if (headersRes) {
          const rawHeaders = Array.isArray(headersRes?.mess_fooding_header)
            ? headersRes.mess_fooding_header
            : headersRes?.mess_fooding_header?.results || []
          setHeaders(rawHeaders)

          setContext((prev) => {
            const exists = rawHeaders.some(
              (h) => String(h.id || h.pk) === String(prev.mess_fooding_header)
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
        }

        const empData = employeesRes?.employees || employeesRes?.employee || {}
        const rawEmployees = Array.isArray(empData) ? empData : empData?.results || []
        setEmployees(rawEmployees.map(toEmployeeOption))
        setEmployeesNext(empData?.next || null)
        setEmployeesHasMore(
          Boolean(empData?.next || (empData?.count && empData.count > rawEmployees.length))
        )
      } catch {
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
  }, [show, context.company, context.pay_period, resolvedCompany, resolvedPayPeriodId, isLockedToHeader])

  // Server-side search & pagination for employee dropdown
  const fetchEmployeeOptions = useCallback(
    async (search, page, nextUrl) => {
      const activeCompany = context.company || resolvedCompany
      const activePeriod = context.pay_period || resolvedPayPeriodId
      if (!activeCompany) return { results: [], next: null }

      const params = {
        employee: 'true',
        company_id: activeCompany,
      }
      if (activePeriod) {
        params.pay_period_id = activePeriod
      }

      if (nextUrl) {
        try {
          const urlObj = new URL(
            nextUrl,
            typeof window !== 'undefined' ? window.location.origin : undefined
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
      } catch {
        return { results: [], next: null }
      }
    },
    [context.company, context.pay_period, resolvedCompany, resolvedPayPeriodId]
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
        setRows((prevRows) =>
          prevRows.map((r) => (!r.saved ? { ...r, date: defaultDate } : r))
        )
      }
      return next
    })
  }

  const handleRemoveRow = (rowId) => {
    if (savingRowId === rowId) return
    setRows((prev) => {
      const unsavedRows = prev.filter((r) => !r.saved)
      const defaultDate = getDefaultDateForPeriod(activePayPeriod)

      if (prev.length === 1 || unsavedRows.length <= 1) {
        return prev.map((r) =>
          r.id === rowId
            ? {
                id: Date.now() + Math.random(),
                employee: '',
                date: defaultDate,
                amount: '',
                saved: false,
                isEditing: false,
                recordId: null,
                savedValues: null,
                error: '',
              }
            : r
        )
      }
      return prev.filter((r) => r.id !== rowId)
    })
  }

  const handleEditRow = (rowId) => {
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, isEditing: true } : r))
    )
  }

  const handleCancelEditRow = (rowId) => {
    if (savingRowId === rowId) return
    setRows((prev) => {
      const target = prev.find((r) => r.id === rowId)
      if (!target) return prev
      if (target.saved && target.savedValues) {
        return prev.map((r) =>
          r.id === rowId
            ? {
                ...r,
                employee: r.savedValues.employee,
                date: r.savedValues.date,
                amount: r.savedValues.amount,
                isEditing: false,
                error: '',
              }
            : r
        )
      }
      return prev.filter((r) => r.id !== rowId)
    })
  }

  const handleRowChange = (rowId, field, value) => {
    if (savingRowId === rowId) return
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [field]: value, error: '' } : r))
    )
  }

  // Save single row by stable row identity
  const handleSaveRow = async (rowId) => {
    const row = rowsRef.current.find((r) => r.id === rowId)
    if (!row) return

    const activeCompany = context.company || resolvedCompany
    const activePeriod = context.pay_period || resolvedPayPeriodId
    const activeHeader = context.mess_fooding_header || resolvedHeaderId
    const isSavedUpdate = Boolean(row.saved && row.recordId)

    if (!isSavedUpdate && (!activeCompany || !activePeriod || !activeHeader)) {
      showToast('Please select company, pay period, and mess fooding header.', 'warning')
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

    const rowPeriodBounds = isSavedUpdate ? row.periodBounds : activePayPeriod

    if (rowPeriodBounds?.start_date && row.date < rowPeriodBounds.start_date) {
      showToast(`Date cannot be before ${formatDateText(rowPeriodBounds.start_date)}.`, 'warning')
      return
    }

    if (rowPeriodBounds?.end_date && row.date > rowPeriodBounds.end_date) {
      showToast(`Date cannot be after ${formatDateText(rowPeriodBounds.end_date)}.`, 'warning')
      return
    }

    const parsedAmount = Number(row.amount)
    if (row.amount === '' || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      showToast('Please enter a valid amount greater than 0.', 'warning')
      return
    }

    const targetRowId = row.id
    const submittedValues = {
      employee: row.employee,
      date: row.date,
      amount: row.amount,
    }

    setSavingRowId(targetRowId)
    try {
      if (row.saved && row.recordId) {
        await messFoodingDebitedApi.update(row.recordId, {
          date: submittedValues.date,
          amount: String(submittedValues.amount),
        })
        showToast('Collection record updated successfully.', 'success')
        onSuccess?.()
        reload?.()

        setRows((prev) =>
          prev.map((r) =>
            r.id === targetRowId
              ? {
                  ...r,
                  employee: submittedValues.employee,
                  date: submittedValues.date,
                  amount: submittedValues.amount,
                  saved: true,
                  isEditing: false,
                  savedValues: submittedValues,
                  error: '',
                }
              : r
          )
        )
      } else {
        const res = await onSubmit({
          mess_fooding_header: Number(activeHeader),
          employee: submittedValues.employee,
          date: submittedValues.date,
          amount: String(submittedValues.amount),
        })

        const recordId = res?.id || res?.pk || res?.data?.id || res?.data?.pk || null
        const savedPeriodBounds = activePayPeriod
          ? {
              start_date: activePayPeriod.start_date || '',
              end_date: activePayPeriod.end_date || '',
            }
          : null

        setRows((prev) => {
          const updated = prev.map((r) =>
            r.id === targetRowId
              ? {
                  ...r,
                  employee: submittedValues.employee,
                  date: submittedValues.date,
                  amount: submittedValues.amount,
                  saved: true,
                  isEditing: false,
                  recordId,
                  periodBounds: savedPeriodBounds,
                  savedValues: submittedValues,
                  error: '',
                }
              : r
          )
          const hasUnsaved = updated.some((r) => !r.saved)
          if (!hasUnsaved) {
            const defaultDate = getDefaultDateForPeriod(activePayPeriod)
            return [
              ...updated,
              {
                id: Date.now() + Math.random(),
                employee: '',
                date: defaultDate,
                amount: '',
                saved: false,
                isEditing: false,
                recordId: null,
                savedValues: null,
                error: '',
              },
            ]
          }
          return updated
        })
        setSavedCount((c) => c + 1)
      }
    } catch (err) {
      if (row.saved && row.recordId) {
        showToast(err?.message || 'Failed to update collection record.', 'danger')
      }
      // Create errors are already surfaced by onCreateSubmit toast.
    } finally {
      setSavingRowId((current) => (current === targetRowId ? null : current))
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
  const effectiveHeaderSelected = Boolean(context.mess_fooding_header || resolvedHeaderId)

  const summaryCompany =
    activeHeaderRecord?.pay_period_information?.company_name ||
    activeHeaderRecord?.mess_fooding_information?.company_name ||
    '—'
  const summaryLocation =
    activeHeaderRecord?.mess_fooding_information?.location_name ||
    activeHeaderRecord?.mess_fooding_location ||
    '—'
  const summaryPeriod =
    activeHeaderRecord?.pay_period_information?.period_name ||
    activeHeaderRecord?.pay_period_name ||
    '—'
  const summaryWindow =
    activePayPeriod?.start_date && activePayPeriod?.end_date
      ? `${formatDateText(activePayPeriod.start_date)} – ${formatDateText(activePayPeriod.end_date)}`
      : '—'

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Add Collection Records"
      size="xl"
      showFooter={false}
    >
      {/* 1. Context Information */}
      <div className="p-3 mb-3 border rounded-3 bg-body-tertiary">
        {isLockedToHeader ? (
          <Row className="g-2 fs-13">
            <Col md={3} sm={6}>
              <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Company</span>
              <span className="fw-semibold text-body">{summaryCompany}</span>
            </Col>
            <Col md={3} sm={6}>
              <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Location</span>
              <span className="fw-semibold text-body">{summaryLocation}</span>
            </Col>
            <Col md={3} sm={6}>
              <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Pay Period</span>
              <span className="fw-semibold text-body">{summaryPeriod}</span>
            </Col>
            <Col md={3} sm={6}>
              <span className="text-muted d-block fs-11 text-uppercase fw-semibold">Allowed Dates</span>
              <span className="fw-semibold text-body font-monospace fs-12">{summaryWindow}</span>
            </Col>
          </Row>
        ) : (
          <Row className="g-2 align-items-end">
            <Col md={4} sm={12}>
              <CompanyFilter
                options={companies}
                value={context.company}
                onChange={(e) => handleContextChange('company', e.target.value)}
                required
                disabled={Boolean(resolvedCompany)}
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
                    e?.target?.value !== undefined ? e.target.value : e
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
                    e?.target?.value !== undefined ? e.target.value : e
                  )
                }
                placeholder={headersLoading ? 'Loading headers...' : 'Select Mess Fooding Header...'}
                disabled={Boolean(initialHeader) || !context.company || !context.pay_period || headersLoading}
                showIcon={false}
                isClearable={!initialHeader}
              />
            </Col>
          </Row>
        )}
      </div>

      {/* 2. Row by Row Header */}
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="fs-12 fw-bold text-uppercase text-muted">
          Enter Records Line by Line
        </span>
      </div>

      {/* Row by Row Entry Table */}
      <div className="table-responsive border rounded-3 mb-3 custom-scrollbar" style={{ maxHeight: '380px' }}>
        <Table hover className="align-middle mb-0 text-nowrap table-sm">
          <thead className="bg-body-tertiary sticky-top" style={{ zIndex: 10 }}>
            <tr className="fs-12 text-muted text-uppercase">
              <th style={{ width: '60px' }} className="text-center">#</th>
              <th style={{ minWidth: '280px' }}>Employee *</th>
              <th style={{ width: '180px' }}>Date *</th>
              <th style={{ width: '160px' }}>Amount (৳) *</th>
              <th style={{ width: '100px' }} className="text-start ps-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const isRowSaving = savingRowId === row.id
              const rowBounds = row.saved ? row.periodBounds : activePayPeriod
              return (
                <tr
                  key={row.id}
                  style={{
                    backgroundColor: row.isEditing ? 'rgba(245, 158, 11, 0.07)' : undefined,
                    borderLeft: row.isEditing ? '3px solid #f59e0b' : '3px solid transparent',
                    transition: 'background-color 0.2s ease, border-color 0.2s ease',
                  }}
                >
                  {/* Index & Mode Badge */}
                  <td className="text-center align-middle" style={{ verticalAlign: 'middle' }}>
                    <div className="d-flex flex-column align-items-center justify-content-center">
                      <span className="fw-semibold text-muted fs-12">{idx + 1}</span>
                      {row.isEditing ? (
                        <span
                          className="badge bg-warning-subtle text-warning border border-warning-subtle fw-bold mt-1"
                          style={{ fontSize: '9px', padding: '1px 5px', letterSpacing: '0.3px' }}
                        >
                          EDIT
                        </span>
                      ) : !row.saved ? (
                        <span
                          className="badge bg-primary-subtle text-primary border border-primary-subtle fw-semibold mt-1"
                          style={{ fontSize: '9px', padding: '1px 5px', letterSpacing: '0.3px' }}
                        >
                          NEW
                        </span>
                      ) : null}
                    </div>
                  </td>

                  {/* Employee dropdown */}
                  <td>
                    <div className="d-flex align-items-center gap-1">
                      <div className="flex-grow-1">
                        <UniversalSearchableDropdown
                          options={employees}
                          fetchOptions={fetchEmployeeOptions}
                          hasMore={employeesHasMore}
                          nextUrl={employeesNext}
                          value={row.employee}
                          onChange={(e) =>
                            handleRowChange(
                              row.id,
                              'employee',
                              e?.target?.value !== undefined ? e.target.value : e
                            )
                          }
                          placeholder={employeesLoading ? 'Loading employees...' : 'Select Employee...'}
                          disabled={row.saved || isRowSaving || !(context.company || resolvedCompany) || employeesLoading}
                          showIcon={false}
                          searchable={true}
                          size="sm"
                        />
                      </div>
                      {row.saved && (
                        <span
                          title="Employee is locked for saved records"
                          className="text-muted d-inline-flex align-items-center px-1"
                        >
                          <IconifyIcon icon="solar:lock-broken" className="fs-15" />
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Date Picker */}
                  <td>
                    <UniversalDatePicker
                      value={row.date}
                      min={rowBounds?.start_date || ''}
                      max={rowBounds?.end_date || ''}
                      onChange={(e) => handleRowChange(row.id, 'date', e.target.value)}
                      disabled={(row.saved && !row.isEditing) || isRowSaving || !(context.company || resolvedCompany)}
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
                      onChange={(e) => handleRowChange(row.id, 'amount', e.target.value)}
                      disabled={(row.saved && !row.isEditing) || isRowSaving}
                      className={row.isEditing ? 'border-warning-subtle' : ''}
                      isInvalid={Boolean(row.amount !== '' && (isNaN(Number(row.amount)) || Number(row.amount) <= 0))}
                    />
                  </td>

                  {/* Actions per row */}
                  <td className="text-start align-middle ps-2" style={{ verticalAlign: 'middle' }}>
                    <div className="d-flex align-items-center justify-content-start gap-1">
                      {row.saved && !row.isEditing ? (
                        <Button
                          type="button"
                          variant="soft-warning"
                          size="sm"
                          className="d-inline-flex align-items-center justify-content-center p-0"
                          style={{ width: '30px', height: '30px' }}
                          onClick={() => handleEditRow(row.id)}
                          title="Edit Record"
                          aria-label="Edit Record"
                        >
                          <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                        </Button>
                      ) : row.isEditing ? (
                        <>
                          <Button
                            type="button"
                            variant="soft-warning"
                            size="sm"
                            className="d-inline-flex align-items-center justify-content-center p-0"
                            style={{ width: '30px', height: '30px' }}
                            onClick={() => handleSaveRow(row.id)}
                            disabled={isRowSaving || submitting}
                            title="Update Record"
                            aria-label="Update Record"
                          >
                            {isRowSaving ? (
                              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                            ) : (
                              <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="soft-secondary"
                            size="sm"
                            className="d-inline-flex align-items-center justify-content-center p-0"
                            style={{ width: '30px', height: '30px' }}
                            onClick={() => handleCancelEditRow(row.id)}
                            disabled={isRowSaving}
                            title="Cancel Edit"
                            aria-label="Cancel Edit"
                          >
                            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            type="button"
                            variant="soft-success"
                            size="sm"
                            className="d-inline-flex align-items-center justify-content-center p-0"
                            style={{ width: '30px', height: '30px' }}
                            onClick={() => handleSaveRow(row.id)}
                            disabled={isRowSaving || submitting || !effectiveHeaderSelected}
                            title="Save Record"
                            aria-label="Save Record"
                          >
                            {isRowSaving ? (
                              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                            ) : (
                              <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="soft-danger"
                            size="sm"
                            className="d-inline-flex align-items-center justify-content-center p-0"
                            style={{ width: '30px', height: '30px' }}
                            onClick={() => handleRemoveRow(row.id)}
                            disabled={isRowSaving}
                            title="Remove Row"
                            aria-label="Remove Row"
                          >
                            <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      </div>

      {/* Single Clean Bottom Bar */}
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 pt-3 border-top">
        <div>
          {!effectiveHeaderSelected && (
            <span className="text-warning fs-12">Please select Mess Fooding Header first.</span>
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

          <Button type="button" variant="outline-secondary" size="sm" onClick={onHide} disabled={submitting || savingRowId !== null}>
            {savedCount > 0 ? 'Done' : 'Close'}
          </Button>
        </div>
      </div>
    </AppModal>
  )
}

export default CreateMessFoodingDebitedModal
