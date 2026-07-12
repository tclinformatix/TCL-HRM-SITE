'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Form, Row, Col, Alert, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import SearchableEmployeeDropdown from './SearchableEmployeeDropdown';

/**
 * PeriodicExportModal Component
 * Modal for exporting loan period details with breakdown
 */
const PeriodicExportModal = ({
    show,
    onHide,
    companies,
    employees,
    locations,
    payPeriods,
    periodicExportFilters,
    setPeriodicExportFilters,
    periodicExportLoading,
    periodicExportError,
    setPeriodicExportError,
    onExportPDF,
    onExportExcel,
    canExportExcel,
    getFilteredLocations
}) => {
    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        
        if (name === "company") {
            setPeriodicExportFilters(prev => ({
                ...prev,
                company: value,
                pay_period_id: '',
                location_id: '',
                employee_id: ''
            }));
        } else {
            setPeriodicExportFilters(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    return (
        <Modal show={show} onHide={onHide} centered size="lg">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                    Export Loan Periodic Breakdown
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {periodicExportError && (
                    <Alert variant="danger" dismissible onClose={() => setPeriodicExportError('')}>
                        <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                        {periodicExportError}
                    </Alert>
                )}

                <Alert variant="info" className="mb-3">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    This report shows past repayments and upcoming repayment schedules for each employee loan.
                </Alert>

                <Row>
                    {/* Company */}
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={periodicExportFilters.company}
                                onChange={(e) => handleFilterChange({
 target: {
 name: 'company',
value: e.target.value 
} 
})}
                                required
                                isInvalid={!periodicExportFilters.company && periodicExportError}
                            >
                                <option value="">Select Company</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Col>

                    {/* Location */}
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Location (Optional)</Form.Label>
                            <Form.Select
                                name="location_id"
                                value={periodicExportFilters.location_id}
                                onChange={handleFilterChange}
                                disabled={!periodicExportFilters.company}
                            >
                                <option value="">All Locations</option>
                                {getFilteredLocations(periodicExportFilters.company).map((location) => (
                                    <option key={location.id} value={location.id}>
                                        {location.name}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Col>

                    {/* Employee */}
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Employee (Optional)</Form.Label>
                            <SearchableEmployeeDropdown
                                employees={employees}
                                value={periodicExportFilters.employee_id}
                                onChange={(e) => setPeriodicExportFilters({
 ...periodicExportFilters,
employee_id: e.target.value 
})}
                                placeholder="All Employees"
                                name="employee_id"
                            />
                        </Form.Group>
                    </Col>

                    {/* Status */}
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Status (Optional)</Form.Label>
                            <Form.Select
                                value={periodicExportFilters.status}
                                onChange={(e) => setPeriodicExportFilters({
 ...periodicExportFilters,
status: e.target.value 
})}
                            >
                                <option value="">All Status</option>
                                <option value="PENDING">Pending</option>
                                <option value="APPROVED">Approved</option>
                                <option value="ACTIVE">Active</option>
                                <option value="COMPLETED">Completed</option>
                            </Form.Select>
                        </Form.Group>
                    </Col>

                    {/* Pay Period */}
                    <Col md={12}>
                        <Form.Group className="mb-3">
                            <Form.Label>Pay Period (Optional)</Form.Label>
                            <Form.Select
                                value={periodicExportFilters.pay_period_id}
                                onChange={(e) => setPeriodicExportFilters({
 ...periodicExportFilters,
pay_period_id: e.target.value 
})}
                                disabled={!periodicExportFilters.company}
                            >
                                <option value="">All Periods</option>
                                {payPeriods.map(period => (
                                    <option key={period.id} value={period.id}>
                                        {period.period_name}
                                    </option>
                                ))}
                            </Form.Select>
                            <Form.Text className="text-muted">
                                Show repayments up to selected period
                            </Form.Text>
                        </Form.Group>
                    </Col>
                </Row>
            </Modal.Body>
            <Modal.Footer>
                <AppButton variant="secondary" onClick={onHide} disabled={periodicExportLoading}>
                    Cancel
                </AppButton>
                <AppButton
                    variant="danger"
                    onClick={onExportPDF}
                    disabled={periodicExportLoading || !periodicExportFilters.company}
                >
                    {periodicExportLoading ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-2" />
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
                        disabled={periodicExportLoading || !periodicExportFilters.company}
                    >
                        {periodicExportLoading ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Exporting...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:file-check-broken" className="me-1" />
                                Export Excel
                            </>
                        )}
                    </AppButton>
                )}
            </Modal.Footer>
        </Modal>
    );
};

export default PeriodicExportModal;