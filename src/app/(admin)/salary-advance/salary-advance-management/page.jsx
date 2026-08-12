'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Col, Row, Collapse } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { useRouter } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import PageTitle from '@/components/ui/PageTitle';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';
import AppButton from '@/components/ui/AppButton';

// Global Hooks
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useModulePermissions from '@/hooks/useModulePermissions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';

// Module Components
import SalaryAdvanceFilters from './components/SalaryAdvanceFilters';
import SalaryAdvanceStatistics from './components/SalaryAdvanceStatistics';
import PayPeriodStatistics from './components/PayPeriodStatistics';
import { salaryAdvanceApi } from './utils/salaryAdvanceApi';
import { useSalaryAdvanceTableConfig } from './hooks/useSalaryAdvanceTableConfig';

// Extracted Modals
import CreateSalaryAdvanceModal from './modals/CreateSalaryAdvanceModal';
import SalaryAdvanceReportSelectionModal from './modals/SalaryAdvanceReportSelectionModal';
import CompanyWiseReportModal from './modals/CompanyWiseReportModal';
import PayPeriodWiseReportModal from './modals/PayPeriodWiseReportModal';
import EmployeeWiseReportModal from './modals/EmployeeWiseReportModal';

const SalaryAdvanceManagementPage = () => {
    const FEATURE_NAME = 'salary-advance-management';
    const router = useRouter();

    // 1. RBAC Permissions
    const customActions = useMemo(() => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'export', 'excel_export'], []);
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    // 2. Cascading Dropdown Schema
    const dropdownFields = useMemo(() => ({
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
        status: {
            apiKey: 'static',
            responseKey: 'status',
            queryParamKey: 'status',
            label: 'Status',
            valueKey: 'id',
            labelKey: 'name',
        },
        pay_period: {
            dependsOn: 'company',
            apiKey: 'pay_period',
            queryParamKey: 'pay_period_id',
            responseKey: 'payperiods',
            label: 'Pay Period',
            valueKey: 'id',
            labelKey: 'period_name',
        },
        start_date: {
            queryParamKey: 'start_date',
            label: 'Start Date',
        },
        end_date: {
            queryParamKey: 'end_date',
            label: 'End Date',
        }
    }), []);

    // 3. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => salaryAdvanceApi.getUtils({ static: 'true' }).then((r) => r.companies || []));

    // 5. Cascading Dropdowns & URL Sync
    const {
        appliedFilters,
        fields,
        handleFilterChange: handleHookFilterChange,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
        handlePageChange,
        handlePageSizeChange,
    } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            employee: dropdownFields.employee,
            status: dropdownFields.status,
            pay_period: dropdownFields.pay_period,
            start_date: dropdownFields.start_date,
            end_date: dropdownFields.end_date,
        },
        { defaultPageSize: 10 }
    );

    const handleFilterChange = useCallback((queryParamKey, value, selectedOption) => {
        if (queryParamKey === 'pay_period_id') {
            const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');
            const option = selectedOption || payPeriodField?.options?.find((o) => String(o.value) === String(value));
            if (option) {
                patchUrl({
                    pay_period_id: value,
                    start_date: option.start_date || '',
                    end_date: option.end_date || '',
                    page: '1',
                });
            } else {
                patchUrl({
                    pay_period_id: '',
                    start_date: '',
                    end_date: '',
                    page: '1',
                });
            }
        } else {
            handleHookFilterChange(queryParamKey, value);
        }
    }, [fields, handleHookFilterChange, patchUrl]);

    // 5.5 Statistics Fetching
    const [showStats, setShowStats] = useState(false);
    const [statistics, setStatistics] = useState(null);
    const [statsLoading, setStatsLoading] = useState(false);

    const fetchStatistics = useCallback(async () => {
        if (!company) {
            setStatistics(null);
            return;
        }
        setStatsLoading(true);
        try {
            const data = await salaryAdvanceApi.getCompanyStatistics({
                companyId: company,
                start_date: activeFilters.start_date || null,
                end_date: activeFilters.end_date || null,
                pay_period_id: activeFilters.pay_period_id || null,
            });
            setStatistics(data);
        } catch (err) {
            console.error('Failed to fetch statistics:', err);
        } finally {
            setStatsLoading(false);
        }
    }, [company, activeFilters.start_date, activeFilters.end_date, activeFilters.pay_period_id]);

    useEffect(() => {
        if (showStats) {
            fetchStatistics();
        }
    }, [fetchStatistics, showStats]);

    // 4. Global Record History Actions & Page-Level Delete
    const recordActions = useRecordActions({
        modelName: 'Salary Advance',
        basePath: '/salary-advance/salary-advance-management',
        selectedCompany: company,
        deleteApiFn: salaryAdvanceApi.delete,
        historyApiFn: salaryAdvanceApi.getHistory,
        modelHistoryApiFn: salaryAdvanceApi.getHistory,
        recordLabel: (row) => row?.employee_name ? `${row.employee_name} (${row.employee_id})` : `#${row.id}`,
        onDeleteSuccess: () => {
            fetchSalaryAdvances();
            if (showStats) {
                fetchStatistics();
            }
        }
    });

    // 6. Paginated List Fetching
    const {
        dataList: salaryAdvances,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchSalaryAdvances,
    } = useFetchList(salaryAdvanceApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            status: activeFilters.status || undefined,
            employeeId: activeFilters.employee_id || undefined,
            pay_period_id: activeFilters.pay_period_id || undefined,
            start_date: activeFilters.start_date || undefined,
            end_date: activeFilters.end_date || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch salary advances.',
    });

    // 7. States for local data and modals
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});
    const [exportingType, setExportingType] = useState(null);

    // Modal controllers
    const createModal = useModal();
    const reportSelectionModal = useModal();
    const companyWiseModal = useModal();
    const payPeriodWiseModal = useModal();
    const employeeWiseModal = useModal();

    const handleSelectReportType = (type) => {
        reportSelectionModal.hide();
        if (type === 'company') {
            companyWiseModal.show();
        } else if (type === 'pay-period') {
            payPeriodWiseModal.show();
        } else if (type === 'employee') {
            employeeWiseModal.show();
        }
    };

    const handleExportCompanyReport = async (format, modalFilters) => {
        setExportingType('company');
        try {
            await salaryAdvanceApi.exportCompanyReport(format, modalFilters);
            showToast(`${format === 'excel' ? 'Excel' : 'PDF'} downloaded successfully`, 'success');
        } catch (err) {
            console.error('Failed to export company salary advances report:', err);
            showToast(err.message || 'Report generation failed', 'danger');
        } finally {
            setExportingType(null);
        }
    };

    const handleExportPayPeriodReport = async (format, modalFilters) => {
        setExportingType('pay-period');
        try {
            await salaryAdvanceApi.exportPayPeriodReport(format, modalFilters);
            showToast(`${format === 'excel' ? 'Excel' : 'PDF'} downloaded successfully`, 'success');
        } catch (err) {
            console.error('Failed to export pay period salary advances report:', err);
            showToast(err.message || 'Report generation failed', 'danger');
        } finally {
            setExportingType(null);
        }
    };

    const handleExportEmployeeReport = async (format, modalFilters) => {
        setExportingType('employee');
        try {
            await salaryAdvanceApi.exportEmployeeReport(format, modalFilters);
            showToast(`${format === 'excel' ? 'Excel' : 'PDF'} downloaded successfully`, 'success');
        } catch (err) {
            console.error('Failed to export employee salary advances report:', err);
            showToast(err.message || 'Report generation failed', 'danger');
        } finally {
            setExportingType(null);
        }
    };

    // 8. CRUD Form and Action Handlers
    const handleCreate = async (formData) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            const res = await salaryAdvanceApi.create(formData);
            showToast('Salary advance created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/salary-advance/salary-advance-management/${res.id}?company_id=${company}`);
            } else {
                fetchSalaryAdvances();
                if (showStats) {
                    fetchStatistics();
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to create salary advance.', 'danger');
            try {
                const parsed = JSON.parse(err.message);
                if (parsed && typeof parsed === 'object') {
                    setFormErrors(parsed);
                }
            } catch (e) { }
        } finally {
            setSubmitting(false);
        }
    };

    const handleViewRepaymentAdvance = useCallback((record) => {
        if (record && record.advance_id) {
            router.push(`/salary-advance/salary-advance-management/${record.advance_id}?company_id=${company}`);
        }
    }, [router, company]);

    // 9. Table configuration hook mapping
    const { columns, actions } = useSalaryAdvanceTableConfig({
        onView: recordActions.handleView,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Payroll Services"
                title="Salary Advance Management"
            >
                <PageTitle title="Salary Advance Management" />

                {/* Filters & Table Container */}
                <Row>
                    <Col xl={12}>
                        <SalaryAdvanceFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            canExport={can.export}
                            onExportClick={reportSelectionModal.show}
                        />

                        <div className="d-flex justify-content-end mt-2">
                            <AppButton
                                variant="link"
                                className="text-decoration-none text-muted p-0 d-flex align-items-center gap-1 hover-primary transition-all fs-13"
                                onClick={() => setShowStats(!showStats)}
                                aria-expanded={showStats}
                            >
                                <IconifyIcon icon={showStats ? 'solar:eye-closed-broken' : 'solar:eye-broken'} className="fs-16" />
                                {showStats ? 'Hide Analytics' : 'Show Analytics'}
                            </AppButton>
                        </div>

                        <Collapse in={showStats}>
                            <div className="mb-3">
                                <div className="mt-3">
                                    <SalaryAdvanceStatistics
                                        statistics={statistics}
                                        loading={statsLoading}
                                        onStatusClick={(statusVal) => handleFilterChange('status', statusVal)}
                                        activeStatus={activeFilters.status}
                                    />
                                </div>
                                {statistics?.pay_period && (
                                    <div className="mt-3">
                                        <PayPeriodStatistics
                                            statistics={statistics.pay_period}
                                            loading={statsLoading}
                                            onView={handleViewRepaymentAdvance}
                                        />
                                    </div>
                                )}
                            </div>
                        </Collapse>

                        <SmartTableSection
                            data={salaryAdvances}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by employee id, employee name"
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            onRowClick={recordActions.handleView}
                            title="Salary Advances"
                            titleIcon="solar:money-bag-broken"
                            className="mt-3"
                        />
                    </Col>
                </Row>

                {/* Modals orchestration */}
                <CreateSalaryAdvanceModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                    formErrors={formErrors}
                />

                <SalaryAdvanceReportSelectionModal
                    show={reportSelectionModal.open}
                    onHide={reportSelectionModal.hide}
                    selectedCompany={company}
                    companies={companies}
                    onSelectReportType={handleSelectReportType}
                />

                 <CompanyWiseReportModal
                    show={companyWiseModal.open}
                    onHide={() => {
                        companyWiseModal.hide();
                        reportSelectionModal.show();
                    }}
                    companies={companies}
                    preselectedCompany={company}
                    preselectedFilters={{
                        status: activeFilters.status,
                        start_date: activeFilters.start_date,
                        end_date: activeFilters.end_date,
                    }}
                    onExport={handleExportCompanyReport}
                    exportFormat={exportingType === 'company' ? 'pdf' : null}
                    canExport={can.export}
                    canExcelExport={can.excel_export}
                />

                <PayPeriodWiseReportModal
                    show={payPeriodWiseModal.open}
                    onHide={() => {
                        payPeriodWiseModal.hide();
                        reportSelectionModal.show();
                    }}
                    companies={companies}
                    preselectedCompany={company}
                    preselectedFilters={{
                        status: activeFilters.status,
                        pay_period_id: activeFilters.pay_period_id,
                    }}
                    onExport={handleExportPayPeriodReport}
                    exportFormat={exportingType === 'pay-period' ? 'pdf' : null}
                    canExport={can.export}
                    canExcelExport={can.excel_export}
                />

                <EmployeeWiseReportModal
                    show={employeeWiseModal.open}
                    onHide={() => {
                        employeeWiseModal.hide();
                        reportSelectionModal.show();
                    }}
                    companies={companies}
                    preselectedCompany={company}
                    preselectedFilters={{
                        status: activeFilters.status,
                        employee_id: activeFilters.employee_id,
                        start_date: activeFilters.start_date,
                        end_date: activeFilters.end_date,
                    }}
                    onExport={handleExportEmployeeReport}
                    exportFormat={exportingType === 'employee' ? 'pdf' : null}
                    canExport={can.export}
                    canExcelExport={can.excel_export}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SalaryAdvanceManagementPage;