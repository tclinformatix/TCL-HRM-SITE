'use client';

import React, { useState, useMemo } from 'react';
import { Form, Row, Col, Modal } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import ExportDropdown from '@/components/ui/ExportDropdown';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';

const ExportSalaryAdvancePeriodicBreakdownModal = ({
    show,
    onHide,
    companies = [],
    preselectedCompany = '',
    preselectedFilters = {},
    onExport,
    exportFormat = null,
    canExcelExport = false,
}) => {
    // 1. Local selection states initialized with props
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany || '');
    const [selectedLocation, setSelectedLocation] = useState(preselectedFilters?.location_id || '');
    const [selectedEmployee, setSelectedEmployee] = useState(preselectedFilters?.employee_id || '');
    const [selectedStatus, setSelectedStatus] = useState(preselectedFilters?.status || '');
    const [selectedPayPeriod, setSelectedPayPeriod] = useState(preselectedFilters?.pay_period_id || '');

    // 2. Cascading dropdown schema inside the modal
    const dropdownConfig = useMemo(() => ({
        company: { value: selectedCompany, queryParamKey: 'company_id' },
        location: {
            value: selectedLocation,
            dependsOn: 'company',
            apiKey: 'location',
            queryParamKey: 'location_id',
            responseKey: 'locations',
            searchParam: 'location_search',
            pageParam: 'location_page',
            label: 'Location',
            valueKey: 'id',
            labelKey: (loc) => `${loc.location_code} - ${loc.name}`,
        },
        employee: {
            value: selectedEmployee,
            dependsOn: 'company',
            apiKey: 'employee',
            queryParamKey: 'employee_id',
            responseKey: 'employees',
            searchParam: 'employee_search',
            pageParam: 'employees_page',
            label: 'Employee',
            valueKey: 'employee_id',
            labelKey: (emp) => [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ') + ' (' + emp.employee_id + ')',
            optionalDependsOn: 'location',
        },
        status: {
            value: selectedStatus,
            apiKey: 'static',
            responseKey: 'status',
            queryParamKey: 'status',
            label: 'Status',
            valueKey: 'id',
            labelKey: 'name',
        },
        pay_period: {
            value: selectedPayPeriod,
            dependsOn: 'company',
            apiKey: 'pay_period',
            queryParamKey: 'pay_period_id',
            responseKey: 'payperiods',
            label: 'Pay Period',
            valueKey: 'id',
            labelKey: 'period_name',
        }
    }), [selectedCompany, selectedLocation, selectedEmployee, selectedStatus, selectedPayPeriod]);

    const { fields } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        dropdownConfig,
        { syncUrl: false }
    );

    const locationField = fields.find((f) => f.queryParamKey === 'location_id');
    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const statusField = fields.find((f) => f.queryParamKey === 'status');
    const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');

    // Handle cascading clears on company change
    const handleCompanyChange = (val) => {
        setSelectedCompany(val);
        setSelectedLocation('');
        setSelectedEmployee('');
        setSelectedStatus('');
        setSelectedPayPeriod('');
    };

    const handleLocationChange = (val) => {
        setSelectedLocation(val);
        setSelectedEmployee('');
    };

    const handleClearFilters = () => {
        setSelectedLocation('');
        setSelectedEmployee('');
        setSelectedStatus('');
        setSelectedPayPeriod('');
    };

    const handleTriggerExport = async (format) => {
        if (!selectedCompany) return;
        await onExport(format, {
            companyId: selectedCompany,
            employeeId: selectedEmployee || undefined,
            status: selectedStatus || undefined,
            location_id: selectedLocation || undefined,
            pay_period_id: selectedPayPeriod || undefined,
        });
    };

    const exporting = !!exportFormat;

    const hasActiveOptionalFilters = Boolean(
        selectedLocation ||
        selectedEmployee ||
        selectedStatus ||
        selectedPayPeriod
    );

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:calendar-date-broken" />
                    <span>Export Salary Advance Periodic Breakdown</span>
                </span>
            }
            size="lg"
            centered={true}
            showFooter={false}
        >
            {/* Info Banner */}
            <div className="alert alert-info d-flex align-items-start gap-2 py-2 px-3 fs-13 mb-3 border-0 bg-info bg-opacity-10 text-info">
                <IconifyIcon icon="solar:info-circle-broken" className="fs-18 mt-0_5" />
                <div>
                    This report shows past repayments and upcoming repayment schedules for each employee salary advance.
                </div>
            </div>

            {/* Input Form Fields */}
            <Row className="g-3">
                {/* Row 1: Company & Location */}
                <Col md={6}>
                    <CompanyFilter
                        options={companies}
                        value={selectedCompany}
                        onChange={(e) => handleCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        required={true}
                    />
                </Col>

                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Location (Optional)"
                        options={locationField?.options || []}
                        fetchOptions={locationField?.fetchOptions}
                        value={selectedLocation}
                        onChange={(e) => handleLocationChange(e.target.value)}
                        placeholder={locationField?.placeholder || "All Locations"}
                        showIcon={false}
                        disabled={locationField?.disabled || !selectedCompany}
                        valueKey="value"
                        labelKey="label"
                        hasMore={locationField?.hasMore}
                        nextUrl={locationField?.nextUrl}
                    />
                </Col>

                {/* Row 2: Employee & Status */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Employee (Optional)"
                        options={employeeField?.options || []}
                        fetchOptions={employeeField?.fetchOptions}
                        value={selectedEmployee}
                        onChange={(e) => setSelectedEmployee(e.target.value)}
                        placeholder={employeeField?.placeholder || "All Employees"}
                        showIcon={false}
                        disabled={employeeField?.disabled || !selectedCompany}
                        valueKey="value"
                        labelKey="label"
                        hasMore={employeeField?.hasMore}
                        nextUrl={employeeField?.nextUrl}
                    />
                </Col>

                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Status (Optional)"
                        options={statusField?.options || []}
                        fetchOptions={statusField?.fetchOptions}
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        placeholder={statusField?.placeholder || "All Status"}
                        showIcon={false}
                        disabled={statusField?.disabled || !selectedCompany}
                        valueKey="value"
                        labelKey="label"
                        hasMore={statusField?.hasMore}
                        nextUrl={statusField?.nextUrl}
                    />
                </Col>

                {/* Row 3: Pay Period (Spans full width) */}
                <Col md={12}>
                    <UniversalSearchableDropdown
                        label="Pay Period (Optional)"
                        options={payPeriodField?.options || []}
                        fetchOptions={payPeriodField?.fetchOptions}
                        value={selectedPayPeriod}
                        onChange={(e) => setSelectedPayPeriod(e.target.value)}
                        placeholder={payPeriodField?.placeholder || "All Periods"}
                        showIcon={false}
                        disabled={payPeriodField?.disabled || !selectedCompany}
                        valueKey="value"
                        labelKey="label"
                        hasMore={payPeriodField?.hasMore}
                        nextUrl={payPeriodField?.nextUrl}
                    />
                    <Form.Text className="text-muted">Show repayments up to selected period</Form.Text>
                </Col>
            </Row>

            {/* Custom Modal Footer matching standard modal export style */}
            <Modal.Footer className="d-flex justify-content-end gap-2 pb-1 flex-wrap border-top pt-3 mt-3">
                <AppButton
                    variant="secondary"
                    onClick={handleClearFilters}
                    icon="solar:refresh-broken"
                    disabled={exporting || !hasActiveOptionalFilters}
                >
                    Clear Filters
                </AppButton>
                <AppButton
                    variant="secondary"
                    onClick={onHide}
                    disabled={exporting}
                >
                    Cancel
                </AppButton>
                <ExportDropdown
                    onExport={handleTriggerExport}
                    can={{ export: true, excel_export: canExcelExport }}
                    exportFormat={exportFormat}
                    disabled={exporting || !selectedCompany}
                    label="Export Breakdown"
                    variant="primary"
                />
            </Modal.Footer>
        </AppModal>
    );
};

export default ExportSalaryAdvancePeriodicBreakdownModal;
