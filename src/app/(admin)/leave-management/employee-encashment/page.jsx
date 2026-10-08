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
import { hrEncashmentApi } from './utils/hrEncashmentApi';
import HREncashmentFilters from './components/HREncashmentFilters';
import { useHREncashmentTableConfig } from './hooks/useHREncashmentTableConfig';
import CreateHREncashmentModal from './modals/CreateHREncashmentModal';

const FEATURE_NAME = 'hr-encashment';

export default function HREncashmentManagementPage() {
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
        const res = await hrEncashmentApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    // 3. Static Utilities (Statuses, etc.)
    const [staticUtils, setStaticUtils] = useState({
        statusOptions: [],
    });
    const [utilsLoading, setUtilsLoading] = useState(true);

    useEffect(() => {
        const loadStaticUtils = async () => {
            try {
                const res = await hrEncashmentApi.getUtils({ static: 'true' });
                const statusOptions = Object.entries(res?.status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                setStaticUtils({ statusOptions });
            } catch (err) {
                console.error('[HREncashmentManagementPage] Failed to fetch static utils:', err);
            } finally {
                setUtilsLoading(false);
            }
        };
        loadStaticUtils();
    }, []);

    // 4. Cascading Dropdown Schema & URL Sync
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
                labelKey: (emp) => {
                    const name = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                        .filter(Boolean)
                        .join(' ');
                    return `${name || emp.employee_id} (${emp.employee_id})`;
                },
            },
            status: {
                apiKey: 'static',
                queryParamKey: 'status',
                label: 'Status',
                options: staticUtils.statusOptions,
                isStatic: true,
            },
            year: {
                apiKey: 'static',
                queryParamKey: 'year',
                label: 'Year',
                isStatic: true,
            },
        }),
        [company, staticUtils.statusOptions]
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
    } = useDependencyDropdowns(hrEncashmentApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 5. Paginated List Fetching
    const {
        dataList: requests,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(hrEncashmentApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !companyLoading,
        errorMessage: 'Failed to fetch encashment records.',
    });

    // 6. Record Actions (View Navigation, Record Audit History, Model History)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Encashment Request',
        basePath: '/leave-management/employee-encashment',
        selectedCompany: company,
        historyApiFn: hrEncashmentApi.getHistory,
        modelHistoryApiFn: hrEncashmentApi.getModelHistory,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name
                ? `${row.employee_details.employee_full_name} (Request #${row.id})`
                : `Request #${row?.id}`,
    });

    // 7. Table Configuration (Only View Details & Record Audit History on list page)
    const { columns, actions } = useHREncashmentTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 8. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await hrEncashmentApi.create(formData);
            showToast('Encashment request created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                const companyParam = company ? `?company=${company}` : '';
                router.push(`/leave-management/employee-encashment/${res.id}${companyParam}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            let errorText = err.message || 'Failed to create encashment request.';
            try {
                const parsed = JSON.parse(err.message);
                if (parsed.non_field_errors) {
                    errorText = Array.isArray(parsed.non_field_errors)
                        ? parsed.non_field_errors.join('; ')
                        : parsed.non_field_errors;
                } else if (parsed.detail || parsed.error) {
                    errorText = parsed.detail || parsed.error;
                }
            } catch (_) {}
            showToast(errorText, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading || utilsLoading}
                subName="Leave Management"
                title="Employee Encashment Management"
            >
                <PageTitle title="Employee Encashment Management" subName="Leave Management" />

                <Row>
                    <Col xl={12}>
                        {/* High-Density Cascading Filter Bar */}
                        <HREncashmentFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            statusOptions={staticUtils.statusOptions}
                            year={activeFilters.year || ''}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel !== false}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        {/* Paginated Data Grid */}
                        <SmartTableSection
                            data={requests}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="Search by name, employee id..."
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                            guideId="hr-encashment.list"
                            emptyMessage="No encashment records found for the selected company and filters."
                        />
                    </Col>
                </Row>

                {/* Create Encashment Modal */}
                <CreateHREncashmentModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Record and Model Audit History Modals */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
