import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Alert, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';

const PeriodicExportModal = ({
    show,
    onHide,
    companies = [],
    exportLoading = false,
    canExportExcel = false,
    onExport,
    defaultCompanyId = '',
    statusOptions = []
}) => {
    const [periodicFilters, setPeriodicFilters] = useState({
        company: '',
        employee_id: '',
        status: '',
        location_id: '',
        pay_period_id: ''
    });

    const [errorMsg, setErrorMsg] = useState('');

    const {
        fields,
        handleFilterChange: handleHookFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        {
            company: { value: periodicFilters.company, queryParamKey: 'company_id' },
            employee: {
                dependsOn: 'company',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employees',
                searchParam: 'employee_search',
                pageParam: 'employees_page',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (emp) => [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ') + ' (' + emp.employee_id + ')',
            },
            pay_period: {
                dependsOn: 'company',
                apiKey: 'pay_period',
                queryParamKey: 'pay_period_id',
                responseKey: 'payperiods',
                label: 'Pay Period',
                valueKey: 'id',
                labelKey: 'period_name',
            }
        },
        { syncUrl: false }
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');

    // Prepopulate company
    useEffect(() => {
        if (show) {
            handleClearFilters();
            setPeriodicFilters({
                company: defaultCompanyId || '',
                employee_id: '',
                status: '',
                location_id: '',
                pay_period_id: ''
            });
            setErrorMsg('');
        }
    }, [show, defaultCompanyId, handleClearFilters]);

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
        handleHookFilterChange('employee_id', e.target.value);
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
                    <CompanyFilter
                        options={companies}
                        value={periodicFilters.company}
                        onChange={handleFilterChange}
                        placeholder="Select Company"
                        name="company"
                        valueKey="id"
                        labelKey="name"
                        required
                        className="mb-3"
                    />
                </Col>

                <Col md={6}>
                    <Form.Group className="mb-3">
                        <Form.Label>Employee</Form.Label>
                        <UniversalSearchableDropdown
                            key={periodicFilters.company}
                            fetchOptions={employeeField?.fetchOptions}
                            value={periodicFilters.employee_id}
                            onChange={handleEmployeeChange}
                            placeholder={periodicFilters.company ? "Search & Select Employee..." : "Select Company First"}
                            name="employee_id"
                            showIcon={false}
                            disabled={!periodicFilters.company}
                            hasMore={employeeField?.hasMore}
                            nextUrl={employeeField?.nextUrl}
                        />
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group className="mb-3">
                        <Form.Label>Status</Form.Label>
                        <UniversalSearchableDropdown
                            options={statusOptions}
                            value={periodicFilters.status}
                            onChange={handleFilterChange}
                            placeholder="All Status"
                            name="status"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                        />
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group className="mb-3">
                        <Form.Label>Pay Period</Form.Label>
                        <UniversalSearchableDropdown
                            options={payPeriodField?.options || []}
                            value={periodicFilters.pay_period_id}
                            onChange={(e) => {
                                handleFilterChange(e);
                                handleHookFilterChange('pay_period_id', e.target.value);
                            }}
                            placeholder={payPeriodField?.loading ? "Loading pay periods..." : "All Periods"}
                            name="pay_period_id"
                            showIcon={false}
                            disabled={!periodicFilters.company || payPeriodField?.loading}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default PeriodicExportModal;
