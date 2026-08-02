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

export const ExportSalaryAdvanceReportModal = ({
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
    const [startDate, setStartDate] = useState(preselectedFilters?.start_date || '');
    const [endDate, setEndDate] = useState(preselectedFilters?.end_date || '');
    const [detailedBreakdown, setDetailedBreakdown] = useState(false);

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
        }
    }), [selectedCompany, selectedLocation, selectedEmployee, selectedStatus]);

    const { fields } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        dropdownConfig,
        { syncUrl: false }
    );

    const locationField = fields.find((f) => f.queryParamKey === 'location_id');
    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const statusField = fields.find((f) => f.queryParamKey === 'status');

    // Handle cascading clears on company change
    const handleCompanyChange = (val) => {
        setSelectedCompany(val);
        setSelectedLocation('');
        setSelectedEmployee('');
        setSelectedStatus('');
        setStartDate('');
        setEndDate('');
    };

    const handleLocationChange = (val) => {
        setSelectedLocation(val);
        setSelectedEmployee('');
    };

    const handleClearFilters = () => {
        setSelectedLocation('');
        setSelectedEmployee('');
        setSelectedStatus('');
        setStartDate('');
        setEndDate('');
        setDetailedBreakdown(false);
    };

    const handleTriggerExport = async (format) => {
        if (!selectedCompany) return;
        await onExport(format, {
            companyId: selectedCompany,
            employeeId: selectedEmployee || undefined,
            status: selectedStatus || undefined,
            start_date: startDate || undefined,
            end_date: endDate || undefined,
            location_id: selectedLocation || undefined,
            detailed_breakdown: detailedBreakdown ? 'true' : 'false',
        });
    };

    const exporting = !!exportFormat;

    const hasActiveOptionalFilters = Boolean(
        selectedLocation ||
        selectedEmployee ||
        selectedStatus ||
        startDate ||
        endDate ||
        detailedBreakdown
    );

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:download-minimalistic-broken" />
                    <span>Export Salary Advances Report</span>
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
                    Fill in the filters below to generate your report. PDF export is always available, Excel export requires additional permission.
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
                    <Form.Text className="text-muted">Select location to filter employees</Form.Text>
                </Col>

                {/* Row 2: Employee & Status */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Employee"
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

                {/* Row 3: Start Date & End Date */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label>Start Date (Optional)</Form.Label>
                        <Form.Control
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            max={endDate || undefined}
                            disabled={!selectedCompany}
                        />
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group>
                        <Form.Label>End Date (Optional)</Form.Label>
                        <Form.Control
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            min={startDate || undefined}
                            disabled={!selectedCompany}
                        />
                    </Form.Group>
                </Col>

                {/* Row 4: Detailed Breakdown Checkbox */}
                <Col md={12}>
                    <Form.Group className="mb-0">
                        <Form.Check
                            type="checkbox"
                            id="detailed-breakdown-checkbox"
                            label="Detailed Breakdown"
                            checked={detailedBreakdown}
                            onChange={(e) => setDetailedBreakdown(e.target.checked)}
                            disabled={!selectedCompany}
                            className="fw-medium"
                        />
                        <Form.Text className="text-muted d-block ms-4 mt-1">
                            Includes installment-wise and transaction-level details in the export.
                        </Form.Text>
                    </Form.Group>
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
                    label="Export Reports"
                    variant="primary"
                />
            </Modal.Footer>
        </AppModal>
    );
};

export default ExportSalaryAdvanceReportModal;
