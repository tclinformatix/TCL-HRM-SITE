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
import SalaryAdvanceStatistics from './components/SalaryAdvanceStatistics';
import SalaryAdvanceHeaderActions from './components/SalaryAdvanceHeaderActions';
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
            apiKey: 'static',
            responseKey: 'status',
            queryParamKey: 'status',
            label: 'Status',
            valueKey: 'id',
            labelKey: 'name',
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
    const statusOptions = useMemo(() => {
        const statusField = fields.find((f) => f.queryParamKey === 'status');
        return statusField?.options || [];
    }, [fields]);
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
            start_date: activeFilters.start_date || undefined,
            end_date: activeFilters.end_date || undefined,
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
            const locData = await salaryAdvanceApi.getLocations();
            setLocations(locData || []);
        } catch (e) {
            console.error('Error loading locations:', e);
        }
    }, []);

    useEffect(() => {
        fetchSupportingData();
    }, [fetchSupportingData]);

    useEffect(() => {
        if (company) {
            fetchStatistics();
        }
    }, [company, fetchStatistics]);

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
                <SalaryAdvanceStatistics statistics={statistics} />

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
                            searchPlaceholder="Search by employee id, employee name"
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onPageChange={handlePageChange}
                            company={company}
                            onRowClick={handleViewDetail}
                            headerActions={
                                <SalaryAdvanceHeaderActions
                                    canExport={uiPermissions.canExport}
                                    onShowPeriodicExport={periodicExportModal.show}
                                    onShowExport={exportModal.show}
                                    onFetchTableData={handleFetchTableData}
                                    selectedEmployeeId={activeFilters.employee_id}
                                />
                            }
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
                    submitting={submitting}
                    formErrors={formErrors}
                />

                <EditSalaryAdvanceModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleUpdate}
                    companies={companies}
                    preselectedCompany={company}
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
                    statusOptions={statusOptions}
                />

                <PeriodicExportModal
                    show={periodicExportModal.open}
                    onHide={periodicExportModal.hide}
                    companies={companies}
                    exportLoading={exportLoading}
                    canExportExcel={uiPermissions.canExportExcel}
                    onExport={handleExportPeriodicReport}
                    defaultCompanyId={company}
                    statusOptions={statusOptions}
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