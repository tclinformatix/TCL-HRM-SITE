'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Form, Row, Col, Alert, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import SearchableEmployeeDropdown from './SearchableEmployeeDropdown';

/**
 * ExportModal Component
 * Modal for exporting loan reports with filters
 */
const ExportModal = ({
    show,
    onHide,
    companies,
    employees,
    loanTypes,
    locations,
    exportFilters,
    setExportFilters,
    exportLoading,
    onExportPDF,
    onExportExcel,
    canExportExcel,
    getFilteredLocations,
    today
}) => {
    const handleFilterChange = (e) => {
        const { name, value } = e.target;

        if (name === "company_id") {
            setExportFilters(prev => ({
                ...prev,
                company_id: value,
                employee_id: "",
                location_id: ""
            }));
        } else if (name === "location_id") {
            setExportFilters(prev => ({
                ...prev,
                location_id: value,
                employee_id: ""
            }));
        } else {
            setExportFilters(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const clearFilters = () => {
        setExportFilters({
            company_id: '',
            employee_id: '',
            status: '',
            start_date: '',
            end_date: '',
            location_id: '',
            loan_type_id: ''
        });
    };

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:download-minimalistic-broken" className="me-2" />
                    Export Loan Report
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Form>
                    <Row className="g-3">
                        <Col md={12}>
                            <Alert variant="info">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                Fill in the filters below to generate your report. PDF export is always available,
                                Excel export requires additional permission.
                            </Alert>
                        </Col>

                        {/* Company */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    name="company_id"
                                    value={exportFilters.company_id}
                                    onChange={handleFilterChange}
                                    required
                                >
                                    <option value="">Select Company</option>
                                    {companies.map((company) => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {/* Location */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Location (Optional)</Form.Label>
                                <Form.Select
                                    name="location_id"
                                    value={exportFilters.location_id}
                                    onChange={handleFilterChange}
                                    disabled={!exportFilters.company_id}
                                >
                                    <option value="">All Locations</option>
                                    {getFilteredLocations().map((location) => (
                                        <option key={location.id} value={location.id}>
                                            {location.name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    Select location to filter employees
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        {/* Employee */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Employee (Optional)</Form.Label>
                                <SearchableEmployeeDropdown
                                    employees={employees}
                                    value={exportFilters.employee_id}
                                    onChange={(e) => setExportFilters({ ...exportFilters, employee_id: e.target.value })}
                                    placeholder="All Employees"
                                    name="employee_id"
                                />
                            </Form.Group>
                        </Col>

                        {/* Loan Type */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Loan Type (Optional)</Form.Label>
                                <Form.Select
                                    name="loan_type_id"
                                    value={exportFilters.loan_type_id}
                                    onChange={handleFilterChange}
                                >
                                    <option value="">All Loan Types</option>
                                    {loanTypes.map((type) => (
                                        <option key={type.id} value={type.id}>
                                            {type.loan_name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {/* Status */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Status (Optional)</Form.Label>
                                <Form.Select
                                    name="status"
                                    value={exportFilters.status}
                                    onChange={handleFilterChange}
                                >
                                    <option value="">All Status</option>
                                    <option value="PENDING">Pending</option>
                                    <option value="APPROVED">Approved</option>
                                    <option value="REJECTED">Rejected</option>
                                    <option value="ACTIVE">Active</option>
                                    <option value="COMPLETED">Completed</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {/* Start Date */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Start Date (Optional)</Form.Label>
                                <Form.Control
                                    type="date"
                                    name="start_date"
                                    value={exportFilters.start_date}
                                    onChange={handleFilterChange}
                                    max={today}
                                />
                            </Form.Group>
                        </Col>

                        {/* End Date */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>End Date (Optional)</Form.Label>
                                <Form.Control
                                    type="date"
                                    name="end_date"
                                    value={exportFilters.end_date}
                                    onChange={handleFilterChange}
                                    max={today}
                                    min={exportFilters.start_date || undefined}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Form>
            </Modal.Body>
            <Modal.Footer>
                <AppButton variant="secondary" onClick={clearFilters}>
                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                    Clear Filters
                </AppButton>
                <AppButton variant="secondary" onClick={onHide}>
                    Cancel
                </AppButton>
                <AppButton
                    variant="primary"
                    onClick={onExportPDF}
                    disabled={exportLoading || !exportFilters.company_id}
                >
                    {exportLoading ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-1" />
                            Exporting...
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                            Export PDF
                        </>
                    )}
                </AppButton>
                {canExportExcel && (
                    <AppButton
                        variant="success"
                        onClick={onExportExcel}
                        disabled={exportLoading || !exportFilters.company_id}
                    >
                        {exportLoading ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-1" />
                                Exporting...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                                Export Excel
                            </>
                        )}
                    </AppButton>
                )}
            </Modal.Footer>
        </Modal>
    );
};

export default ExportModal;