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
import { workTypeApi, workTypeBulkApi } from './utils/workTypeApi';
import WorkTypeFilters from './components/WorkTypeFilters';
import WorkTypeStatsStrip from './components/WorkTypeStatsStrip';
import AnalyticsButton from '@/components/ui/AnalyticsButton';
import CreateWorkTypeModal from './modals/CreateWorkTypeModal';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useWorkTypeTableConfig } from './hooks/useWorkTypeTableConfig';
import { showToast } from '@/utils/toast';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';

const WorkTypePage = () => {
    const FEATURE_NAME = 'work-type';
    const router = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export',
        'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json',
    ]);

    // ── Cascading Dropdown Schema ──────────────────────────────────────────────
    const dropdownFields = useMemo(() => ({
        project: {
            dependsOn: 'company',
            apiKey: 'project',
            queryParamKey: 'project_code',
            responseKey: 'projects',
            searchParam: 'project_search',
            pageParam: 'project_page',
            label: 'Project',
            valueKey: 'project_code',
            labelKey: (p) => (p.project_name ? `${p.project_name} (${p.project_code})` : p.project_code || ''),
        },
    }), []);

    // ── 1. Fetch companies list & manage active company selection context ──────
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => workTypeApi.getUtils({ static: 'true' }).then((r) => r.companies || []));

    const [showStats, setShowStats] = useState(false);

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
        workTypeApi.getUtils,
        {
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            project: dropdownFields.project,
        },
        {
            defaultPageSize: 10,
        }
    );

    // ── 3. Fetch Paginated Work Types List ─────────────────────────────────────
    const {
        dataList: workTypes,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchWorkTypes,
    } = useFetchList(workTypeApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            project_code: activeFilters.project_code || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch work types.',
    });

    // ── Modals & Row Actions Setup ────────────────────────────────────────────
    const createModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    const [submitting, setSubmitting] = useState(false);
    const [statsRefreshKey, setStatsRefreshKey] = useState(0);

    const recordActions = useRecordActions({
        modelName: 'Work Type',
        basePath: '/project-management/work-type',
        selectedCompany: company,
        deleteApiFn: workTypeApi.delete,
        historyApiFn: workTypeApi.getHistory,
        modelHistoryApiFn: workTypeApi.getHistory,
        recordLabel: (row) => row?.work_type || 'Work Type',
        onDeleteSuccess: () => {
            fetchWorkTypes(company, pageNo, pageSize, activeFilters);
            setStatsRefreshKey((prev) => prev + 1);
        },
    });

    // Create Form Submission
    const handleCreateWorkType = async (payload) => {
        setSubmitting(true);
        try {
            const res = await workTypeApi.create(payload);
            showToast('Work Type created successfully.', 'success');
            createModal.hide();
            setStatsRefreshKey((prev) => prev + 1);
            if (res && res.id) {
                router.push(`/project-management/work-type/${res.id}?company=${company}`);
            } else {
                fetchWorkTypes(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create work type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ── Table Config ──────────────────────────────────────────────────────────
    const { columns, actions } = useWorkTypeTableConfig({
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
                title="Work Types"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            >
                <PageTitle title="Work Types" />

                <Row>
                    <Col xl={12}>
                        <WorkTypeFilters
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
                            onCreateWorkType={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                            can={can}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                            canExport={can.export}
                            exportFilters={{
                                project_code: activeFilters.project_code || undefined,
                                search: activeFilters.search || undefined,
                            }}
                            preActions={
                                <AnalyticsButton
                                    show={showStats}
                                    onClick={() => setShowStats(!showStats)}
                                />
                            }
                        />

                        {company && (
                            <WorkTypeStatsStrip
                                companyId={company}
                                projectCode={activeFilters.project_code}
                                isOpen={showStats}
                                onClose={() => setShowStats(false)}
                                refreshTrigger={statsRefreshKey}
                            />
                        )}

                        <SmartTableSection
                            data={workTypes}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by work type..."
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
                            emptyText={activeFilters.project_code
                                ? 'This project has no work types yet.'
                                : 'No work types found for this company. Create the first one.'}
                            selectCompanyText="Select a company to load work types."
                            emptyAction={can.create ? {
                                label: 'Create Work Type',
                                icon: 'solar:add-circle-broken',
                                onClick: createModal.show,
                            } : null}
                        />
                    </Col>
                </Row>

                <CreateWorkTypeModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateWorkType}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={workTypeBulkApi}
                    company={company}
                    title="Bulk Upload Work Types"
                    onCompleted={() => {
                        fetchWorkTypes(company, pageNo, pageSize, activeFilters);
                        setStatsRefreshKey((prev) => prev + 1);
                    }}
                />

                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={workTypeBulkApi}
                    company={company}
                    title="Work Type Bulk Upload History"
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default WorkTypePage;
