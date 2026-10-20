'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import { manualAttendanceApi } from '../utils/manualAttendanceApi'

import { todayDhaka } from '@/utils/dhakaDate'
import { guideAnchor } from '@/guidance/anchor'
const defaultStatusOptions = [
  { value: 'present', label: 'Present', variant: 'success' },
  { value: 'absent', label: 'Absent', variant: 'danger' },
  { value: 'late', label: 'Late', variant: 'warning' },
  { value: 'half_day', label: 'Half Day', variant: 'info' },
  { value: 'on_leave', label: 'On Leave', variant: 'secondary' },
  { value: 'exchanged_leave', label: 'Exchanged Leave', variant: 'dark' },
  { value: 'holiday', label: 'Holiday', variant: 'primary' },
]

const CreateManualAttendanceModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  companyId = '',
  preselectedDate = '',
  preselectedEmployee = null,
  submitting = false,
  locationId = '',
  departmentId = '',
  statusOptions = [],
}) => {
  const optionsToUse = statusOptions && statusOptions.length > 0 ? statusOptions : defaultStatusOptions
  const [formData, setFormData] = useState({
    status: 'present',
    check_in_time: '09:00',
    check_out_time: '18:00',
    check_in_location: 'Manual Entry',
    check_out_location: 'Manual Entry',
    manually_attendance_notes: '',
    leave_id: '',
  })

  const [leaveTypes, setLeaveTypes] = useState([])
  const [locations, setLocations] = useState([])
  const [departments, setDepartments] = useState([])
  const [selectedLocation, setSelectedLocation] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // Checklist state variables
  const [employeeList, setEmployeeList] = useState([])
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([])
  const [employeeSearchQuery, setEmployeeSearchQuery] = useState('')
  const [employeesPage, setEmployeesPage] = useState(1)
  const [hasMoreEmployees, setHasMoreEmployees] = useState(false)
  const [loadingEmployees, setLoadingEmployees] = useState(false)

  const loadEmployeesList = React.useCallback(
    async (reset = false, searchStr = '', currentPageNum = 1) => {
      if (!companyId) {
        setEmployeeList([])
        setHasMoreEmployees(false)
        return
      }

      setLoadingEmployees(true)
      try {
        const params = {
          company_id: companyId,
          employee: 'true',
          employee_search: searchStr,
          employees_page: currentPageNum,
        }
        if (selectedLocation) params.location_id = selectedLocation
        if (selectedDepartment) params.department_id = selectedDepartment
        if (startDate) params.date = startDate

        const res = await manualAttendanceApi.getUtils(params)
        const rawResults = res?.employees?.results || []
        const formatted = rawResults.map((emp) => ({
          employee_id: emp.employee_id,
          full_name: [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
            .filter(Boolean)
            .join(' '),
          department: emp.employee_department__name || '',
          designation: emp.employee_designation__title || '',
        }))

        if (reset) {
          setEmployeeList(formatted)
          setEmployeesPage(2)
        } else {
          setEmployeeList((prev) => {
            const existingIds = new Set(prev.map((e) => e.employee_id))
            const filteredNew = formatted.filter((e) => !existingIds.has(e.employee_id))
            return [...prev, ...filteredNew]
          })
          setEmployeesPage(currentPageNum + 1)
        }
        setHasMoreEmployees(Boolean(res?.employees?.next))
      } catch (err) {
        console.error('Error loading employees list:', err)
      } finally {
        setLoadingEmployees(false)
      }
    },
    [companyId, selectedLocation, selectedDepartment, startDate]
  )

  const parseTime = (timeStr) => {
    if (!timeStr) return ''
    const parts = String(timeStr).split(':')
    if (parts.length >= 2) {
      return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`
    }
    return timeStr
  }

  useEffect(() => {
    if (show) {
      setFormData({
        status: 'present',
        check_in_time: '09:00',
        check_out_time: '18:00',
        check_in_location: 'Manual Entry',
        check_out_location: 'Manual Entry',
        manually_attendance_notes: '',
        leave_id: '',
      })
      setSelectedLocation(locationId || '')
      setSelectedDepartment(departmentId || '')
      setStartDate(preselectedDate || '')
      setEndDate(preselectedDate || '')
      setEmployeeSearchQuery('')

      if (preselectedEmployee?.employee_id) {
        setSelectedEmployeeIds([preselectedEmployee.employee_id])
        if (companyId) {
          manualAttendanceApi
            .getUtils({
              company_id: companyId,
              employee_id: preselectedEmployee.employee_id,
              workshift: 'true',
            })
            .then((res) => {
              const item = res?.workshift?.results?.[0]
              if (item) {
                const sTime = parseTime(item.workshift__start_time || item.start_time || item.workshift_start_time)
                const eTime = parseTime(item.workshift__end_time || item.end_time || item.workshift_end_time)
                setFormData((prev) => ({
                  ...prev,
                  check_in_time: sTime || prev.check_in_time,
                  check_out_time: eTime || prev.check_out_time,
                }))
              }
            })
            .catch((err) => console.error('Error fetching workshift:', err))
        }
      } else {
        setSelectedEmployeeIds([])
      }
    }
  }, [show, preselectedEmployee, locationId, departmentId, preselectedDate, companyId])

  useEffect(() => {
    if (show && companyId && formData.status === 'on_leave') {
      manualAttendanceApi
        .getUtils({ company_id: companyId, leave: 'true' })
        .then((res) => {
          setLeaveTypes(
            (res?.leave?.results || []).map((policy) => ({
              value: policy.id,
              label: policy.leave_type || '',
            }))
          )
        })
        .catch((err) => console.error('Error loading leave types:', err))
    }
  }, [show, companyId, formData.status])

  useEffect(() => {
    if (show && companyId) {
      // Fetch locations
      manualAttendanceApi
        .getUtils({ company_id: companyId, location: 'true' })
        .then((res) => {
          setLocations(
            (res?.locations?.results || []).map((loc) => ({
              value: loc.id,
              label: loc.name,
            }))
          )
        })
        .catch((err) => console.error('Error loading locations:', err))

      // Fetch departments (initially using locationId if preselected)
      const deptParams = { company_id: companyId, department: 'true' }
      if (locationId) {
        deptParams.location_id = locationId
      }
      manualAttendanceApi
        .getUtils(deptParams)
        .then((res) => {
          setDepartments(
            (res?.departments?.results || []).map((dept) => ({
              value: dept.id,
              label: dept.name,
            }))
          )
        })
        .catch((err) => console.error('Error loading departments:', err))
    }
  }, [show, companyId, locationId])
  // Trigger loading employees checklist on filter/modal visibility/date change
  useEffect(() => {
    if (show && companyId) {
      setEmployeeSearchQuery('')
      loadEmployeesList(true, '', 1)
    } else {
      setEmployeeList([])
    }
  }, [show, companyId, selectedLocation, selectedDepartment, startDate, loadEmployeesList])

  const handleLocationChange = (locId) => {
    setSelectedLocation(locId)
    setSelectedDepartment('')

    if (companyId) {
      const params = { company_id: companyId, department: 'true' }
      if (locId) {
        params.location_id = locId
      }
      manualAttendanceApi
        .getUtils(params)
        .then((res) => {
          setDepartments(
            (res?.departments?.results || []).map((dept) => ({
              value: dept.id,
              label: dept.name,
            }))
          )
        })
        .catch((err) => console.error('Error loading departments:', err))
    }
  }

  const handleDepartmentChange = (deptId) => {
    setSelectedDepartment(deptId)
  }

  const allEmployeesRef = useRef(new Map())

  // Cache loaded employees to prevent losing metadata for selected items when search filter changes
  useEffect(() => {
    if (Array.isArray(employeeList)) {
      employeeList.forEach((emp) => {
        const id = String(emp.employee_id)
        if (id) {
          allEmployeesRef.current.set(id, {
            id,
            name: emp.full_name,
            badgeText: emp.employee_id,
            subtitle: [emp.designation, emp.department].filter(Boolean).join(' • '),
          })
        }
      })
    }
  }, [employeeList])

  const formattedEmployees = useMemo(() => {
    const list = []
    if (Array.isArray(employeeList)) {
      employeeList.forEach((emp) => {
        list.push({
          id: String(emp.employee_id),
          name: emp.full_name,
          badgeText: emp.employee_id,
          subtitle: [emp.designation, emp.department].filter(Boolean).join(' • '),
        })
      })
    }

    // Add selected items to list if they aren't in the current list
    const listIds = new Set(list.map((item) => item.id))
    selectedEmployeeIds.forEach((empId) => {
      const stringId = String(empId)
      if (stringId && !listIds.has(stringId)) {
        const cached = allEmployeesRef.current.get(stringId)
        if (cached) {
          list.push(cached)
        } else {
          list.push({
            id: stringId,
            name: stringId,
            subtitle: '',
          })
        }
      }
    })

    return list
  }, [employeeList, selectedEmployeeIds])

  const toggleEmployee = (empId) => {
    setSelectedEmployeeIds((prev) =>
      prev.includes(empId) ? prev.filter((item) => item !== empId) : [...prev, empId]
    )
  }

  const handleSelectAll = (targetIds, select) => {
    const stringIds = targetIds.map(String)
    const currentStringIds = selectedEmployeeIds.map(String)
    if (select) {
      setSelectedEmployeeIds(Array.from(new Set([...currentStringIds, ...stringIds])))
    } else {
      setSelectedEmployeeIds(currentStringIds.filter((id) => !stringIds.includes(id)))
    }
  }

  const handleEmployeeSearch = (query) => {
    setEmployeeSearchQuery(query)
    loadEmployeesList(true, query, 1)
  }

  const handleLoadMoreEmployees = () => {
    loadEmployeesList(false, employeeSearchQuery, employeesPage)
  }

  // Clear check in/out when status changes to something where it is not applicable
  const handleStatusChange = async (status) => {
    const isNoTime = ['absent', 'holiday', 'on_leave'].includes(status)
    const wasAbsent = formData.status === 'absent'

    if (isNoTime) {
      setFormData((prev) => ({
        ...prev,
        status,
        check_in_time: '',
        check_out_time: '',
        check_in_location: '',
        check_out_location: '',
        leave_id: status === 'on_leave' ? prev.leave_id : '',
      }))
      return
    }

    setFormData((prev) => ({
      ...prev,
      status,
      check_in_time: prev.check_in_time || '09:00',
      check_out_time: prev.check_out_time || '18:00',
      check_in_location: prev.check_in_location || 'Manual Entry',
      check_out_location: prev.check_out_location || 'Manual Entry',
      leave_id: '',
    }))

    const singleEmpId =
      preselectedEmployee?.employee_id ||
      (selectedEmployeeIds.length === 1 ? selectedEmployeeIds[0] : null)

    if (singleEmpId && companyId && wasAbsent) {
      try {
        const res = await manualAttendanceApi.getUtils({
          company_id: companyId,
          employee_id: singleEmpId,
          workshift: 'true',
        })
        const item = res?.workshift?.results?.[0]
        if (item) {
          const sTime = parseTime(item.workshift__start_time || item.start_time || item.workshift_start_time)
          const eTime = parseTime(item.workshift__end_time || item.end_time || item.workshift_end_time)
          setFormData((prev) => {
            if (['absent', 'holiday', 'on_leave'].includes(prev.status)) return prev
            return {
              ...prev,
              check_in_time: sTime || prev.check_in_time || '09:00',
              check_out_time: eTime || prev.check_out_time || '18:00',
            }
          })
        }
      } catch (err) {
        console.error('Error fetching workshift on status change:', err)
      }
    }
  }

  const formatTimeForAPI = (timeStr) => {
    if (!timeStr) return null
    if (timeStr.split(':').length === 2) {
      return `${timeStr}:00`
    }
    return timeStr
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (selectedEmployeeIds.length === 0) return

    const payload = {
      employee_ids: selectedEmployeeIds,
      start_date: startDate,
      end_date: endDate,
      status: formData.status,
      check_in_time: formatTimeForAPI(formData.check_in_time),
      check_out_time: formatTimeForAPI(formData.check_out_time),
      check_in_location: formData.check_in_location || null,
      check_out_location: formData.check_out_location || null,
      remarks: formData.manually_attendance_notes || '',
    }

    if (formData.status === 'on_leave') {
      payload.leave_id = formData.leave_id ? Number(formData.leave_id) : null
    }

    onSubmit(payload)
  }

  const isTimeFieldsRequired = !['absent', 'holiday', 'on_leave'].includes(formData.status)
  const submitDisabled =
    !startDate ||
    !endDate ||
    selectedEmployeeIds.length === 0 ||
    (formData.status === 'on_leave' && !formData.leave_id) ||
    (isTimeFieldsRequired && (!formData.check_in_time || !formData.check_out_time))

  return (
    <AppModal
      guideId="manual-attendance.bulk"
      show={show}
      onHide={onHide}
      title="Bulk Update Attendance"
      size="xl"
      onSubmit={handleSubmit}
      submitLabel="Bulk Update"
      submitting={submitting}
      submitDisabled={submitDisabled}
    >
      <Row className="g-3">
        {companies.length > 0 && (
          <Col md={6}>
            <CompanyFilter
              options={companies}
              value={companyId}
              onChange={() => { }}
              disabled
              placeholder="Select company..."
              valueKey="id"
              labelKey={(c) => c.name || c.company_name}
            />
          </Col>
        )}

        <Col md={3} {...guideAnchor('manual-attendance.bulk.field.start_date')}>
          <Form.Group>
            <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
            <UniversalDatePicker
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              max={todayDhaka()}
              required
            />
          </Form.Group>
        </Col>

        <Col md={3} {...guideAnchor('manual-attendance.bulk.field.end_date')}>
          <Form.Group>
            <Form.Label>End Date <span className="text-danger">*</span></Form.Label>
            <UniversalDatePicker
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              max={todayDhaka()}
              required
            />
          </Form.Group>
        </Col>

        <Col md={6} {...guideAnchor('manual-attendance.bulk.field.location')}>
          <Form.Group>
            <Form.Label>Location</Form.Label>
            <UniversalSearchableDropdown
              options={locations}
              value={selectedLocation}
              onChange={(e) => handleLocationChange(e.target.value)}
              placeholder="All Locations"
              showIcon={false}
              isClearable={true}
              name="location_id"
            />
          </Form.Group>
        </Col>

        <Col md={6} {...guideAnchor('manual-attendance.bulk.field.department')}>
          <Form.Group>
            <Form.Label>Department</Form.Label>
            <UniversalSearchableDropdown
              options={departments}
              value={selectedDepartment}
              onChange={(e) => handleDepartmentChange(e.target.value)}
              placeholder="All Departments"
              showIcon={false}
              isClearable={true}
              name="department_id"
            />
          </Form.Group>
        </Col>

        <Col md={6} {...guideAnchor('manual-attendance.bulk.field.employees')}>
          <SearchableCheckboxList
            label="Select Employees"
            required
            items={formattedEmployees}
            selectedIds={selectedEmployeeIds.map(String)}
            onToggle={toggleEmployee}
            onSelectAll={handleSelectAll}
            onSearchChange={handleEmployeeSearch}
            placeholder="Search by name or ID…"
            disabled={submitting}
            maxHeight="240px"
            hasMore={hasMoreEmployees}
            onLoadMore={handleLoadMoreEmployees}
            loadMoreLoading={loadingEmployees}
            gridMinWidth="48%"
            className="mb-0"
          />
        </Col>

        <Col md={6} {...guideAnchor('manual-attendance.bulk.field.status')}>
          <Form.Group>
            <Form.Label>Status <span className="text-danger">*</span></Form.Label>
            <UniversalSearchableDropdown
              options={optionsToUse}
              value={formData.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              placeholder="Select Status"
              showIcon={false}
              name="status"
            />
          </Form.Group>
        </Col>

        {formData.status === 'on_leave' && (
          <Col md={12} {...guideAnchor('manual-attendance.bulk.field.leave_type')}>
            <Form.Group>
              <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={leaveTypes}
                value={formData.leave_id}
                onChange={(e) => setFormData((prev) => ({ ...prev, leave_id: e.target.value }))}
                placeholder="Select Leave Type"
                showIcon={false}
                name="leave_id"
              />
            </Form.Group>
          </Col>
        )}

        {isTimeFieldsRequired && (
          <>
            <Col md={6} {...guideAnchor('manual-attendance.bulk.field.check_in_time')}>
              <Form.Group>
                <Form.Label>Check In Time <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="time"
                  value={formData.check_in_time}
                  onChange={(e) => setFormData((prev) => ({ ...prev, check_in_time: e.target.value }))}
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6} {...guideAnchor('manual-attendance.bulk.field.check_out_time')}>
              <Form.Group>
                <Form.Label>Check Out Time <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="time"
                  value={formData.check_out_time}
                  onChange={(e) => setFormData((prev) => ({ ...prev, check_out_time: e.target.value }))}
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6} {...guideAnchor('manual-attendance.bulk.field.check_in_location')}>
              <Form.Group>
                <Form.Label>Check In Location</Form.Label>
                <Form.Control
                  type="text"
                  value={formData.check_in_location}
                  onChange={(e) => setFormData((prev) => ({ ...prev, check_in_location: e.target.value }))}
                  placeholder="e.g. Manual Entry"
                />
              </Form.Group>
            </Col>

            <Col md={6} {...guideAnchor('manual-attendance.bulk.field.check_out_location')}>
              <Form.Group>
                <Form.Label>Check Out Location</Form.Label>
                <Form.Control
                  type="text"
                  value={formData.check_out_location}
                  onChange={(e) => setFormData((prev) => ({ ...prev, check_out_location: e.target.value }))}
                  placeholder="e.g. Manual Entry"
                />
              </Form.Group>
            </Col>
          </>
        )}

        <Col md={12} {...guideAnchor('manual-attendance.bulk.field.remarks')}>
          <Form.Group>
            <Form.Label>Remarks</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={formData.manually_attendance_notes}
              onChange={(e) => setFormData((prev) => ({ ...prev, manually_attendance_notes: e.target.value }))}
              placeholder="Enter remarks..."
            />
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  )
}

export default CreateManualAttendanceModal
