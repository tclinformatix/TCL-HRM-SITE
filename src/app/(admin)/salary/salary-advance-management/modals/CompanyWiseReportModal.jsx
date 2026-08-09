'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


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

const CompanyWiseReportModal = ({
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
    const [selectedStatus, setSelectedStatus] = useState(preselectedFilters?.status || '');
    const [startDate, setStartDate] = useState(preselectedFilters?.start_date || '');
    const [endDate, setEndDate] = useState(preselectedFilters?.end_date || '');

    // Sync preselected values if they change
    useEffect(() => {
        if (show) {
            setSelectedCompany(preselectedCompany || '');
            setSelectedStatus(preselectedFilters?.status || '');
            setStartDate(preselectedFilters?.start_date || '');
            setEndDate(preselectedFilters?.end_date || '');
        }
    }, [show, preselectedCompany, preselectedFilters]);

    const dropdownConfig = useMemo(() => ({
        company: { value: selectedCompany, queryParamKey: 'company_id' },
        status: {
            value: selectedStatus,
            apiKey: 'static',
            responseKey: 'status',
            queryParamKey: 'status',
            label: 'Status',
            valueKey: 'id',
            labelKey: 'name',
        }
    }), [selectedCompany, selectedStatus]);

    const { fields } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        dropdownConfig,
        { syncUrl: false }
    );

    const statusField = fields.find((f) => f.queryParamKey === 'status');

    const handleCompanyChange = (val) => {
        setSelectedCompany(val);
        setSelectedStatus('');
    };

    const handleClearFilters = () => {
        setSelectedStatus('');
        setStartDate('');
        setEndDate('');
    };

    const handleTriggerExport = async (format) => {
        if (!selectedCompany) return;
        await onExport(format, {
            companyId: selectedCompany,
            status: selectedStatus || undefined,
            start_date: startDate || undefined,
            end_date: endDate || undefined,
        });
    };

    const exporting = !!exportFormat;
    const hasActiveOptionalFilters = Boolean(selectedStatus || startDate || endDate);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:buildings-broken" />
                    <span>Company-Wise Salary Advance Report</span>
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
                            disabled={exporting || !selectedCompany}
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
                    Generate a consolidated report of salary advances for the entire company.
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

                <Col md={6}>
                    <Form.Group>
                        <Form.Label>Start Date (Optional)</Form.Label>
                        <UniversalDatePicker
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
                        <UniversalDatePicker
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            min={startDate || undefined}
                            disabled={!selectedCompany}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CompanyWiseReportModal;
