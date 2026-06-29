import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { Row, Col, Form, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterContainer from '@/components/ui/FilterContainer'
import { hrLeaveRequestsApi } from '../utils/hrLeaveRequestsApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'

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

  // Memoize option lists without the default "All" choices
  const locationOptions = useOpt(locations, 'id', 'name')

  const statusOptionsWithAll = useOpt(statusOptions, 'value', 'label')

  const leaveTypeOptions = useOpt(leaveTypes, 'id', 'leave_type')

  const employeeOptions = useMemo(() => {
    return employees
  }, [employees])

  const activeFilterCount = useMemo(() => {
    return [
      selectedLocation,
      selectedStatus,
      selectedLeaveType,
      selectedEmployee,
      startDate,
      endDate
    ].filter(Boolean).length
  }, [selectedLocation, selectedStatus, selectedLeaveType, selectedEmployee, startDate, endDate])

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      {/* Filters Grid */}
      <Row className="g-3 align-items-end">
        {/* Company Filter */}
        <Col md={3} sm={6}>
          <UniversalSearchableDropdown
            label="Company"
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
            label="Location"
            options={locationOptions}
            value={selectedLocation}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="Select Location"
            valueKey="value"
            labelKey="label"
            disabled={!selectedCompany}
            showIcon={false}
            compact
          />
        </Col>

        {/* Status Filter */}
        <Col md={3} sm={6}>
          <UniversalSearchableDropdown
            label="Status"
            options={statusOptionsWithAll}
            value={selectedStatus}
            onChange={(e) => onStatusChange(e.target.value)}
            placeholder="Select Status"
            valueKey="value"
            labelKey="label"
            showIcon={false}
            compact
          />
        </Col>

        {/* Leave Type Filter */}
        <Col md={3} sm={6}>
          <UniversalSearchableDropdown
            label="Leave Type"
            options={leaveTypeOptions}
            value={selectedLeaveType}
            onChange={(e) => onLeaveTypeChange(e.target.value)}
            placeholder="Select Leave Type"
            valueKey="value"
            labelKey="label"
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
            label="Employee"
            options={employeeOptions}
            value={selectedEmployee}
            onChange={(e) => onEmployeeChange(e.target.value)}
            placeholder="Select Employee"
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
            <Form.Label className="mb-2">Start Date</Form.Label>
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
            <Form.Label className="mb-2">End Date</Form.Label>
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

      {/* Action Buttons Row */}
      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 pb-1">
          {loading && <Spinner animation="border" size="sm" variant="primary" className="me-2" />}

          {canCreate && onCreateRequest && (
            <AppButton
              variant="primary"
              size="sm"
              onClick={onCreateRequest}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1 px-3 shadow-sm"
            >
              <IconifyIcon icon="solar:plus-broken" className="fs-16" /> Create Request
            </AppButton>
          )}

          {selectedCompany && onBulkDownload && (
            <AppButton
              variant="outline-primary"
              size="sm"
              onClick={onBulkDownload}
              disabled={downloadingBulkPDF}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1 px-3"
            >
              {downloadingBulkPDF ? (
                <>
                  <Spinner animation="border" size="sm" />
                  Downloading...
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:download-minimalistic-bold" className="fs-16" />
                  Bulk Download
                </>
              )}
            </AppButton>
          )}

          <AppButton
            variant="outline-secondary"
            size="sm"
            onClick={onResetFilter}
            disabled={!canResetFilter}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1 px-3 border-dashed"
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </AppButton>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default HrLeaveRequestsFilters
