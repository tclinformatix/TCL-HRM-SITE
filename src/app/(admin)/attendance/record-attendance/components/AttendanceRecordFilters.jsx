import React from 'react';
import { Card, Row, Col, Form } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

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
    return (
        <Card className="mb-3 shadow-none border animate__animated animate__fadeIn">
            <Card.Body className="py-3">
                <div className="d-flex align-items-center gap-2 mb-3">
                    <IconifyIcon icon="solar:filter-broken" className="fs-20 text-primary" />
                    <span className="fw-semibold text-dark">Filters</span>
                </div>
                
                <Row className="g-3 align-items-end">
                    <Col md={3}>
                        <UniversalSearchableDropdown
                            label={<span className="small d-block mb-1">Company <span className="text-danger">*</span></span>}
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
                    <Col md={2}>
                        <UniversalSearchableDropdown
                            label={<span className="small d-block mb-1">Location</span>}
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
                    <Col md={2}>
                        <UniversalSearchableDropdown
                            label={<span className="small d-block mb-1">Department</span>}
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
                            label={<span className="small d-block mb-1">Status</span>}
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
                    <Col md={3}>
                        <Form.Group>
                            <Form.Label className="small mb-1">Date</Form.Label>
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
            </Card.Body>
        </Card>
    );
};

export default AttendanceRecordFilters;
