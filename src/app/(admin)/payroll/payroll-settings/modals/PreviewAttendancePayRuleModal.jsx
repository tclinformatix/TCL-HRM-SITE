'use client'

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Row, Col, Form, Table, Spinner, Badge } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/ui/StatusBadge'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { attendancePayRuleApi } from '../utils/attendancePayRuleApi'

/**
 * A dry run of the rules against one real employee and one real pay period.
 *
 * Without this, the only way to find out what a new half-day rule does is to calculate
 * a payroll run and read the payslips. The endpoint writes nothing — it resolves the
 * rules in force for that period, prices them against the employee's actual attendance
 * counts, and returns the line items with the formula behind each.
 */
const PreviewAttendancePayRuleModal = ({ show, onHide, companyId = '' }) => {
  const [employeeId, setEmployeeId] = useState('')
  const [payPeriodId, setPayPeriodId] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  // Both pickers search on the server. `MetadataBuilder.add_employee` returns 20 rows
  // at a time, so a client-side filter over a preloaded page silently hides everybody
  // else — on a company with hundreds of employees the picker looked broken, because
  // searching for anyone outside the first 20 returned "No options found".
  const [employees, setEmployees] = useState([])
  const [employeeLoading, setEmployeeLoading] = useState(false)
  const [selectedEmployeeOpt, setSelectedEmployeeOpt] = useState(null)
  const employeeTimer = useRef(null)

  const [payPeriods, setPayPeriods] = useState([])
  const [payPeriodLoading, setPayPeriodLoading] = useState(false)
  const [selectedPayPeriodOpt, setSelectedPayPeriodOpt] = useState(null)
  const payPeriodTimer = useRef(null)

  const fetchEmployees = useCallback(
    async (term = '') => {
      if (!companyId) return
      setEmployeeLoading(true)
      try {
        const res = await attendancePayRuleApi.getUtils({
          company_id: companyId,
          employee: 'true',
          employee_search: term,
        })
        setEmployees(
          (res?.employees?.results || []).map((e) => ({
            value: e.employee_id,
            label: `${[e.employee_first_name, e.employee_middle_name, e.employee_last_name]
              .filter(Boolean)
              .join(' ')} (${e.employee_id})`,
          }))
        )
      } catch {
        setEmployees([])
      } finally {
        setEmployeeLoading(false)
      }
    },
    [companyId]
  )

  const fetchPayPeriods = useCallback(
    async (term = '') => {
      if (!companyId) return
      setPayPeriodLoading(true)
      try {
        const res = await attendancePayRuleApi.getUtils({
          company_id: companyId,
          pay_period: 'true',
          pay_period_search: term,
        })
        setPayPeriods(
          (res?.payperiods?.results || []).map((p) => ({
            value: String(p.id),
            label: p.period_name,
          }))
        )
      } catch {
        setPayPeriods([])
      } finally {
        setPayPeriodLoading(false)
      }
    },
    [companyId]
  )

  const handleEmployeeSearch = useCallback(
    (term) => {
      if (employeeTimer.current) clearTimeout(employeeTimer.current)
      employeeTimer.current = setTimeout(() => fetchEmployees(term), 300)
    },
    [fetchEmployees]
  )

  const handlePayPeriodSearch = useCallback(
    (term) => {
      if (payPeriodTimer.current) clearTimeout(payPeriodTimer.current)
      payPeriodTimer.current = setTimeout(() => fetchPayPeriods(term), 300)
    },
    [fetchPayPeriods]
  )

  useEffect(
    () => () => {
      if (employeeTimer.current) clearTimeout(employeeTimer.current)
      if (payPeriodTimer.current) clearTimeout(payPeriodTimer.current)
    },
    []
  )

  useEffect(() => {
    if (show) {
      setEmployeeId('')
      setPayPeriodId('')
      setSelectedEmployeeOpt(null)
      setSelectedPayPeriodOpt(null)
      setResult(null)
      fetchEmployees('')
      fetchPayPeriods('')
    }
  }, [show, fetchEmployees, fetchPayPeriods])

  // Keep the chosen option visible after a later search replaces the list — the
  // dropdown resolves its label from `options`, so a selection missing from them
  // renders blank.
  const employeeOptions = useMemo(() => {
    if (!selectedEmployeeOpt) return employees
    return employees.some((o) => o.value === selectedEmployeeOpt.value)
      ? employees
      : [selectedEmployeeOpt, ...employees]
  }, [employees, selectedEmployeeOpt])

  const payPeriodOptions = useMemo(() => {
    if (!selectedPayPeriodOpt) return payPeriods
    return payPeriods.some((o) => o.value === selectedPayPeriodOpt.value)
      ? payPeriods
      : [selectedPayPeriodOpt, ...payPeriods]
  }, [payPeriods, selectedPayPeriodOpt])

  const handleRun = useCallback(async () => {
    if (!employeeId || !payPeriodId) {
      showToast('Select both an employee and a pay period.', 'danger')
      return
    }
    setLoading(true)
    setResult(null)
    try {
      const data = await attendancePayRuleApi.preview(employeeId, payPeriodId)
      setResult(data)
    } catch (err) {
      showToast(err.message || 'Failed to preview attendance deductions.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [employeeId, payPeriodId])

  const formatAmount = (value) =>
    Number(value ?? 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Preview Attendance Deductions"
      size="xl"
      showSubmit={false}
      cancelLabel="Close">
      <InfoAlert alignStart>
        Nothing is saved. This resolves the rules in force for the selected pay period —
        not the rules in force today — and prices them against that employee&apos;s real
        attendance, so it matches exactly what a payroll run would produce.
      </InfoAlert>

      <Row className="g-3 align-items-end mb-3">
        <Col md={5}>
          <Form.Group>
            <Form.Label>
              Employee <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={employeeOptions}
              value={employeeId}
              onChange={(e, opt) => {
                setEmployeeId(e.target.value)
                setSelectedEmployeeOpt(e.target.value ? opt || null : null)
              }}
              loading={employeeLoading}
              serverSearch
              onSearchChange={handleEmployeeSearch}
              placeholder="Search employee…"
              emptyPlaceholder="Type to search employees…"
              showIcon={false}
              isClearable={true}
              name="employee_id"
            />
          </Form.Group>
        </Col>

        <Col md={5}>
          <Form.Group>
            <Form.Label>
              Pay Period <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={payPeriodOptions}
              value={payPeriodId}
              onChange={(e, opt) => {
                setPayPeriodId(e.target.value)
                setSelectedPayPeriodOpt(e.target.value ? opt || null : null)
              }}
              loading={payPeriodLoading}
              serverSearch
              onSearchChange={handlePayPeriodSearch}
              placeholder="Search pay period…"
              emptyPlaceholder="Type to search pay periods…"
              showIcon={false}
              isClearable={true}
              name="pay_period_id"
            />
          </Form.Group>
        </Col>

        <Col md={2} className="d-flex justify-content-end">
          <AppButton
            variant="primary"
            icon="solar:play-circle-broken"
            onClick={handleRun}
            loading={loading}
            disabled={!employeeId || !payPeriodId || loading}
            className="w-100">
            Run
          </AppButton>
        </Col>
      </Row>

      {loading && (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <div className="text-muted fs-13 mt-2">Resolving rules and pricing attendance…</div>
        </div>
      )}

      {!loading && result && (
        <>
          <Row className="g-3 mb-3">
            <Col md={4}>
              <div className="border rounded p-3 h-100">
                <div className="text-muted fs-12 fw-semibold mb-1">Daily Wage</div>
                <div className="fs-18 fw-bold text-body font-monospace">
                  {formatAmount(result.daily_wage)}
                </div>
              </div>
            </Col>
            <Col md={4}>
              <div className="border rounded p-3 h-100">
                <div className="text-muted fs-12 fw-semibold mb-1">Rules Resolved Against</div>
                <div className="fs-14 fw-semibold text-body">
                  {result.scope?.location || 'All locations'}
                  {result.scope?.department ? ` / ${result.scope.department}` : ''}
                </div>
              </div>
            </Col>
            <Col md={4}>
              <div className="border rounded p-3 h-100">
                <div className="text-muted fs-12 fw-semibold mb-1">Total Deduction</div>
                <div
                  className={`fs-18 fw-bold font-monospace ${
                    Number(result.total) > 0 ? 'text-danger' : 'text-success'
                  }`}>
                  {formatAmount(result.total)}
                </div>
              </div>
            </Col>
          </Row>

          <div className="mb-3">
            <div className="text-muted fs-12 fw-semibold mb-2">Day Counts Used</div>
            <div className="d-flex flex-wrap gap-2">
              {Object.entries(result.day_counts || {}).map(([status, count]) => (
                <Badge
                  key={status}
                  bg="secondary-subtle"
                  text="body"
                  className="border fw-normal py-1 px-2 d-inline-flex align-items-center gap-1">
                  <StatusBadge value={status} />
                  <span className="fw-semibold">{count}</span>
                </Badge>
              ))}
            </div>
          </div>

          <div className="text-muted fs-12 fw-semibold mb-2">Deductions That Would Apply</div>
          {(result.line_items || []).length === 0 ? (
            <InfoAlert variant="success" icon="solar:check-circle-broken" className="mb-0">
              No attendance deduction for this employee in this pay period.
            </InfoAlert>
          ) : (
            <div className="table-responsive">
              <Table bordered hover className="align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: '200px' }}>Deduction</th>
                    <th style={{ width: '120px' }} className="text-end">
                      Amount
                    </th>
                    <th>Why</th>
                    <th style={{ width: '260px' }}>Formula</th>
                  </tr>
                </thead>
                <tbody>
                  {result.line_items.map((item, index) => (
                    <tr key={`${item.description}-${index}`}>
                      <td className="fw-semibold text-body fs-13">{item.description}</td>
                      <td className="text-end font-monospace fw-bold text-danger">
                        {formatAmount(item.amount)}
                      </td>
                      <td className="text-muted fs-13">{item.explanation || '—'}</td>
                      <td className="font-monospace text-muted fs-12">{item.formula || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </>
      )}
    </AppModal>
  )
}

export default PreviewAttendancePayRuleModal
