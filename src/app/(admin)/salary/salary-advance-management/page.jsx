'use client';

import React, { useState, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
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
import MarkAsPaidModal from './modals/MarkAsPaidModal';

const SalaryAdvanceManagementPage = () => {
    const FEATURE_NAME = 'salary-advance-management';

    // 1. RBAC Permissions
    const customActions = useMemo(() => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'export'], []);
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    const uiPermissions = useMemo(() => ({
        canView: !!can.view,
        canCreate: !!can.create,
        canUpdate: !!can.update,
        canDelete: !!can.delete,
        canAuditView: !!can.auditView,
        canAuditViewModel: !!can.auditViewModel,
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

    // 4. Global Record History Actions & Page-Level Delete
    const recordActions = useRecordActions({
        modelName: 'Salary Advance',
        basePath: '/salary/salary-advance-management',
        selectedCompany: company,
        deleteApiFn: salaryAdvanceApi.delete,
        historyApiFn: salaryAdvanceApi.getHistory,
        modelHistoryApiFn: salaryAdvanceApi.getHistory,
        recordLabel: (row) => row?.employee_name ? `${row.employee_name} (${row.employee_id})` : `#${row.id}`,
        onDeleteSuccess: () => {
            fetchSalaryAdvances();
        }
    });

    // 5. Cascading Dropdowns & URL Sync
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
            start_date: activeFilters.start_date || undefined,
            end_date: activeFilters.end_date || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch salary advances.',
    });

    // 7. States for local data and modals
    const [selectedAdvance, setSelectedAdvance] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    // Modal controllers
    const createModal = useModal();
    const editModal = useModal();
    const markAsPaidModal = useModal();

    // 8. CRUD Form and Action Handlers
    const handleCreate = async (formData) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            await salaryAdvanceApi.create(formData);
            showToast('Salary advance created successfully.', 'success');
            createModal.hide();
            fetchSalaryAdvances();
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

    const handleConfirmMarkAsPaid = async (id) => {
        setSubmitting(true);
        try {
            await salaryAdvanceApi.markPaid(id);
            showToast('Salary advance marked as paid successfully.', 'success');
            markAsPaidModal.hide();
            fetchSalaryAdvances();
        } catch (err) {
            showToast(err.message || 'Failed to mark advance as paid.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Row edit trigger mapping to prefetch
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

    const handleMarkAsPaidRow = (row) => {
        setSelectedAdvance(row);
        markAsPaidModal.show();
    };

    // 9. Table configuration hook mapping
    const { columns, actions } = useSalaryAdvanceTableConfig({
        onView: recordActions.handleView,
        onEdit: handleEditRow,
        onDelete: recordActions.deleteConfirmModal.show,
        onMarkAsPaid: handleMarkAsPaidRow,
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
                            canCreate={uiPermissions.canCreate}
                            canAuditViewModel={uiPermissions.canAuditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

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

                <MarkAsPaidModal
                    show={markAsPaidModal.open}
                    onHide={markAsPaidModal.hide}
                    selectedAdvance={selectedAdvance}
                    onConfirm={handleConfirmMarkAsPaid}
                    submitting={submitting}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SalaryAdvanceManagementPage;