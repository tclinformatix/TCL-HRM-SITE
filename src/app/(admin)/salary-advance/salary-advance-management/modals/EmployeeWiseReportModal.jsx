'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Form, Row, Col } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import ExportDropdown from '@/components/ui/ExportDropdown';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';

const EmployeeWiseReportModal = ({
    show,
    onHide,
    companies = [],
    preselectedCompany = '',
    preselectedFilters = {},
    onExport,
    exportFormat = null,
    canExport = false,
    canExcelExport = false,
}) => {
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany || '');
    const [selectedEmployee, setSelectedEmployee] = useState(preselectedFilters?.employee_id || '');

    // Sync preselected values if they change
    useEffect(() => {
        if (show) {
            setSelectedCompany(preselectedCompany || '');
            setSelectedEmployee(preselectedFilters?.employee_id || '');
        }
    }, [show, preselectedCompany, preselectedFilters]);

    const dropdownConfig = useMemo(() => ({
        company: { value: selectedCompany, queryParamKey: 'company_id' },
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
        }
    }), [selectedCompany, selectedEmployee]);

    const { fields } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        dropdownConfig,
        { syncUrl: false }
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');

    const handleCompanyChange = (val) => {
        setSelectedCompany(val);
        setSelectedEmployee('');
    };

    const handleClearFilters = () => {
        setSelectedEmployee('');
    };

    const handleTriggerExport = async (format) => {
        if (!selectedCompany || !selectedEmployee) return;
        await onExport(format, {
            companyId: selectedCompany,
            employeeId: selectedEmployee,
        });
    };

    const exporting = !!exportFormat;
    const hasActiveOptionalFilters = Boolean(selectedEmployee);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:users-group-rounded-broken" />
                    <span>Employee-Wise Salary Advance Report</span>
                </span>
            }
            size="lg"
            centered={true}
            showFooter={true}
            showSubmit={false}
            cancelLabel="Close"
            extraFooterContent={
                <div className="d-flex align-items-center justify-content-between w-100">
                    <AppButton
                        variant="secondary"
                        onClick={handleClearFilters}
                        icon="solar:refresh-broken"
                        disabled={exporting || !hasActiveOptionalFilters}
                    >
                        Clear Filters
                    </AppButton>
                    <div className="d-flex align-items-center gap-2">
                        <ExportDropdown
                            onExport={handleTriggerExport}
                            can={{ export: canExport, excel_export: canExcelExport }}
                            exportFormat={exportFormat}
                            disabled={exporting || !selectedCompany || !selectedEmployee}
                            label="Export"
                            variant="primary"
                        />
                    </div>
                </div>
            }
        >
            <style dangerouslySetInnerHTML={{
                __html: `
                .modal-footer .me-auto {
                    flex-grow: 1;
                    margin-right: 0 !important;
                }
                `
            }} />

            <div className="alert alert-info d-flex align-items-start gap-2 py-2 px-3 fs-13 mb-3 border-0 bg-info bg-opacity-10 text-info">
                <IconifyIcon icon="solar:info-circle-broken" className="fs-18 mt-0_5" />
                <div>
                    Generate a PDF report showing salary advances and repayment history for a single employee.
                </div>
            </div>

            <Row className="g-3">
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
                        label="Employee"
                        options={employeeField?.options || []}
                        fetchOptions={employeeField?.fetchOptions}
                        value={selectedEmployee}
                        onChange={(e) => setSelectedEmployee(e.target.value)}
                        placeholder={employeeField?.placeholder || "Select Employee"}
                        showIcon={false}
                        disabled={employeeField?.disabled || !selectedCompany}
                        valueKey="value"
                        labelKey="label"
                        hasMore={employeeField?.hasMore}
                        nextUrl={employeeField?.nextUrl}
                        required={true}
                    />
                </Col>
            </Row>
        </AppModal>
    );
};

export default EmployeeWiseReportModal;
