'use client';

import { useMemo, useState } from 'react';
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
import { workBreakdownApi } from './utils/workBreakdownApi';
import WorkBreakdownFilters from './components/WorkBreakdownFilters';
import CreateWorkBreakdownModal from './modals/CreateWorkBreakdownModal';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useWorkBreakdownTableConfig } from './hooks/useWorkBreakdownTableConfig';
import { showToast } from '@/utils/toast';

const WorkBreakdownPage = () => {
    const FEATURE_NAME = 'work-breakdown';
    const router = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME);

    // ── Cascading Dropdown Schema ──────────────────────────────────────────────
    const dropdownFields = useMemo(() => ({
        work_type: {
            dependsOn: 'company',
            apiKey: 'work_type',
            queryParamKey: 'work_type_id',
            responseKey: 'work_type',
            searchParam: 'work_type_search',
            pageParam: 'work_type_page',
            label: 'Work Type',
            valueKey: 'id',
            labelKey: 'work_type',
        },
    }), []);

    // ── 1. Fetch companies list & manage active company selection context ──────
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => workBreakdownApi.getUtils({ static: 'true' }).then((r) => r.companies || []));

    // ── 2. Setup cascading dropdown filters & standard URL sync ────────────────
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
    } = useDependencyDropdowns(
        workBreakdownApi.getUtils,
        {
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            work_type: dropdownFields.work_type,
        },
        {
            defaultPageSize: 10,
        }
    );

    // ── 3. Fetch Paginated Work Breakdowns List ───────────────────────────────
    const {
        dataList: workBreakdowns,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchWorkBreakdowns,
    } = useFetchList(workBreakdownApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            work_type_id: activeFilters.work_type_id || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch work breakdowns.',
    });

    // ── Modals & Row Actions Setup ────────────────────────────────────────────
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Work Breakdown',
        basePath: '/project-management/work-breakdown',
        selectedCompany: company,
        deleteApiFn: workBreakdownApi.delete,
        historyApiFn: workBreakdownApi.getHistory,
        modelHistoryApiFn: workBreakdownApi.getHistory,
        recordLabel: (row) => row?.name || 'Work Breakdown',
        onDeleteSuccess: () => {
            fetchWorkBreakdowns(company, pageNo, pageSize, activeFilters);
        },
    });

    // Create Form Submission
    const handleCreateWorkBreakdown = async (payload) => {
        setSubmitting(true);
        try {
            const res = await workBreakdownApi.create(payload);
            showToast('Work Breakdown created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/project-management/work-breakdown/${res.id}?company=${company}`);
            } else {
                fetchWorkBreakdowns(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create work breakdown.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ── Table Config ──────────────────────────────────────────────────────────
    const { columns, actions } = useWorkBreakdownTableConfig({
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Project Management"
                title="Work Breakdowns"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            >
                <PageTitle title="Work Breakdowns" />

                <Row>
                    <Col xl={12}>
                        <WorkBreakdownFilters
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
                            utilsLoading={initLoading}
                        />

                        <SmartTableSection
                            data={workBreakdowns}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by name, code, worktype..."
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({
                                page_size: String(size),
                                page: '1',
                            })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={recordActions.handleView}
                            emptyText="No work breakdowns found for this company. Create the first one."
                            selectCompanyText="Select a company to load work breakdowns."
                        />
                    </Col>
                </Row>

                {/* Modals */}
                <CreateWorkBreakdownModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateWorkBreakdown}
                    companies={companies}
                    preselectedCompany={company}
                    preselectedWorkType={activeFilters.work_type_id || ''}
                    submitting={submitting}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default WorkBreakdownPage;
