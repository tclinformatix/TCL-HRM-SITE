'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { manualAttendanceApi } from '../utils/manualAttendanceApi'

const statusOptions = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'late', label: 'Late' },
  { value: 'half day', label: 'Half Day' },
  { value: 'on leave', label: 'On Leave' },
  { value: 'exchanged leave', label: 'Exchanged Leave' },
  { value: 'holiday', label: 'Holiday' },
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
}) => {
  const [formData, setFormData] = useState({
    employee_id: '',
    status: 'present',
    check_in_time: '',
    check_out_time: '',
    check_in_location: 'Manual Entry',
    check_out_location: 'Manual Entry',
    manually_attendance_notes: '',
    leave_id: '',
  })

  const [selectedEmployee, setSelectedEmployee] = useState(null)
  const [leaveTypes, setLeaveTypes] = useState([])
  const [locations, setLocations] = useState([])
  const [departments, setDepartments] = useState([])
  const [selectedLocation, setSelectedLocation] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('')

  useEffect(() => {
    if (show) {
      setFormData({
        employee_id: preselectedEmployee?.employee_id || '',
        status: 'present',
        check_in_time: '09:00',
        check_out_time: '18:00',
        check_in_location: 'Manual Entry',
        check_out_location: 'Manual Entry',
        manually_attendance_notes: '',
        leave_id: '',
      })
      setSelectedEmployee(null)
      setSelectedLocation(locationId || '')
      setSelectedDepartment(departmentId || '')

      if (companyId) {
        manualAttendanceApi
          .getLeaveTypes(companyId)
          .then((res) => {
            setLeaveTypes(
              (res || []).map((policy) => ({
                value: policy.id,
                label: policy.name,
              }))
            )
          })
          .catch((err) => console.error('Error loading leave types:', err))
      }
    }
  }, [show, companyId, preselectedEmployee, locationId, departmentId])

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

  const handleLocationChange = (locId) => {
    setSelectedLocation(locId)
    setSelectedDepartment('')
    setFormData((prev) => ({ ...prev, employee_id: '' }))
    setSelectedEmployee(null)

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
    setFormData((prev) => ({ ...prev, employee_id: '' }))
    setSelectedEmployee(null)
  }

  const fetchEmployees = async (search = '', page = 1, nextUrl = null) => {
    if (!companyId) return { results: [], next: null }
    if (nextUrl) {
      const urlObj = new URL(nextUrl, typeof window !== 'undefined' ? window.location.origin : undefined)
      const params = {}
      urlObj.searchParams.forEach((val, k) => {
        params[k] = val
      })
      const res = await manualAttendanceApi.getUtils(params)
      const results = (res?.employees?.results || []).map((emp) => {
        const fullName = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
          .filter(Boolean)
          .join(' ')
        return {
          ...emp,
          value: emp.employee_id,
          label: `${emp.employee_id} - ${fullName}`,
        }
      })
      return {
        results,
        next: res?.employees?.next || null,
      }
    }

    const params = {
      company_id: companyId,
      employee: 'true',
      employee_search: search,
      employees_page: page,
    }
    if (selectedLocation) {
      params.location_id = selectedLocation
    }
    if (selectedDepartment) {
      params.department_id = selectedDepartment
    }
    const res = await manualAttendanceApi.getUtils(params)
    const results = (res?.employees?.results || []).map((emp) => {
      const fullName = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
        .filter(Boolean)
        .join(' ')
      return {
        ...emp,
        value: emp.employee_id,
        label: `${emp.employee_id} - ${fullName}`,
      }
    })
    return {
      results,
      next: res?.employees?.next || null,
    }
  }

  // Clear check in/out when status changes to something where it is not applicable
  const handleStatusChange = (status) => {
    setFormData((prev) => {
      const updates = { status }
      if (['absent', 'holiday', 'on leave'].includes(status)) {
        updates.check_in_time = ''
        updates.check_out_time = ''
        updates.check_in_location = ''
        updates.check_out_location = ''
      } else {
        updates.check_in_time = prev.check_in_time || '09:00'
        updates.check_out_time = prev.check_out_time || '18:00'
        updates.check_in_location = prev.check_in_location || 'Manual Entry'
        updates.check_out_location = prev.check_out_location || 'Manual Entry'
      }
      if (status !== 'on leave') {
        updates.leave_id = ''
      }
      return { ...prev, ...updates }
    })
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
    if (!formData.employee_id) return

    const recordData = {
      employee_id: formData.employee_id,
      status: formData.status,
      check_in_time: formatTimeForAPI(formData.check_in_time),
      check_out_time: formatTimeForAPI(formData.check_out_time),
      check_in_location: formData.check_in_location || null,
      check_out_location: formData.check_out_location || null,
      manually_attendance_notes: formData.manually_attendance_notes || null,
    }

    if (formData.status === 'on leave') {
      recordData.leave_id = formData.leave_id ? Number(formData.leave_id) : null
    }

    const payload = {
      date: preselectedDate,
      company_id: Number(companyId),
      employees: [recordData],
    }

    onSubmit(payload)
  }

  const isTimeFieldsRequired = !['absent', 'holiday', 'on leave'].includes(formData.status)
  const submitDisabled =
    !formData.employee_id ||
    (formData.status === 'on leave' && !formData.leave_id) ||
    (isTimeFieldsRequired && (!formData.check_in_time || !formData.check_out_time))

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Add Manual Attendance"
      size="lg"
      onSubmit={handleSubmit}
      submitLabel="Save Attendance"
      submitting={submitting}
      submitDisabled={submitDisabled}
    >
      <Row className="g-3">
        {companies.length > 0 && (
          <Col md={6}>
            <CompanyFilter
              options={companies}
              value={companyId}
              onChange={() => {}}
              disabled
              placeholder="Select company..."
              valueKey="id"
              labelKey={(c) => c.name || c.company_name}
            />
          </Col>
        )}

        <Col md={6}>
          <Form.Group>
            <Form.Label>Date</Form.Label>
            <Form.Control type="date" value={preselectedDate} disabled />
          </Form.Group>
        </Col>

        <Col md={6}>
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

        <Col md={6}>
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

        <Col md={6}>
          <Form.Group>
            <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
            {preselectedEmployee ? (
              <Form.Control
                type="text"
                value={`${preselectedEmployee.employee_id} - ${preselectedEmployee.employee_name}`}
                disabled
              />
            ) : (
              <UniversalSearchableDropdown
                fetchOptions={fetchEmployees}
                value={formData.employee_id}
                onChange={(e, emp) => {
                  setFormData((prev) => ({ ...prev, employee_id: e.target.value }))
                  setSelectedEmployee(emp)
                }}
                initialOption={selectedEmployee}
                placeholder="Select Employee"
                showIcon={false}
                name="employee_id"
              />
            )}
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>Status <span className="text-danger">*</span></Form.Label>
            <UniversalSearchableDropdown
              options={statusOptions}
              value={formData.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              placeholder="Select Status"
              showIcon={false}
              name="status"
            />
          </Form.Group>
        </Col>

        {formData.status === 'on leave' && (
          <Col md={12}>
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
            <Col md={6}>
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

            <Col md={6}>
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

            <Col md={6}>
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

            <Col md={6}>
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

        <Col md={12}>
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
