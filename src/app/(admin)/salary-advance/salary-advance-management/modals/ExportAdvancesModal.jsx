import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Alert, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';

const ExportAdvancesModal = ({
    show,
    onHide,
    companies = [],
    locations = [],
    exportLoading = false,
    canExportExcel = false,
    onExport,
    defaultCompanyId = ''
}) => {
    const [exportFilters, setExportFilters] = useState({
        company_id: '',
        employee_id: '',
        status: '',
        start_date: '',
        end_date: '',
        location_id: '',
        detailed_breakdown: false
    });

    const today = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (show) {
            setExportFilters({
                company_id: defaultCompanyId || '',
                employee_id: '',
                status: '',
                start_date: '',
                end_date: '',
                location_id: '',
                detailed_breakdown: false
            });
        }
    }, [show, defaultCompanyId]);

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

    const handleEmployeeChange = (e) => {
        setExportFilters(prev => ({
            ...prev,
            employee_id: e.target.value
        }));
    };

    const handleCheckboxChange = (e) => {
        const { name, checked } = e.target;
        setExportFilters(prev => ({
            ...prev,
            [name]: checked
        }));
    };

    const handleClearFilters = () => {
        setExportFilters({
            company_id: defaultCompanyId || '',
            employee_id: '',
            status: '',
            start_date: '',
            end_date: '',
            location_id: '',
            detailed_breakdown: false
        });
    };

    const filteredLocations = useMemo(() => {
        if (!exportFilters.company_id) return [];
        return locations.filter(loc => String(loc.company) === String(exportFilters.company_id));
    }, [locations, exportFilters.company_id]);

    const handleFetchEmployees = async (search = '', page = 1, nextUrl = null) => {
        if (!exportFilters.company_id) return { results: [], next: null };
        
        let params = {
            company_id: exportFilters.company_id,
            employee: 'true',
        };

        if (exportFilters.location_id) {
            params.location_id = exportFilters.location_id; // Pass location if selected
        }

        if (nextUrl) {
            try {
                const url = new URL(nextUrl);
                params.employees_page = url.searchParams.get('employees_page') || page;
            } catch (e) {
                params.employees_page = page;
            }
        } else {
            params.employees_page = page;
        }

        if (search) {
            params.employee_search = search;
        }

        const res = await salaryAdvanceApi.getUtils(params);
        return {
            results: (res.employees?.results || []).map(emp => ({
                value: emp.employee_id,
                label: [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ') + ' (' + emp.employee_id + ')'
            })),
            next: res.employees?.next
        };
    };

    const handleExport = (format) => {
        onExport(format, exportFilters);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Export Salary Advances Report"
            size="lg"
            showSubmit={false}
            cancelLabel="Cancel"
            footerActions={
                <>
                    <AppButton variant="outline-secondary" className="me-auto" onClick={handleClearFilters}>
                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                        Clear Filters
                    </AppButton>
                    <AppButton variant="secondary" onClick={onHide}>
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        onClick={() => handleExport('pdf')}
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
                            onClick={() => handleExport('excel')}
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
                </>
            }
        >
            <Form>
                <Row className="g-3">
                    <Col md={12}>
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-info fs-16" style={{ verticalAlign: 'middle' }} />
                            Fill in the filters below to generate your report. PDF export is always available, Excel export requires additional permission.
                        </Alert>
                    </Col>

                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                            <UniversalSearchableDropdown
                                options={companies.map((c) => ({ value: c.id, label: c.name }))}
                                value={exportFilters.company_id}
                                onChange={handleFilterChange}
                                placeholder="Select Company"
                                name="company_id"
                                showIcon={false}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Location (Optional)</Form.Label>
                            <UniversalSearchableDropdown
                                options={filteredLocations.map((l) => ({ value: l.id, label: l.name }))}
                                value={exportFilters.location_id}
                                onChange={handleFilterChange}
                                placeholder="All Locations"
                                name="location_id"
                                showIcon={false}
                                disabled={!exportFilters.company_id}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Employee</Form.Label>
                            <UniversalSearchableDropdown
                                key={exportFilters.company_id + exportFilters.location_id}
                                fetchOptions={handleFetchEmployees}
                                value={exportFilters.employee_id}
                                onChange={handleEmployeeChange}
                                placeholder={exportFilters.company_id ? "Search & Select Employee..." : "Select Company First"}
                                name="employee_id"
                                showIcon={false}
                                disabled={!exportFilters.company_id}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Status (Optional)</Form.Label>
                            <UniversalSearchableDropdown
                                options={[
                                    { value: 'PENDING', label: 'Pending' },
                                    { value: 'APPROVED', label: 'Approved' },
                                    { value: 'PAID', label: 'Paid' },
                                    { value: 'RECOVERED', label: 'Recovered' },
                                    { value: 'REJECTED', label: 'Rejected' },
                                    { value: 'CANCELLED', label: 'Cancelled' }
                                ]}
                                value={exportFilters.status}
                                onChange={handleFilterChange}
                                placeholder="All Status"
                                name="status"
                                showIcon={false}
                            />
                        </Form.Group>
                    </Col>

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

                    <Col md={12}>
                        <Form.Group className="mb-0">
                            <Form.Check
                                type="checkbox"
                                id="detailed-breakdown"
                                name="detailed_breakdown"
                                label="Detailed Breakdown"
                                checked={exportFilters.detailed_breakdown}
                                onChange={handleCheckboxChange}
                            />
                            <Form.Text className="text-muted d-block mt-1">
                                Includes installment-wise and transaction-level details in the export.
                            </Form.Text>
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default ExportAdvancesModal;
