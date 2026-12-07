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

// Module-Specific API, Components, Modals, and Table Config
import { salaryIncrementManagementApi } from './utils/salaryIncrementManagementApi';
import SalaryIncrementManagementFilters from './components/SalaryIncrementManagementFilters';
import { useSalaryIncrementManagementTableConfig } from './hooks/useSalaryIncrementManagementTableConfig';
import CreateSalaryIncrementModal from './modals/CreateSalaryIncrementModal';
import { EMPLOYEE_DROPDOWN_CONFIG, STATUS_DROPDOWN_CONFIG } from './utils/dropdownConfigs';

const FEATURE_NAME = 'employee-salary-increment-management';

export default function SalaryIncrementManagementPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'cancel',
        'submit',
        'audit-view',
        'audit-view-model',
    ]);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await salaryIncrementManagementApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    // 3. Static Utilities (Status options)
    const [statusOptions, setStatusOptions] = useState([]);

    useEffect(() => {
        const loadStaticUtils = async () => {
            try {
                const res = await salaryIncrementManagementApi.getUtils({ static: 'true' });
                const opts = Object.entries(res?.status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                setStatusOptions(opts);
            } catch (err) {
                console.error('[SalaryIncrementManagementPage] Failed to fetch static utils:', err);
            }
        };
        loadStaticUtils();
    }, []);

    // 4. Cascading Dropdowns & URL Synchronization
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            employee: {
                ...EMPLOYEE_DROPDOWN_CONFIG,
                dependsOn: 'company',
            },
            status: {
                ...STATUS_DROPDOWN_CONFIG,
                options: statusOptions,
            },
        }),
        [company, statusOptions]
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
    } = useDependencyDropdowns(salaryIncrementManagementApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 5. Paginated List Fetching
    const {
        dataList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(salaryIncrementManagementApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !companyLoading && Boolean(company),
    });

    // 6. Record Actions Orchestration (View, Audit History)
    const createModal = useModal();
    const recordActions = useRecordActions({
        modelName: 'Salary Increment',
        basePath: '/salary-appraisal/employee-salary-increment-management',
        selectedCompany: company,
        historyApiFn: salaryIncrementManagementApi.getHistory,
        modelHistoryApiFn: salaryIncrementManagementApi.getModelHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name ||
            row?.employee_details?.employee_id ||
            'Salary Increment Request',
    });

    const handleViewRecord = useCallback(
        (row) => {
            if (!row?.id) return;
            router.push(`/salary-appraisal/employee-salary-increment-management/${row.id}`);
        },
        [router]
    );

    const { columns, actions } = useSalaryIncrementManagementTableConfig({
        can,
        onView: handleViewRecord,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 7. Creation Flow
    const [submittingCreate, setSubmittingCreate] = useState(false);

    const handleCreate = async (payload) => {
        setSubmittingCreate(true);
        try {
            const res = await salaryIncrementManagementApi.create(payload);
            showToast('Salary increment request created successfully.', 'success');
            createModal.hide();
            if (res?.id) {
                router.push(`/salary-appraisal/employee-salary-increment-management/${res.id}`);
            } else {
                fetchList();
            }
        } catch (err) {
            console.error('Failed to create salary increment:', err);
            showToast(err.message || 'Failed to create salary increment request', 'danger');
        } finally {
            setSubmittingCreate(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                subName="Promotion and Appraisal"
                title="Employee Salary Increment Management"
            >
                <PageTitle title="Employee Salary Increment Management" />

                <Row>
                    <Col xl={12}>
                        <SalaryIncrementManagementFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            statusOptions={statusOptions}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            data={dataList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by name or employee id..."
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={handleViewRecord}
                        />
                    </Col>
                </Row>

                <CreateSalaryIncrementModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submittingCreate}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
