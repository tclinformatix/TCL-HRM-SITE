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

const PayPeriodWiseReportModal = ({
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
    const [selectedPayPeriod, setSelectedPayPeriod] = useState(preselectedFilters?.pay_period_id || '');
    const [selectedStatus, setSelectedStatus] = useState(preselectedFilters?.status || '');

    // Sync preselected values if they change
    useEffect(() => {
        if (show) {
            setSelectedCompany(preselectedCompany || '');
            setSelectedPayPeriod(preselectedFilters?.pay_period_id || '');
            setSelectedStatus(preselectedFilters?.status || '');
        }
    }, [show, preselectedCompany, preselectedFilters]);

    const dropdownConfig = useMemo(() => ({
        company: { value: selectedCompany, queryParamKey: 'company_id' },
        pay_period: {
            value: selectedPayPeriod,
            dependsOn: 'company',
            apiKey: 'pay_period',
            queryParamKey: 'pay_period_id',
            responseKey: 'payperiods',
            label: 'Pay Period',
            valueKey: 'id',
            labelKey: 'period_name',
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
    }), [selectedCompany, selectedPayPeriod, selectedStatus]);

    const { fields } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        dropdownConfig,
        { syncUrl: false }
    );

    const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');
    const statusField = fields.find((f) => f.queryParamKey === 'status');

    const handleCompanyChange = (val) => {
        setSelectedCompany(val);
        setSelectedPayPeriod('');
        setSelectedStatus('');
    };

    const handleClearFilters = () => {
        setSelectedPayPeriod('');
        setSelectedStatus('');
    };

    const handleTriggerExport = async (format) => {
        if (!selectedCompany || !selectedPayPeriod) return;
        await onExport(format, {
            companyId: selectedCompany,
            pay_period_id: selectedPayPeriod,
            status: selectedStatus || undefined,
        });
    };

    const exporting = !!exportFormat;
    const hasActiveOptionalFilters = Boolean(selectedPayPeriod || selectedStatus);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:calendar-broken" />
                    <span>Pay-Period-Wise Salary Advance Report</span>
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
                            disabled={exporting || !selectedCompany || !selectedPayPeriod}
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
                    Generate a PDF report showing salary advances filtered by a specific pay period.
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
                        label="Pay Period"
                        options={payPeriodField?.options || []}
                        fetchOptions={payPeriodField?.fetchOptions}
                        value={selectedPayPeriod}
                        onChange={(e) => setSelectedPayPeriod(e.target.value)}
                        placeholder={payPeriodField?.placeholder || "Select Pay Period"}
                        showIcon={false}
                        disabled={payPeriodField?.disabled || !selectedCompany}
                        valueKey="value"
                        labelKey="label"
                        hasMore={payPeriodField?.hasMore}
                        nextUrl={payPeriodField?.nextUrl}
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
            </Row>
        </AppModal>
    );
};

export default PayPeriodWiseReportModal;
