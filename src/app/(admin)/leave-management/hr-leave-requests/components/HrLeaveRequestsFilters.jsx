import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { Card, Row, Col, Button, Form, Spinner, InputGroup } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { hrLeaveRequestsApi } from '../utils/hrLeaveRequestsApi'
import { showToast } from '@/utils/toast'

const HrLeaveRequestsFilters = ({
  selectedCompany,
  onCompanyChange,
  selectedLocation,
  onLocationChange,
  selectedStatus,
  onStatusChange,
  selectedLeaveType,
  onLeaveTypeChange,
  selectedEmployee,
  onEmployeeChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  onResetFilter,
  canResetFilter,
  canCreate = false,
  onCreateRequest,
  downloadingBulkPDF = false,
  onBulkDownload,
}) => {
  // Option States
  const [companies, setCompanies] = useState([])
  const [locations, setLocations] = useState([])
  const [statusOptions, setStatusOptions] = useState([])
  const [leaveTypes, setLeaveTypes] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(false)

  // 1. Initial Load of Companies (API call without company_id)
  useEffect(() => {
    const fetchInitialUtils = async () => {
      try {
        setLoading(true)
        const data = await hrLeaveRequestsApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        // Populate default status list if available
        if (data.leave_status) {
          const statusList = Object.entries(data.leave_status).map(([key, val]) => ({
            value: key,
            label: val,
          }))
          setStatusOptions(statusList)
        }
      } catch (err) {
        showToast(err.message || 'Failed to load initial filter options', 'danger')
      } finally {
        setLoading(false)
      }
    }

    fetchInitialUtils()
  }, [])

  // Auto-select first company when companies are loaded
  useEffect(() => {
    if (companies.length > 0 && !selectedCompany) {
      onCompanyChange(companies[0].id.toString())
    }
  }, [companies, selectedCompany, onCompanyChange])

  // 2. Fetch full options when selectedCompany is set (API call with company_id)
  useEffect(() => {
    if (!selectedCompany) {
      setLocations([])
      setLeaveTypes([])
      setEmployees([])
      return
    }

    const fetchCompanyUtils = async () => {
      try {
        setLoading(true)
        const data = await hrLeaveRequestsApi.getUtils({ company_id: selectedCompany })

        // Populate locations
        if (data.locations) {
          setLocations(data.locations)
        }

        // Populate status options
        if (data.leave_status) {
          const statusList = Object.entries(data.leave_status).map(([key, val]) => ({
            value: key,
            label: val,
          }))
          setStatusOptions(statusList)
        }

        // Populate leave types
        if (data.leave_type) {
          setLeaveTypes(data.leave_type)
        }

        // Populate employees
        if (data.employees) {
          const formattedEmployees = data.employees.map((emp) => ({
            value: emp.employee_id,
            label: `${emp.employee_full_name} (${emp.employee_id})`,
            ...emp,
          }))
          setEmployees(formattedEmployees)
        }
      } catch (err) {
        showToast(err.message || 'Failed to load company specific filter options', 'danger')
      } finally {
        setLoading(false)
      }
    }

    fetchCompanyUtils()
  }, [selectedCompany])

  // Memoize option lists to prepend a default "All" choice
  const locationOptions = useMemo(() => {
    return [
      { id: '', name: 'All Locations' },
      ...locations.map((loc) => ({ id: loc.name, name: loc.name })),
    ]
  }, [locations])

  const statusOptionsWithAll = useMemo(() => {
    return [
      { value: '', label: 'All Statuses' },
      ...statusOptions,
    ]
  }, [statusOptions])

  const leaveTypeOptions = useMemo(() => {
    return [
      { id: '', leave_type: 'All Leave Types' },
      ...leaveTypes.map((t) => ({ id: t.leave_type, leave_type: t.leave_type })),
    ]
  }, [leaveTypes])

  const employeeOptions = useMemo(() => {
    return [
      { value: '', label: 'All Employees' },
      ...employees,
    ]
  }, [employees])

  return (
    <Card className="mb-3 border shadow-sm animate__animated animate__fadeIn">
      <Card.Body className="py-3 px-4">
        {/* Header section with title and global actions */}
        <Row className="align-items-center g-2 mb-3">
          <Col md={6}>
            <div className="d-flex align-items-center gap-2">
              <div className="bg-primary-subtle p-2 rounded text-primary d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:filter-broken" className="fs-20" />
              </div>
              <div>
                <h5 className="mb-0 fw-bold text-dark fs-16">Search Filters</h5>
                <p className="text-muted mb-0 fs-12">Filter and manage leave requests effectively</p>
              </div>
              {loading && <Spinner animation="border" size="sm" variant="primary" className="ms-2" />}
            </div>
          </Col>
          <Col md={6} className="d-flex justify-content-end gap-2">
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={onResetFilter}
              disabled={!canResetFilter}
              className="d-flex align-items-center px-3 border-dashed"
            >
              <IconifyIcon icon="solar:restart-broken" className="me-1fs-16" /> Reset
            </Button>
            {selectedCompany && onBulkDownload && (
              <Button
                variant="outline-primary"
                size="sm"
                onClick={onBulkDownload}
                disabled={downloadingBulkPDF}
                className="d-flex align-items-center px-3"
              >
                {downloadingBulkPDF ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-1" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <IconifyIcon icon="solar:download-minimalistic-bold" className="me-1 fs-16" />
                    Bulk Download
                  </>
                )}
              </Button>
            )}
            {canCreate && onCreateRequest && (
              <Button
                variant="primary"
                size="sm"
                onClick={onCreateRequest}
                className="d-flex align-items-center px-3 shadow-sm"
              >
                <IconifyIcon icon="solar:plus-broken" className="me-1 fs-16" /> Create Request
              </Button>
            )}
          </Col>
        </Row>

        <hr className="my-2 opacity-10" />

        {/* Filters Grid */}
        <Row className="g-3 align-items-end mt-1">
          {/* Company Filter */}
          <Col md={3} sm={6}>
            <UniversalSearchableDropdown
              label={<span className="d-block fs-12 fw-bold text-muted text-uppercase mb-2">Company</span>}
              options={companies}
              value={selectedCompany}
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select Company"
              valueKey="id"
              labelKey="name"
              showIcon={false}
              compact
            />
          </Col>

          {/* Location Filter */}
          <Col md={3} sm={6}>
            <UniversalSearchableDropdown
              label={<span className="d-block fs-12 fw-bold text-muted text-uppercase mb-2">Location</span>}
              options={locationOptions}
              value={selectedLocation}
              onChange={(e) => onLocationChange(e.target.value)}
              placeholder="All Locations"
              valueKey="id"
              labelKey="name"
              disabled={!selectedCompany}
              showIcon={false}
              compact
            />
          </Col>

          {/* Status Filter */}
          <Col md={3} sm={6}>
            <UniversalSearchableDropdown
              label={<span className="d-block fs-12 fw-bold text-muted text-uppercase mb-2">Status</span>}
              options={statusOptionsWithAll}
              value={selectedStatus}
              onChange={(e) => onStatusChange(e.target.value)}
              placeholder="All Statuses"
              valueKey="value"
              labelKey="label"
              showIcon={false}
              compact
            />
          </Col>

          {/* Leave Type Filter */}
          <Col md={3} sm={6}>
            <UniversalSearchableDropdown
              label={<span className="d-block fs-12 fw-bold text-muted text-uppercase mb-2">Leave Type</span>}
              options={leaveTypeOptions}
              value={selectedLeaveType}
              onChange={(e) => onLeaveTypeChange(e.target.value)}
              placeholder="All Leave Types"
              valueKey="id"
              labelKey="leave_type"
              disabled={!selectedCompany}
              showIcon={false}
              compact
            />
          </Col>
        </Row>

        <Row className="g-3 align-items-end mt-2">
          {/* Employee Filter */}
          <Col md={3} sm={6}>
            <UniversalSearchableDropdown
              label={<span className="d-block fs-12 fw-bold text-muted text-uppercase mb-2">Employee</span>}
              options={employeeOptions}
              value={selectedEmployee}
              onChange={(e) => onEmployeeChange(e.target.value)}
              placeholder="All Employees"
              valueKey="value"
              labelKey="label"
              disabled={!selectedCompany}
              showIcon
              icon="solar:user-broken"
              compact
            />
          </Col>

          {/* Date range filters */}
          <Col md={3} sm={6}>
            <Form.Group>
              <Form.Label className="fs-12 fw-bold text-muted text-uppercase mb-2">Start Date</Form.Label>
              <Form.Control
                type="date"
                size="sm"
                value={startDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                style={{ height: '38px' }}
              />
            </Form.Group>
          </Col>

          <Col md={3} sm={6}>
            <Form.Group>
              <Form.Label className="fs-12 fw-bold text-muted text-uppercase mb-2">End Date</Form.Label>
              <Form.Control
                type="date"
                size="sm"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => onEndDateChange(e.target.value)}
                style={{ height: '38px' }}
              />
            </Form.Group>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  )
}

export default HrLeaveRequestsFilters
