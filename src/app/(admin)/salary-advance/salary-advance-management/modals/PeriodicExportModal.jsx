import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Alert, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';

const PeriodicExportModal = ({
    show,
    onHide,
    companies = [],
    exportLoading = false,
    canExportExcel = false,
    onExport,
    defaultCompanyId = ''
}) => {
    const [periodicFilters, setPeriodicFilters] = useState({
        company: '',
        employee_id: '',
        status: '',
        location_id: '',
        pay_period_id: ''
    });

    const [payPeriods, setPayPeriods] = useState([]);
    const [payPeriodsLoading, setPayPeriodsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    // Prepopulate company
    useEffect(() => {
        if (show) {
            setPeriodicFilters({
                company: defaultCompanyId || '',
                employee_id: '',
                status: '',
                location_id: '',
                pay_period_id: ''
            });
            setPayPeriods([]);
            setErrorMsg('');
        }
    }, [show, defaultCompanyId]);

    // Fetch pay periods when company changes
    useEffect(() => {
        if (periodicFilters.company) {
            let active = true;
            (async () => {
                setPayPeriodsLoading(true);
                try {
                    const res = await salaryAdvanceApi.getUtils({ company_id: periodicFilters.company });
                    if (active) {
                        setPayPeriods(res.payperiods || []);
                    }
                } catch (e) {
                    if (active) {
                        setErrorMsg('Failed to load pay periods for the selected company.');
                    }
                } finally {
                    if (active) {
                        setPayPeriodsLoading(false);
                    }
                }
            })();
            return () => {
                active = false;
            };
        } else {
            setPayPeriods([]);
        }
    }, [periodicFilters.company]);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        if (name === "company") {
            setPeriodicFilters(prev => ({
                ...prev,
                company: value,
                pay_period_id: '',
                employee_id: ''
            }));
            setErrorMsg('');
        } else {
            setPeriodicFilters(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const handleEmployeeChange = (e) => {
        setPeriodicFilters(prev => ({
            ...prev,
            employee_id: e.target.value
        }));
    };

    const handleFetchEmployees = async (search = '', page = 1, nextUrl = null) => {
        if (!periodicFilters.company) return { results: [], next: null };
        
        let params = {
            company_id: periodicFilters.company,
            employee: 'true',
        };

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
        if (!periodicFilters.company) {
            setErrorMsg('Please select a company.');
            return;
        }
        setErrorMsg('');
        onExport(format, {
            company_id: periodicFilters.company,
            employee_id: periodicFilters.employee_id,
            status: periodicFilters.status,
            location_id: periodicFilters.location_id,
            pay_period_id: periodicFilters.pay_period_id
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Export Salary Advance Periodic Breakdown"
            size="lg"
            showSubmit={false}
            cancelLabel="Cancel"
            footerActions={
                <>
                    <AppButton variant="secondary" onClick={onHide} disabled={exportLoading}>
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="danger"
                        onClick={() => handleExport('pdf')}
                        disabled={exportLoading || !periodicFilters.company}
                    >
                        {exportLoading ? (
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
                            onClick={() => handleExport('excel')}
                            disabled={exportLoading || !periodicFilters.company}
                        >
                            {exportLoading ? (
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
                </>
            }
        >
            {errorMsg && (
                <Alert variant="danger" dismissible onClose={() => setErrorMsg('')}>
                    <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                    {errorMsg}
                </Alert>
            )}

            <Alert variant="info" className="mb-3">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-info fs-16" style={{ verticalAlign: 'middle' }} />
                This report shows past recoveries and upcoming recovery schedules for each employee salary advance.
            </Alert>

            <Row className="g-3">
                <Col md={6}>
                    <Form.Group className="mb-3">
                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                        <UniversalSearchableDropdown
                            options={companies.map(company => ({ value: company.id, label: company.name }))}
                            value={periodicFilters.company}
                            onChange={handleFilterChange}
                            placeholder="Select Company"
                            name="company"
                            showIcon={false}
                        />
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group className="mb-3">
                        <Form.Label>Employee</Form.Label>
                        <UniversalSearchableDropdown
                            key={periodicFilters.company}
                            fetchOptions={handleFetchEmployees}
                            value={periodicFilters.employee_id}
                            onChange={handleEmployeeChange}
                            placeholder={periodicFilters.company ? "Search & Select Employee..." : "Select Company First"}
                            name="employee_id"
                            showIcon={false}
                            disabled={!periodicFilters.company}
                        />
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group className="mb-3">
                        <Form.Label>Status</Form.Label>
                        <UniversalSearchableDropdown
                            options={[
                                { value: 'PENDING', label: 'Pending' },
                                { value: 'APPROVED', label: 'Approved' },
                                { value: 'PAID', label: 'Paid' },
                                { value: 'RECOVERED', label: 'Recovered' },
                                { value: 'REJECTED', label: 'Rejected' }
                            ]}
                            value={periodicFilters.status}
                            onChange={handleFilterChange}
                            placeholder="All Status"
                            name="status"
                            showIcon={false}
                        />
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group className="mb-3">
                        <Form.Label>Pay Period</Form.Label>
                        <UniversalSearchableDropdown
                            options={payPeriods.map(period => ({ value: period.id, label: period.period_name }))}
                            value={periodicFilters.pay_period_id}
                            onChange={handleFilterChange}
                            placeholder={payPeriodsLoading ? "Loading pay periods..." : "All Periods"}
                            name="pay_period_id"
                            showIcon={false}
                            disabled={!periodicFilters.company || payPeriodsLoading}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default PeriodicExportModal;
