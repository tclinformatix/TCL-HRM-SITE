'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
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
import { resignationApi } from './utils/resignationApi';
import ResignationFilters from './components/ResignationFilters';
import { useResignationTableConfig } from './hooks/useResignationTableConfig';
import CreateResignationModal from './modals/CreateResignationModal';

const FEATURE_NAME = 'employee-resignation-management';

export default function ResignationManagementPage() {
    const router = useRouter();
    const searchParams = useSearchParams();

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
        const res = await resignationApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    // 3. Static Utilities (Reasons, Statuses, Notice Types) & Policy Options
    const [staticUtils, setStaticUtils] = useState({
        reasonOptions: [],
        statusOptions: [],
        noticePeriodOptions: [],
    });
    const [noticePeriodPolicyOptions, setNoticePeriodPolicyOptions] = useState([]);

    useEffect(() => {
        const loadStaticUtils = async () => {
            try {
                const res = await resignationApi.getUtils({ static: 'true' });
                const reasonOptions = Object.entries(res?.resignation_reason || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                const statusOptions = Object.entries(res?.status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                const noticePeriodOptions = Object.entries(res?.notice_period || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                setStaticUtils({ reasonOptions, statusOptions, noticePeriodOptions });
            } catch (err) {
                console.error('[ResignationManagementPage] Failed to fetch static utils:', err);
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
                const res = await resignationApi.getUtils({
                    company_id: company,
                    resignation_policy: 'true',
                });
                const policyList =
                    res?.resignation_policy?.results ||
                    (Array.isArray(res?.resignation_policy) ? res.resignation_policy : []);
                const opts = policyList.map((p) => ({
                    value: String(p.id),
                    label: p.notice_period_name || `Policy #${p.id}`,
                }));
                setNoticePeriodPolicyOptions(opts);
            } catch (err) {
                console.error('[ResignationManagementPage] Failed to fetch resignation policy:', err);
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
        [company, noticePeriodPolicyOptions, staticUtils.statusOptions]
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
    } = useDependencyDropdowns(resignationApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 5. Paginated List Fetching
    const {
        dataList: resignations,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(resignationApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch resignation records.',
    });

    // 6. Record Actions (View Navigation, Record History, Model History)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Resignation Request',
        basePath: '/offboarding/employee-resignation-management',
        selectedCompany: company,
        historyApiFn: resignationApi.getHistory,
        modelHistoryApiFn: resignationApi.getModelHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name || row?.employee_details?.name || 'Resignation Request',
    });

    // 7. Table Configuration (Only View Details & Record Audit History as requested)
    const { columns, actions } = useResignationTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 8. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await resignationApi.create(formData);
            showToast('Resignation request created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/offboarding/employee-resignation-management/${res.id}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create resignation request.', 'danger');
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
                subName="Offboarding"
                title="Employee Resignation Management"
            >
                <PageTitle title="Employee Resignation Management" />

                <Row>
                    <Col xl={12}>
                        <ResignationFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            statusOptions={staticUtils.statusOptions}
                            noticePeriodTypeOptions={noticePeriodPolicyOptions}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            title="Resignation Requests"
                            titleIcon="solar:user-cross-broken"
                            data={resignations}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by name, employee id..."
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
                            emptyText="No resignation requests found."
                        />
                    </Col>
                </Row>

                {/* Create Resignation Modal */}
                <CreateResignationModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    reasonOptions={staticUtils.reasonOptions}
                    noticePeriodOptions={staticUtils.noticePeriodOptions}
                    submitting={submitting}
                />

                {/* Global Action Modals (Record History & Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
