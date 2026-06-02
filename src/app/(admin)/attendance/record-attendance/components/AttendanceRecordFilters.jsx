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
                            disabled={!selectedCompany}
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

                {/* Filter Summary */}
                {selectedCompany && selectedCompany !== '' && (
                    <div className="mt-3 pt-2 border-top">
                        <small className="text-muted">
                            <strong>Active Filters:</strong> Company: {(() => {
                                try {
                                    const company = companies.find(c => {
                                        try {
                                            return c && c.id !== undefined && c.id !== null && safeCompare(c.id, selectedCompany);
                                        } catch (e) {
                                            return false;
                                        }
                                    });
                                    return company?.name || 'Unknown';
                                } catch (e) {
                                    return 'Unknown';
                                }
                            })()}
                            {selectedLocation && selectedLocation !== '' && (() => {
                                try {
                                    const location = locations.find(l => {
                                        try {
                                            return l && l.id !== undefined && l.id !== null && safeCompare(l.id, selectedLocation);
                                        } catch (e) {
                                            return false;
                                        }
                                    });
                                    return <span> • Location: {location?.name || 'Unknown'}</span>;
                                } catch (e) {
                                    return <span> • Location: Unknown</span>;
                                }
                            })()}
                            {selectedDepartment && selectedDepartment !== '' && (() => {
                                try {
                                    const department = departments.find(d => {
                                        try {
                                            return d && d.id !== undefined && d.id !== null && safeCompare(d.id, selectedDepartment);
                                        } catch (e) {
                                            return false;
                                        }
                                    });
                                    return <span> • Department: {department?.name || 'Unknown'}</span>;
                                } catch (e) {
                                    return <span> • Department: Unknown</span>;
                                }
                            })()}
                            {selectedStatus && selectedStatus !== '' && <span> • Status: {(() => {
                                try {
                                    const status = statusChoices.find(s => s && s.value === selectedStatus);
                                    return status?.label || selectedStatus;
                                } catch (e) {
                                    return selectedStatus;
                                }
                            })()}</span>}
                            {searchTerm && searchTerm.trim() !== '' && <span> • Search: &quot;{searchTerm}&quot;</span>}
                            <span> • Showing {filteredAndSearchedRecords?.length || 0} record{(filteredAndSearchedRecords?.length || 0) !== 1 ? 's' : ''}</span>
                        </small>
                    </div>
                )}
            </Card.Body>
        </Card>
    );
};

export default AttendanceRecordFilters;
