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

import { employeeInvestmentManagementApi } from './utils/employeeInvestmentManagementApi';
import EmployeeInvestmentManagementFilters from './components/EmployeeInvestmentManagementFilters';
import { useEmployeeInvestmentManagementTableConfig } from './hooks/useEmployeeInvestmentManagementTableConfig';
import CreateEmployeeInvestmentManagementModal from './modals/CreateEmployeeInvestmentManagementModal';

const FEATURE_NAME = 'employee-investment-management';

export default function EmployeeInvestmentManagementPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'cancel', 'submit', 'audit-view', 'audit-view-model',
    ]);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await employeeInvestmentManagementApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    // 3. Static Utilities (Investment Types, Declaration Statuses) & Fiscal Years
    const [staticUtils, setStaticUtils] = useState({
        investmentTypeOptions: [],
        statusOptions: [],
    });

    const fiscalYearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        return Array.from({ length: 7 }, (_, i) => {
            const year = String(currentYear - 3 + i);
            return { value: year, label: year };
        });
    }, []);

    useEffect(() => {
        const loadStaticUtils = async () => {
            try {
                const res = await employeeInvestmentManagementApi.getUtils({ static: 'true' });
                const investmentTypeOptions = Object.entries(res?.investment_type || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                const statusOptions = Object.entries(res?.declaration_status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                setStaticUtils({ investmentTypeOptions, statusOptions });
            } catch (err) {
                console.error('[EmployeeInvestmentManagementPage] Failed to fetch static utils:', err);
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
            fiscal_year: {
                apiKey: 'static',
                queryParamKey: 'fiscal_year',
                label: 'Fiscal Year',
                options: fiscalYearOptions,
                isStatic: true,
            },
            status: {
                apiKey: 'static',
                queryParamKey: 'status',
                label: 'Declaration Status',
                options: staticUtils.statusOptions,
                isStatic: true,
            },
        }),
        [company, fiscalYearOptions, staticUtils.statusOptions]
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
    } = useDependencyDropdowns(employeeInvestmentManagementApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 5. Paginated List Fetching
    const {
        dataList: investments,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(employeeInvestmentManagementApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch investment records.',
    });

    // 6. Record Actions (View Navigation, Record History, Model History)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Employee Investment',
        basePath: '/investment/employee-investment-management',
        selectedCompany: company,
        historyApiFn: employeeInvestmentManagementApi.getHistory,
        modelHistoryApiFn: employeeInvestmentManagementApi.getModelHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name
                ? `${row.employee_details.employee_full_name} (${row.investment_type_display || row.investment_type || 'Investment'})`
                : 'Employee Investment',
    });

    // 7. Table Configuration (Only View Details & Record Audit History - NO inline edit/cancel/submit)
    const { columns, actions } = useEmployeeInvestmentManagementTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 8. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await employeeInvestmentManagementApi.create(formData);
            showToast('Employee investment declared successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                const companyParam = company ? `?company=${company}` : '';
                router.push(`/investment/employee-investment-management/${res.id}${companyParam}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create employee investment.', 'danger');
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
                subName="Investment Management"
                title="Employee Investment Management"
            >
                <PageTitle title="Employee Investment Management" />

                <Row>
                    <Col xl={12}>
                        <EmployeeInvestmentManagementFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            statusOptions={staticUtils.statusOptions}
                            fiscalYearOptions={fiscalYearOptions}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            title="Employee Investment Declarations"
                            titleIcon="solar:wallet-money-broken"
                            data={investments}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="search by employee name, id"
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
                            emptyText="No investment declarations found."
                        />
                    </Col>
                </Row>

                {/* Create Investment Modal */}
                <CreateEmployeeInvestmentManagementModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    investmentTypeOptions={staticUtils.investmentTypeOptions}
                    fiscalYearOptions={fiscalYearOptions}
                    submitting={submitting}
                />

                {/* Global Action Modals (Record History & Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
