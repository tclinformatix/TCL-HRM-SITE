'use client';

import { useMemo, useState, useEffect } from 'react';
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
            apiKey: 'work_breakdown_hierarchy',
            queryParamKey: 'parent_id',
            responseKey: 'work_breakdown_hierarchy',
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

    const handleRowClick = async (row, e) => {
        if (
            e?.target?.closest('button') ||
            e?.target?.closest('a') ||
            e?.target?.closest('.btn') ||
            e?.target?.closest('.RichActionDropdown') ||
            e?.target?.closest('.copy-btn')
        ) {
            return;
        }

        if (!row.has_children) {
            recordActions.handleView(row);
            return;
        }

        if (expandedIds.has(row.id)) {
            collapseNode(row.id, row.level);
        } else {
            await expandNode(row.id, row.level);
        }
    };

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
        expandedIds,
        loadingIds,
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
                            data={items}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by name, code, worktype..."
                            pagination={null}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            company={company}
                            onRowClick={handleRowClick}
                            emptyText="No work breakdowns found for this company. Create the first one."
                            selectCompanyText="Select a company to load work breakdowns."
                        />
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
                        preselectedProject={activeFilters.project_code || ''}
                        preselectedWorkType={activeFilters.work_type_id || ''}
                        submitting={submitting}
                    />
                )}

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default WorkBreakdownPage;
