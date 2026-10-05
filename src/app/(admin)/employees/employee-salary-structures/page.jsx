'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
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

import { employeeSalaryStructureApi } from './utils/employeeSalaryStructureApi';
import EmployeeSalaryStructureFilters from './components/EmployeeSalaryStructureFilters';
import { useEmployeeSalaryStructureTableConfig } from './hooks/useEmployeeSalaryStructureTableConfig';
import CreateEmployeeSalaryStructureModal from './modals/CreateEmployeeSalaryStructureModal';

const FEATURE_NAME = 'employee-salary-structures';

export default function EmployeeSalaryStructuresPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await employeeSalaryStructureApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    // 3. Cascading Dropdowns Configuration & URL Sync
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            employee: {
                dependsOn: 'company',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employees',
                searchParam: 'employee_search',
                pageParam: 'employees_page',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (emp) =>
                    [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ') +
                    ' (' + emp.employee_id + ')',
            },
            salary_structure: {
                dependsOn: 'company',
                apiKey: 'salary_structure',
                queryParamKey: 'salary_structure_id',
                responseKey: 'salary_structure',
                label: 'Salary Structure',
                valueKey: 'id',
                labelKey: 'structure_name',
            },
            is_active: {
                apiKey: 'static',
                queryParamKey: 'is_active',
                label: 'Status',
                options: [
                    { value: 'true', label: 'Active' },
                    { value: 'false', label: 'Inactive' },
                ],
                isStatic: true,
            },
        }),
        [company]
    );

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
    } = useDependencyDropdowns(employeeSalaryStructureApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 4. Paginated List Fetching
    const {
        dataList: structures,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(employeeSalaryStructureApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch employee salary structures.',
    });

    // 5. Record Actions (View Navigation, Record History, Model History)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Employee Salary Structure',
        basePath: '/employees/employee-salary-structures',
        selectedCompany: company,
        historyApiFn: employeeSalaryStructureApi.getHistory,
        modelHistoryApiFn: employeeSalaryStructureApi.getModelHistory,
        recordLabel: (row) => {
            const empName = row?.employee_full_name || row?.employee_details?.employee_full_name || row?.employee;
            const structName = row?.structure_name || row?.salary_structure_details?.structure_name || 'Salary Structure';
            return empName ? `${empName} (${structName})` : 'Employee Salary Structure';
        },
    });

    // 6. Table Configuration (Only View Details & Record Audit History - NO inline edit or delete)
    const { columns, actions } = useEmployeeSalaryStructureTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 7. Create Handler
    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const res = await employeeSalaryStructureApi.create(payload);
            showToast('Employee salary structure assigned successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/employees/employee-salary-structures/${res.id}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to assign salary structure.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                selectedCompany={company}
                subName="Core HR"
                title="Employee Salary Structures"
            >
                <PageTitle title="Employee Salary Structures" />

                <Row>
                    <Col xl={12}>
                        <EmployeeSalaryStructureFilters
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
                        />

                        <SmartTableSection
                            guideId="employee-salary-structures.list"
                            title="Salary Structure Assignments"
                            titleIcon="solar:wallet-money-broken"
                            data={structures}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="search by employee id, name ,structure name"
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) =>
                                patchUrl({
                                    page_size: String(size),
                                    page: '1',
                                })
                            }
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No employee salary structure assignments found."
                        />
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateEmployeeSalaryStructureModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Global Action Modals (Record History & Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
