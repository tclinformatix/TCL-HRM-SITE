import React, { useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';

const AttendanceRecordFilters = ({
    companyOptions = [],
    selectedCompany = '',
    onCompanyChange,
    
    locationOptions = [],
    selectedLocation = '',
    onLocationChange,
    
    departmentOptions = [],
    selectedDepartment = '',
    onDepartmentChange,
    
    statusChoices = [],
    selectedStatus = '',
    onStatusChange,
    
    selectedDate = '',
    onDateChange,
    loadingAttendance = false,
    
    companies = [],
    locations = [],
    departments = [],
    searchTerm = '',
    filteredAndSearchedRecords = [],
    safeCompare
}) => {
    const activeFilterCount = useMemo(() => {
        return [selectedLocation, selectedDepartment, selectedStatus, selectedDate].filter(Boolean).length
    }, [selectedLocation, selectedDepartment, selectedStatus, selectedDate])

    return (
        <FilterContainer activeFilterCount={activeFilterCount}>
            <Row className="g-3 align-items-end">
                <Col md={3}>
                    <UniversalSearchableDropdown
                        label="Company"
                        required
                        options={companyOptions}
                        value={selectedCompany}
                        onChange={onCompanyChange}
                        placeholder="Select Company"
                        valueKey="value"
                        labelKey="label"
                        showIcon={false}
                        compact
                    />
                </Col>
                <Col md>
                    <UniversalSearchableDropdown
                        label="Location"
                        options={locationOptions}
                        value={selectedLocation}
                        onChange={onLocationChange}
                        placeholder="All Locations"
                        valueKey="value"
                        labelKey="label"
                        disabled={!selectedCompany}
                        showIcon={false}
                        compact
                    />
                </Col>
                <Col md>
                    <UniversalSearchableDropdown
                        label="Department"
                        options={departmentOptions}
                        value={selectedDepartment}
                        onChange={onDepartmentChange}
                        placeholder="All Departments"
                        valueKey="value"
                        labelKey="label"
                        disabled={!selectedLocation}
                        showIcon={false}
                        compact
                    />
                </Col>
                <Col md={2}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={statusChoices}
                        value={selectedStatus}
                        onChange={onStatusChange}
                        placeholder="All Status"
                        valueKey="value"
                        labelKey="label"
                        showIcon={false}
                        compact
                    />
                </Col>
                <Col md={2}>
                    <Form.Group>
                        <Form.Label className="mb-2">Date</Form.Label>
                        <Form.Control
                            type="date"
                            value={selectedDate}
                            onChange={onDateChange}
                            max={new Date().toISOString().split('T')[0]}
                            disabled={loadingAttendance}
                            style={{ height: '38px' }}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default AttendanceRecordFilters;
