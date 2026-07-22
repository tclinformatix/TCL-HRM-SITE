'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Col, Row, Dropdown } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Global Hooks
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useModulePermissions from '@/hooks/useModulePermissions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';

// Module Components
import SalaryAdvanceFilters from './components/SalaryAdvanceFilters';
import { salaryAdvanceApi } from './utils/salaryAdvanceApi';
import { useSalaryAdvanceTableConfig } from './hooks/useSalaryAdvanceTableConfig';

// Extracted Modals
import CreateSalaryAdvanceModal from './modals/CreateSalaryAdvanceModal';
import EditSalaryAdvanceModal from './modals/EditSalaryAdvanceModal';
import SalaryAdvanceDetailModal from './modals/SalaryAdvanceDetailModal';
import SalaryAdvanceTableModal from './modals/SalaryAdvanceTableModal';
import ExportAdvancesModal from './modals/ExportAdvancesModal';
import PeriodicExportModal from './modals/PeriodicExportModal';
import MarkAsPaidModal from './modals/MarkAsPaidModal';
import DeleteSalaryAdvanceModal from './modals/DeleteSalaryAdvanceModal';

const SalaryAdvanceManagementPage = () => {
    const FEATURE_NAME = 'salary-advance-management';
    const router = useRouter();

    // 1. RBAC Permissions
    const customActions = useMemo(() => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'excel_export', 'export'], []);
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    const uiPermissions = useMemo(() => ({
        canView: !!can.view,
        canCreate: !!can.create,
        canUpdate: !!can.update,
        canDelete: !!can.delete,
        canAuditView: !!can.auditView,
        canAuditViewModel: !!can.auditViewModel,
        canApprove: !!can.approve,
        canReject: !!can.reject,
        canExport: !!can.export,
        canExportExcel: !!can.excelExport,
    }), [can]);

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
            queryParamKey: 'status',
            label: 'Status',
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

    // 1.1 Global Record History Actions
    const recordActions = useRecordActions({
        modelName: 'Salary Advance',
        selectedCompany: company,
        historyApiFn: salaryAdvanceApi.getHistory,
        modelHistoryApiFn: salaryAdvanceApi.getHistory,
        recordLabel: (row) => row?.employee_name ? `${row.employee_name} (${row.employee_id})` : `#${row.id}`,
    });

    // 4. Cascading Dropdowns & URL Sync
    const {
        appliedFilters,
        fields,
        handleFilterChange,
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
            start_date: dropdownFields.start_date,
            end_date: dropdownFields.end_date,
        },
        { defaultPageSize: 10 }
    );

    // 5. Paginated List Fetching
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
            startDate: activeFilters.start_date || undefined,
            endDate: activeFilters.end_date || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch salary advances.',
    });

    // 6. States for local data, stats, and modals
    const [statistics, setStatistics] = useState({});
    const [statsLoading, setStatsLoading] = useState(false);
    const [locations, setLocations] = useState([]);
    const [payPeriods, setPayPeriods] = useState([]);
    const [selectedAdvance, setSelectedAdvance] = useState(null);
    const [tableData, setTableData] = useState(null);
    const [tableDataLoading, setTableDataLoading] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    // Modals controllers
    const createModal = useModal();
    const editModal = useModal();
    const detailModal = useModal();
    const tableModal = useModal();
    const exportModal = useModal();
    const periodicExportModal = useModal();
    const markAsPaidModal = useModal();
    const deleteModal = useModal();

    // 7. Load static & dynamic supporting records
    const fetchStatistics = useCallback(async () => {
        setStatsLoading(true);
        try {
            const data = await salaryAdvanceApi.getStatistics();
            setStatistics(data || {});
        } catch (e) {
            console.error('Failed to fetch statistics:', e);
        } finally {
            setStatsLoading(false);
        }
    }, []);

    const fetchSupportingData = useCallback(async () => {
        try {
            const [locData, utilsRes] = await Promise.all([
                salaryAdvanceApi.getLocations(),
                salaryAdvanceApi.getUtils({ company_id: company })
            ]);
            setLocations(locData || []);
            setPayPeriods(utilsRes?.payperiods || []);
        } catch (e) {
            console.error('Error loading supporting details:', e);
        }
    }, [company]);

    useEffect(() => {
        if (company) {
            fetchStatistics();
            fetchSupportingData();
        }
    }, [company, fetchStatistics, fetchSupportingData]);

    // 8. CRUD Form and Action Handlers
    const handleCreate = async (formData) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            await salaryAdvanceApi.create(formData);
            showToast('Salary advance created successfully.', 'success');
            createModal.hide();
            fetchSalaryAdvances();
            fetchStatistics();
        } catch (err) {
            showToast(err.message || 'Failed to create salary advance.', 'danger');
            try {
                const parsed = JSON.parse(err.message);
                if (parsed && typeof parsed === 'object') {
                    setFormErrors(parsed);
                }
            } catch (e) {}
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdate = async (formData) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            await salaryAdvanceApi.update(selectedAdvance.id, formData);
            showToast('Salary advance updated successfully.', 'success');
            editModal.hide();
            fetchSalaryAdvances();
            fetchStatistics();
        } catch (err) {
            showToast(err.message || 'Failed to update salary advance.', 'danger');
            try {
                const parsed = JSON.parse(err.message);
                if (parsed && typeof parsed === 'object') {
                    setFormErrors(parsed);
                }
            } catch (e) {}
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirmDelete = async (id) => {
        setSubmitting(true);
        try {
            await salaryAdvanceApi.delete(id);
            showToast('Salary advance deleted successfully.', 'success');
            deleteModal.hide();
            fetchSalaryAdvances();
            fetchStatistics();
        } catch (err) {
            showToast(err.message || 'Failed to delete salary advance.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirmMarkAsPaid = async (id) => {
        setSubmitting(true);
        try {
            await salaryAdvanceApi.markPaid(id);
            showToast('Salary advance marked as paid successfully.', 'success');
            markAsPaidModal.hide();
            fetchSalaryAdvances();
            fetchStatistics();
        } catch (err) {
            showToast(err.message || 'Failed to mark advance as paid.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleFetchTableData = async (employeeId = null) => {
        if (!company) {
            showToast('Select Company from filter', 'warning');
            return;
        }
        setTableDataLoading(true);
        tableModal.show();
        try {
            const data = await salaryAdvanceApi.getSalaryTable(company, employeeId);
            setTableData(data);
        } catch (err) {
            showToast(err.message || 'Failed to fetch advance table data', 'danger');
            tableModal.hide();
        } finally {
            setTableDataLoading(false);
        }
    };

    const handleExportReport = async (format, filters) => {
        setExportLoading(true);
        try {
            showToast(`Generating ${format.toUpperCase()} report...`, 'info');
            const { blob, contentDisposition } = await salaryAdvanceApi.exportAdvancesReportBlob(format, filters);
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;

            let filename = `Salary_Advances_${new Date().getTime()}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
            if (contentDisposition) {
                const match = contentDisposition.match(/filename="?(.+)"?/i);
                if (match && match[1]) {
                    filename = match[1].replace(/"/g, '');
                }
            }
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);

            showToast(`${format.toUpperCase()} report downloaded successfully.`, 'success');
            exportModal.hide();
        } catch (err) {
            showToast(err.message || 'Failed to export report.', 'danger');
        } finally {
            setExportLoading(false);
        }
    };

    const handleExportPeriodicReport = async (format, filters) => {
        setExportLoading(true);
        try {
            showToast(`Generating periodic ${format.toUpperCase()} report...`, 'info');
            const exportParams = {
                ...filters,
                export_type: format.toUpperCase()
            };
            const { blob, contentDisposition } = await salaryAdvanceApi.exportPeriodicReportBlob(exportParams);
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;

            let filename = `Advance_Period_Details.${format === 'excel' ? 'xlsx' : 'pdf'}`;
            if (contentDisposition) {
                const match = contentDisposition.match(/filename="?(.+)"?/i);
                if (match && match[1]) {
                    filename = match[1].replace(/"/g, '');
                }
            }
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);

            showToast(`Periodic report downloaded successfully.`, 'success');
            periodicExportModal.hide();
        } catch (err) {
            showToast(err.message || 'Failed to export periodic report.', 'danger');
        } finally {
            setExportLoading(false);
        }
    };

    const handleDownloadIndividualPDF = async (row) => {
        try {
            showToast('Generating signatory report...', 'info');
            const blob = await salaryAdvanceApi.exportSignatoryDetailsBlob(row.id);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Salary_Advance_${row.employee_id}_${row.employee_name || 'Details'}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            showToast('Signatory report downloaded successfully.', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to download signatory details PDF', 'danger');
        }
    };

    // 9. Row trigger maps
    const handleViewDetail = async (row) => {
        setSelectedAdvance(null);
        detailModal.show();
        try {
            const data = await salaryAdvanceApi.getById(row.id);
            setSelectedAdvance(data);
        } catch (err) {
            showToast(err.message || 'Failed to load details.', 'danger');
            detailModal.hide();
        }
    };

    const handleEditRow = async (row) => {
        setSelectedAdvance(null);
        editModal.show();
        try {
            const data = await salaryAdvanceApi.getById(row.id);
            setSelectedAdvance(data);
        } catch (err) {
            showToast(err.message || 'Failed to fetch advance detail.', 'danger');
            editModal.hide();
        }
    };

    const handleDeleteRow = (row) => {
        setSelectedAdvance(row);
        deleteModal.show();
    };

    const handleMarkAsPaidRow = (row) => {
        setSelectedAdvance(row);
        markAsPaidModal.show();
    };

    // 10. Table configuration hook mapping
    const { columns, actions } = useSalaryAdvanceTableConfig({
        onView: handleViewDetail,
        onEdit: handleEditRow,
        onDelete: handleDeleteRow,
        onMarkAsPaid: handleMarkAsPaidRow,
        onDownloadPdf: handleDownloadIndividualPDF,
        onHistory: recordActions.recordHistoryModal.show,
    });

    const formatCurrency = (amount) => {
        if (amount === undefined || amount === null || amount === '') return '৳0.00';
        return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    // SmartTable actions layout
    const headerActions = (
        <div className="d-flex gap-2">
            {uiPermissions.canExport && (
                <>
                    <AppButton
                        variant="info"
                        onClick={periodicExportModal.show}
                    >
                        <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                        Export Periodic Breakdown
                    </AppButton>
                    <AppButton
                        variant="outline-primary"
                        onClick={exportModal.show}
                    >
                        <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                        Export Report
                    </AppButton>
                </>
            )}
            <Dropdown>
                <Dropdown.Toggle as={AppButton} variant="outline-primary" id="table-dropdown">
                    <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                    Advance Table
                </Dropdown.Toggle>
                <Dropdown.Menu>
                    <Dropdown.Item onClick={() => handleFetchTableData()}>
                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                        All Employees Table
                    </Dropdown.Item>
                    {activeFilters.employee_id && (
                        <Dropdown.Item onClick={() => handleFetchTableData(activeFilters.employee_id)}>
                            <IconifyIcon icon="solar:user-broken" className="me-2" />
                            Selected Employee Table
                        </Dropdown.Item>
                    )}
                </Dropdown.Menu>
            </Dropdown>
        </div>
    );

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

                {/* Statistics Cards */}
                {statistics && Object.keys(statistics).length > 0 && (
                    <Row className="mb-4">
                        <Col md={3} sm={6} className="mb-3 mb-md-0">
                            <Card className="border-0 bg-primary bg-opacity-10">
                                <CardBody className="text-center p-3">
                                    <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-24 mb-2" />
                                    <h4 className="mb-1 text-primary">{statistics.total_advances || 0}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Advances</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3} sm={6} className="mb-3 mb-md-0">
                            <Card className="border-0 bg-warning bg-opacity-10">
                                <CardBody className="text-center p-3">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="text-warning fs-24 mb-2" />
                                    <h4 className="mb-1 text-warning">{statistics.status_breakdown?.pending || 0}</h4>
                                    <p className="text-muted mb-0 fs-12">Pending Approval</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3} sm={6} className="mb-3 mb-md-0">
                            <Card className="border-0 bg-success bg-opacity-10">
                                <CardBody className="text-center p-3">
                                    <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success fs-24 mb-2" />
                                    <h4 className="mb-1 text-success">{formatCurrency(statistics.financial_summary?.total_advance_amount || 0)}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Amount</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3} sm={6} className="mb-3 mb-md-0">
                            <Card className="border-0 bg-info bg-opacity-10">
                                <CardBody className="text-center p-3">
                                    <IconifyIcon icon="solar:wallet-broken" className="text-info fs-24 mb-2" />
                                    <h4 className="mb-1 text-info">{formatCurrency(statistics.financial_summary?.total_outstanding || 0)}</h4>
                                    <p className="text-muted mb-0 fs-12">Outstanding</p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Filters */}
                <Row className="mb-3">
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
                            canCreate={uiPermissions.canCreate}
                            canAuditViewModel={uiPermissions.canAuditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />
                    </Col>
                </Row>

                {/* Main Table */}
                <Row>
                    <Col xl={12}>
                        <SmartTableSection
                            data={salaryAdvances}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            onRowClick={handleViewDetail}
                            headerActions={headerActions}
                            title="Salary Advances"
                            titleIcon="solar:money-bag-broken"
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
                    payPeriods={payPeriods}
                    submitting={submitting}
                    formErrors={formErrors}
                />

                <EditSalaryAdvanceModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleUpdate}
                    companies={companies}
                    preselectedCompany={company}
                    payPeriods={payPeriods}
                    submitting={submitting}
                    formErrors={formErrors}
                    record={selectedAdvance}
                />

                <SalaryAdvanceDetailModal
                    show={detailModal.open}
                    onHide={detailModal.hide}
                    selectedAdvance={selectedAdvance}
                    companies={companies}
                />

                <SalaryAdvanceTableModal
                    show={tableModal.open}
                    onHide={tableModal.hide}
                    tableData={tableData}
                    tableLoading={tableDataLoading}
                />

                <ExportAdvancesModal
                    show={exportModal.open}
                    onHide={exportModal.hide}
                    companies={companies}
                    locations={locations}
                    exportLoading={exportLoading}
                    canExportExcel={uiPermissions.canExportExcel}
                    onExport={handleExportReport}
                    defaultCompanyId={company}
                />

                <PeriodicExportModal
                    show={periodicExportModal.open}
                    onHide={periodicExportModal.hide}
                    companies={companies}
                    exportLoading={exportLoading}
                    canExportExcel={uiPermissions.canExportExcel}
                    onExport={handleExportPeriodicReport}
                    defaultCompanyId={company}
                />

                <MarkAsPaidModal
                    show={markAsPaidModal.open}
                    onHide={markAsPaidModal.hide}
                    selectedAdvance={selectedAdvance}
                    onConfirm={handleConfirmMarkAsPaid}
                    submitting={submitting}
                />

                <DeleteSalaryAdvanceModal
                    show={deleteModal.open}
                    onHide={deleteModal.hide}
                    selectedAdvance={selectedAdvance}
                    onConfirm={handleConfirmDelete}
                    submitting={submitting}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SalaryAdvanceManagementPage;