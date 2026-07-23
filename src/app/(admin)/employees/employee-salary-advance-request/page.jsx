'use client';

import { useState, useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

import EmployeeSalaryAdvanceRequestFilters from './components/EmployeeSalaryAdvanceRequestFilters';
import CreateAdvanceRequestModal from './modals/CreateAdvanceRequestModal';
import EditAdvanceRequestModal from './modals/EditAdvanceRequestModal';
import ViewAdvanceRequestModal from './modals/ViewAdvanceRequestModal';

import { employeeSalaryAdvanceRequestApi } from './utils/employeeSalaryAdvanceRequestApi';
import { useEmployeeSalaryAdvanceRequestTableConfig } from './hooks/useEmployeeSalaryAdvanceRequestTableConfig';

const EmployeeSalaryAdvanceRequestPage = () => {
    const FEATURE_NAME = 'employee-salary-advance-request';

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME);

    // 2. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => 
        employeeSalaryAdvanceRequestApi.getUtils({ static: 'true' })
            .then((r) => r.companies || [])
            .catch(() => [])
    );

    // 3. Cascading Dropdowns & URL Sync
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
        employeeSalaryAdvanceRequestApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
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
        },
        { defaultPageSize: 10 }
    );

    // 4. Paginated List Fetching
    const {
        dataList: myAdvances,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchMyAdvances,
    } = useFetchList(employeeSalaryAdvanceRequestApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            status: activeFilters.status || undefined,
            start_date: activeFilters.start_date || undefined,
            end_date: activeFilters.end_date || undefined,
            search: searchText || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch salary advances.',
    });

    // 5. Record Modals State
    const createModal = useModal();
    const editModal = useModal();
    const viewModal = useModal();
    
    const [selectedRecordForEdit, setSelectedRecordForEdit] = useState(null);
    const [selectedRecordForView, setSelectedRecordForView] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    // 6. View Detail Handler (Modal-based)
    const handleViewDetails = useCallback(async (row) => {
        try {
            const detail = await employeeSalaryAdvanceRequestApi.getById(row.id);
            setSelectedRecordForView(detail);
            viewModal.show();
        } catch (error) {
            setSelectedRecordForView(row);
            viewModal.show();
        }
    }, [viewModal]);

    const handleEditDetails = useCallback((row) => {
        setSelectedRecordForEdit(row);
        setFormErrors({});
        editModal.show();
    }, [editModal]);

    // 7. Record Actions Orchestration for Delete
    const recordActions = useRecordActions({
        modelName: 'Salary Advance Request',
        selectedCompany: company,
        deleteApiFn: employeeSalaryAdvanceRequestApi.delete,
        onDeleteSuccess: () => fetchMyAdvances(),
        recordLabel: (row) => row?.advance_amount ? `৳${row.advance_amount} (${row.recovery_period_name || 'Period'})` : `#${row.id}`,
    });

    const { columns, actions } = useEmployeeSalaryAdvanceRequestTableConfig({
        onView: handleViewDetails,
        onEdit: handleEditDetails,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    // 8. CRUD Form Submissions
    const handleCreateSubmit = async (payload) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            await employeeSalaryAdvanceRequestApi.create(payload);
            createModal.hide();
            fetchMyAdvances();
            showToast('Salary advance request submitted successfully!', 'success');
        } catch (error) {
            try {
                if (error.message.startsWith('{') || error.message.startsWith('[')) {
                    setFormErrors(JSON.parse(error.message));
                } else {
                    setFormErrors({ error: error.message });
                }
            } catch {
                setFormErrors({ error: error.message });
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditSubmit = async (id, payload) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            await employeeSalaryAdvanceRequestApi.update(id, payload);
            editModal.hide();
            fetchMyAdvances();
            showToast('Salary advance request updated successfully!', 'success');
        } catch (error) {
            try {
                if (error.message.startsWith('{') || error.message.startsWith('[')) {
                    setFormErrors(JSON.parse(error.message));
                } else {
                    setFormErrors({ error: error.message });
                }
            } catch {
                setFormErrors({ error: error.message });
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Employee Self Service"
                title="Salary Advance Requests"
            >
                <PageTitle title="My Salary Advance Requests" />

                <Row>
                    <Col xl={12}>
                        {/* Filters Container */}
                        <EmployeeSalaryAdvanceRequestFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                        />

                        {/* High-density SmartTable Section */}
                        <SmartTableSection
                            data={myAdvances}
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
                            onRowClick={handleViewDetails}
                        />
                    </Col>
                </Row>

                {/* Create Request Modal */}
                <CreateAdvanceRequestModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateSubmit}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                    formErrors={formErrors}
                />

                {/* Edit Request Modal */}
                <EditAdvanceRequestModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleEditSubmit}
                    record={selectedRecordForEdit}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                    formErrors={formErrors}
                />

                {/* View Details Modal */}
                <ViewAdvanceRequestModal
                    show={viewModal.open}
                    onHide={viewModal.hide}
                    record={selectedRecordForView}
                />

                {/* Deletion confirmation modals orchestrator */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmployeeSalaryAdvanceRequestPage;