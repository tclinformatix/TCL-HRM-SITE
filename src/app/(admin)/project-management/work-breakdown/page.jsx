'use client';

import { useMemo, useState, useEffect } from 'react';
import { Col, Row, Card, CardBody, CardHeader, Badge, InputGroup, Form, Spinner } from 'react-bootstrap';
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
import { workBreakdownApi, workBreakdownBulkApi } from './utils/workBreakdownApi';
import WorkBreakdownFilters from './components/WorkBreakdownFilters';
import WorkBreakdownStatsStrip from './components/WorkBreakdownStatsStrip';
import AnalyticsButton from '@/components/ui/AnalyticsButton';
import CreateWorkBreakdownModal from './modals/CreateWorkBreakdownModal';
import EditWorkBreakdownModal from './modals/EditWorkBreakdownModal';
import { showToast } from '@/utils/toast';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Button from '@/components/ui/AppButton';
import TreeTableView from '@/components/table/TreeTableView';
import { useWorkBreakdownTableConfig } from './hooks/useWorkBreakdownTableConfig';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';

const WorkBreakdownPage = () => {
    const FEATURE_NAME = 'work-breakdown';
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
        work_type: {
            dependsOn: 'project',
            apiKey: 'work_type',
            queryParamKey: 'work_type_id',
            responseKey: 'work_type',
            searchParam: 'work_type_search',
            pageParam: 'work_type_page',
            label: 'Work Type',
            valueKey: 'id',
            labelKey: 'work_type',
        },
        parent: {
            dependsOn: 'work_type',
            apiKey: 'work_breakdown',
            queryParamKey: 'parent_id',
            responseKey: 'work_breakdown',
            searchParam: 'parent_search',
            pageParam: 'parent_page',
            label: 'Parent Work Breakdown',
            valueKey: 'id',
            labelKey: (item) => (item.code ? `${item.name} (${item.code})` : item.name || ''),
        },
    }), []);

    // ── 1. Fetch companies list & manage active company selection context ──────
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => workBreakdownApi.getUtils({ static: 'true' }).then((r) => r.companies || []));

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
    } = useDependencyDropdowns(
        workBreakdownApi.getUtils,
        {
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            project: dropdownFields.project,
            work_type: dropdownFields.work_type,
            parent: dropdownFields.parent,
        },
        {
            defaultPageSize: 10,
        }
    );

    // ── 3. Fetch Paginated Work Breakdowns List ───────────────────────────────
    const {
        dataList: workBreakdowns,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchWorkBreakdowns,
    } = useFetchList(workBreakdownApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            project_code: activeFilters.project_code || undefined,
            work_type_id: activeFilters.work_type_id || undefined,
            parent_id: activeFilters.parent_id || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch work breakdowns.',
        mapData: (res) => (Array.isArray(res) ? res : (res?.results || [])),
    });

    // ── Tree state management for parent-child relationship ───────────────────
    const [items, setItems] = useState([]);
    const [expandedIds, setExpandedIds] = useState(new Set());
    const [loadingIds, setLoadingIds] = useState(new Set());

    useEffect(() => {
        setItems((workBreakdowns || []).map((wb) => ({ ...wb, level: 0 })));
        setExpandedIds(new Set());
        setLoadingIds(new Set());
    }, [workBreakdowns]);

    const expandNode = async (id, level) => {
        setLoadingIds((prev) => {
            const next = new Set(prev);
            next.add(id);
            return next;
        });
        try {
            const res = await workBreakdownApi.get({
                company_id: company,
                parent_id: id,
            });
            const children = Array.isArray(res) ? res : (res?.results || []);
            const mappedChildren = children.map((c) => ({ ...c, level: level + 1 }));

            setItems((prev) => {
                const idx = prev.findIndex((item) => item.id === id);
                if (idx === -1) return prev;
                const updated = [...prev];
                updated.splice(idx + 1, 0, ...mappedChildren);
                return updated;
            });

            setExpandedIds((prev) => {
                const next = new Set(prev);
                next.add(id);
                return next;
            });
        } catch (err) {
            showToast(err.message || 'Failed to load children.', 'danger');
        } finally {
            setLoadingIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        }
    };

    const collapseNode = (id, level) => {
        setExpandedIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
        });

        setItems((prev) => {
            const idx = prev.findIndex((item) => item.id === id);
            if (idx === -1) return prev;

            let count = 0;
            for (let i = idx + 1; i < prev.length; i++) {
                if (prev[i].level > level) {
                    count++;
                } else {
                    break;
                }
            }

            if (count === 0) return prev;
            const updated = [...prev];
            updated.splice(idx + 1, count);
            return updated;
        });
    };

    const handleRowClick = (row, e) => {
        if (
            e?.target?.closest('button') ||
            e?.target?.closest('a') ||
            e?.target?.closest('.btn') ||
            e?.target?.closest('.RichActionDropdown') ||
            e?.target?.closest('.copy-btn')
        ) {
            return;
        }

        recordActions.handleView(row);
    };

    // ── Modals & Row Actions Setup ────────────────────────────────────────────
    const createModal = useModal();
    const editModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    const [submitting, setSubmitting] = useState(false);
    const [editRecord, setEditRecord] = useState(null);
    const [createModalPreselect, setCreateModalPreselect] = useState({
        project: '',
        workType: '',
        parent: '',
        workTypeObj: null,
        parentObj: null,
    });

    const handleCreateClick = () => {
        setCreateModalPreselect({
            project: activeFilters.project_code || '',
            workType: activeFilters.work_type_id || '',
            parent: '',
            workTypeObj: null,
            parentObj: null,
        });
        createModal.show();
    };

    const handleEditClick = async (row) => {
        try {
            const details = await workBreakdownApi.getById(row.id);
            setEditRecord(details);
            editModal.show();
        } catch (err) {
            showToast(err.message || 'Failed to load details.', 'danger');
        }
    };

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

    // Edit Form Submission
    const handleEditWorkBreakdown = async (payload) => {
        setSubmitting(true);
        try {
            await workBreakdownApi.update(editRecord.id, payload);
            showToast('Work Breakdown updated successfully.', 'success');
            editModal.hide();
            fetchWorkBreakdowns(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to update work breakdown.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Load columns and actions from hook
    const { columns, actions: tableActions } = useWorkBreakdownTableConfig({
        recordActions,
        can,
        onCreateChild: async (row) => {
            try {
                const details = await workBreakdownApi.getById(row.id);
                const projectCode = details.project?.project_code || details.project_code || '';
                const workTypeId = details.work_type?.id || '';
                setCreateModalPreselect({
                    project: projectCode,
                    workType: String(workTypeId),
                    parent: String(row.id),
                    workTypeObj: details.work_type,
                    parentObj: details,
                });
                createModal.show();
            } catch (err) {
                showToast(err.message || 'Failed to load parent details.', 'danger');
            }
        },
        onEdit: handleEditClick,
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
                            onCreateClick={handleCreateClick}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                            can={can}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                            canExport={can.export}
                            exportFilters={{
                                project_code: activeFilters.project_code || undefined,
                                work_type_id: activeFilters.work_type_id || undefined,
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
                            <WorkBreakdownStatsStrip
                                companyId={company}
                                projectCode={activeFilters.project_code}
                                isOpen={showStats}
                                onClose={() => setShowStats(false)}
                            />
                        )}

                        {/* Custom Chart of Accounts style Tree Table */}
                        <Card className="border shadow-sm mb-3">
                            <CardHeader className="py-2 border-bottom bg-transparent">
                                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                                    <span className="fw-medium d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:folder-open-broken" className="fs-16 text-primary" />
                                        Work Breakdown List
                                        {company && items.length > 0 && (
                                            <Badge bg="soft-primary" text="primary" className="px-2 py-1">
                                                {items.length} records
                                            </Badge>
                                        )}
                                    </span>

                                    <div style={{ maxWidth: 320, width: '100%' }}>
                                        <InputGroup size="sm">
                                            <InputGroup.Text className="bg-light border-end-0">
                                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                className="border-start-0 bg-light"
                                                placeholder="Search by name, code, worktype..."
                                                value={searchText}
                                                onChange={(e) => setSearchText(e.target.value)}
                                            />
                                            {searchText && (
                                                <Button variant="outline-secondary" onClick={() => setSearchText('')} style={{ padding: '0.25rem 0.5rem' }}>
                                                    <IconifyIcon icon="solar:close-circle-broken" />
                                                </Button>
                                            )}
                                        </InputGroup>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardBody className="p-0">
                                {!company ? (
                                    <div className="text-center py-5 text-muted">
                                        <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                                        <h5>No Company Selected</h5>
                                        <p>Select a company to load work breakdowns.</p>
                                    </div>
                                ) : tableLoading ? (
                                    <div className="text-center py-5">
                                        <Spinner animation="border" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </Spinner>
                                        <p className="mt-2 text-muted">Loading work breakdowns...</p>
                                    </div>
                                ) : items.length > 0 ? (
                                    <TreeTableView
                                        data={items}
                                        columns={columns}
                                        actions={tableActions}
                                        expandedIds={expandedIds}
                                        loadingIds={loadingIds}
                                        onToggleExpand={(row) => {
                                            if (expandedIds.has(row.id)) {
                                                collapseNode(row.id, row.level);
                                            } else {
                                                expandNode(row.id, row.level);
                                            }
                                        }}
                                        onRowClick={handleRowClick}
                                    />
                                ) : (
                                    <div className="text-center py-5 text-muted">
                                        <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                                        <h5>No Work Breakdowns Found</h5>
                                        <p>
                                            {activeFilters.project_code
                                                ? 'This project has no work breakdowns yet.'
                                                : 'Create the first one to get started.'}
                                        </p>
                                        {can.create && (
                                            <Button variant="primary" size="sm" onClick={handleCreateClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Work Breakdown
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Modals */}
                {createModal.open && (
                    <CreateWorkBreakdownModal
                        show={createModal.open}
                        onHide={createModal.hide}
                        onSubmit={handleCreateWorkBreakdown}
                        companies={companies}
                        preselectedCompany={company}
                        preselectedProject={createModalPreselect.project}
                        preselectedWorkType={createModalPreselect.workType}
                        preselectedParent={createModalPreselect.parent}
                        preselectedWorkTypeObj={createModalPreselect.workTypeObj}
                        submitting={submitting}
                    />
                )}

                {editModal.open && editRecord && (
                    <EditWorkBreakdownModal
                        show={editModal.open}
                        onHide={editModal.hide}
                        onSubmit={handleEditWorkBreakdown}
                        workBreakdown={editRecord}
                        submitting={submitting}
                    />
                )}

                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={workBreakdownBulkApi}
                    company={company}
                    title="Bulk Upload Work Breakdowns"
                    onCompleted={() => fetchWorkBreakdowns(company, pageNo, pageSize, activeFilters)}
                />

                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={workBreakdownBulkApi}
                    company={company}
                    title="Work Breakdown Bulk Upload History"
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default WorkBreakdownPage;
