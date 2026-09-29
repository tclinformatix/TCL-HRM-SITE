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
import { terminationApi } from './utils/terminationApi';
import TerminationFilters from './components/TerminationFilters';
import { useTerminationTableConfig } from './hooks/useTerminationTableConfig';
import CreateTerminationModal from './modals/CreateTerminationModal';

const FEATURE_NAME = 'employee-termination-management';

export default function EmployeeTerminationManagementPage() {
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
    } = useCompanyFilter(
        async () => {
            const res = await terminationApi.getUtils({ static: 'true' });
            return res?.companies || [];
        },
        { urlKey: 'company_id' }
    );

    // 3. Static Utilities & Dynamic Policies
    const [staticUtils, setStaticUtils] = useState({
        terminationTypeOptions: [],
        terminationReasonOptions: [],
        initiatedByOptions: [],
        statusOptions: [],
    });
    const [noticePeriodPolicyOptions, setNoticePeriodPolicyOptions] = useState([]);

    useEffect(() => {
        const loadStaticUtils = async () => {
            try {
                const res = await terminationApi.getUtils({ static: 'true' });
                const terminationTypeOptions = Object.entries(res?.termination_type || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                const terminationReasonOptions = Object.entries(res?.termination_reason || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                const initiatedByOptions = Object.entries(res?.initiated_by || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                const statusOptions = Object.entries(res?.status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));

                setStaticUtils({
                    terminationTypeOptions,
                    terminationReasonOptions,
                    initiatedByOptions,
                    statusOptions,
                });
            } catch (err) {
                console.error('[EmployeeTerminationManagementPage] Failed to fetch static utils:', err);
            }
        };
        loadStaticUtils();
    }, []);

    useEffect(() => {
        const fetchPolicies = async () => {
            if (!company) {
                setNoticePeriodPolicyOptions([]);
                return;
            }
            try {
                const res = await terminationApi.getUtils({
                    company_id: company,
                    termination_policy: 'true',
                });
                const policyList =
                    res?.termination_policy?.results ||
                    (Array.isArray(res?.termination_policy) ? res.termination_policy : []);
                const opts = policyList.map((p) => ({
                    value: String(p.id),
                    label: `${p.notice_period_name || 'Policy'} (${p.notice_period_days ?? 30} Days)`,
                }));
                setNoticePeriodPolicyOptions(opts);
            } catch (err) {
                console.error('[EmployeeTerminationManagementPage] Failed to fetch termination policy:', err);
                setNoticePeriodPolicyOptions([]);
            }
        };
        fetchPolicies();
    }, [company]);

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
            termination_type: {
                apiKey: 'static',
                queryParamKey: 'termination_type',
                label: 'Termination Type',
                options: staticUtils.terminationTypeOptions,
                isStatic: true,
            },
            termination_reason: {
                apiKey: 'static',
                queryParamKey: 'termination_reason',
                label: 'Termination Reason',
                options: staticUtils.terminationReasonOptions,
                isStatic: true,
            },
            notice_period_type: {
                apiKey: 'static',
                queryParamKey: 'notice_period_type',
                label: 'Notice Period Type',
                options: noticePeriodPolicyOptions,
                isStatic: true,
            },
            status: {
                apiKey: 'static',
                queryParamKey: 'status',
                label: 'Status',
                options: staticUtils.statusOptions,
                isStatic: true,
            },
        }),
        [
            company,
            noticePeriodPolicyOptions,
            staticUtils.terminationTypeOptions,
            staticUtils.terminationReasonOptions,
            staticUtils.statusOptions,
        ]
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
    } = useDependencyDropdowns(terminationApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 5. Paginated List Fetching
    const {
        dataList: terminations,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(terminationApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch employee terminations.',
    });

    // 6. Modal Controllers
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    // 7. Record Actions (Row History, Model History)
    const recordActions = useRecordActions({
        modelName: 'Termination Record',
        basePath: '/offboarding/employee-termination-management',
        selectedCompany: company,
        urlCompanyKey: 'company_id',
        historyApiFn: terminationApi.getHistory,
        modelHistoryApiFn: terminationApi.getModelHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name || row?.employee_details?.name || `#${row?.id}`,
    });

    // Handlers
    const handleView = (row) => {
        if (!row?.id) return;
        const companyQuery = company ? `?company_id=${company}` : '';
        router.push(`/offboarding/employee-termination-management/${row.id}${companyQuery}`);
    };

    const handleHistory = (row) => {
        recordActions.recordHistoryModal.show(row);
    };

    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await terminationApi.create(formData);
            showToast('Employee termination created successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id;
            if (newId) {
                const companyQuery = company ? `?company_id=${company}` : '';
                router.push(`/offboarding/employee-termination-management/${newId}${companyQuery}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create employee termination.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 8. Table Configuration (Only View Details & Record History on the List Page)
    const { columns, actions } = useTerminationTableConfig({
        can,
        onView: handleView,
        onHistory: handleHistory,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading}
                selectedCompany={company}
                subName="Offboarding"
                title="Employee Termination Management"
            >
                <PageTitle title="Employee Termination Management" />

                <Row>
                    <Col xl={12}>
                        {/* Filters & Actions Header */}
                        <TerminationFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            statusOptions={staticUtils.statusOptions}
                            terminationTypeOptions={staticUtils.terminationTypeOptions}
                            terminationReasonOptions={staticUtils.terminationReasonOptions}
                            noticePeriodTypeOptions={noticePeriodPolicyOptions}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        {/* Smart Table Section */}
                        <SmartTableSection
                            title="Termination Records"
                            titleIcon="solar:user-block-rounded-broken"
                            data={terminations}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="search by employee name, employee id"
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
                            onRowClick={handleView}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No termination records found for the selected company."
                        />
                    </Col>
                </Row>

                {/* Create Termination Modal */}
                <CreateTerminationModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    terminationTypeOptions={staticUtils.terminationTypeOptions}
                    terminationReasonOptions={staticUtils.terminationReasonOptions}
                    initiatedByOptions={staticUtils.initiatedByOptions}
                    submitting={submitting}
                />

                {/* Action Modals (Record History, Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
