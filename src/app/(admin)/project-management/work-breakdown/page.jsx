'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import { toPositiveInt } from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useModal } from '@/hooks/useModalView';
import { workBreakdownApi } from './utils/workBreakdownApi';
import WorkBreakdownFilters from './components/WorkBreakdownFilters';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useWorkBreakdownTableConfig } from './hooks/useWorkBreakdownTableConfig';
import useUrlFilter from '@/hooks/useUrlFilter';
import { showToast } from '@/utils/toast';
import CreateWorkBreakdownModal from './components/CreateWorkBreakdownModal';

const WorkBreakdownPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
        'work-breakdown': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
    });

    const can = useMemo(() => ({
        view: hasPermission('work-breakdown', 'view'),
        create: hasPermission('work-breakdown', 'create'),
        update: hasPermission('work-breakdown', 'update'),
        delete: hasPermission('work-breakdown', 'delete'),
        auditView: hasPermission('work-breakdown', 'audit-view'),
        auditViewModel: hasPermission('work-breakdown', 'audit-view-model'),
    }), [hasPermission]);

    // ── URL-derived State & Memos ─────────────────────────────────────────────
    const company = searchParams.get('company') || '';
    const workTypeId = searchParams.get('work_type_id') || '';
    const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams]);
    const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams]);
    const searchTextFromUrl = searchParams.get('search') || '';

    // ── State ──────────────────────────────────────────────────────────────────
    const [companies, setCompanies] = useState([]);
    const [workTypes, setWorkTypes] = useState([]);
    const [workBreakdowns, setWorkBreakdowns] = useState([]);
    const [pagination, setPagination] = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);
    const [initLoading, setInitLoading] = useState(true);
    const [utilsLoading, setUtilsLoading] = useState(false);
    const [searchText, setSearchText] = useState(searchTextFromUrl);

    const [selectedWorkBreakdown, setSelectedWorkBreakdown] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Modals
    const createModal = useModal();
    const deleteConfirmModal = useModal();
    const modelHistoryModal = useModal();
    const recordHistoryModal = useModal();

    // ── API calls ──────────────────────────────────────────────────────────────
    const fetchWorkBreakdowns = useCallback(async (companyId, pageNum, size, filters = {}) => {
        if (!companyId) return;
        setTableLoading(true);
        try {
            const data = await workBreakdownApi.get(companyId, pageNum, size, filters.search, filters.work_type_id);
            setWorkBreakdowns(data.results || []);
            setPagination({
                currentPage: data.current_page ?? 1,
                totalPage: data.total_pages ?? 1,
                previousPage: data.previous,
                nextPage: data.next,
                totalRecords: data.count ?? 0,
            });
        } catch (err) {
            showToast(err.message || 'Failed to fetch work breakdowns.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, []);

    const loadOptions = useCallback(async (companyId) => {
        if (!companyId) {
            setWorkTypes([]);
            return;
        }
        setUtilsLoading(true);
        try {
            const utils = await workBreakdownApi.getUtils(companyId);
            setWorkTypes(Array.isArray(utils?.work_types) ? utils.work_types : []);
        } catch (err) {
            showToast(err.message || 'Failed to load work types.', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    }, []);

    // Load initial companies
    useEffect(() => {
        (async () => {
            try {
                const data = await workBreakdownApi.getUtils();
                const companyList = data.companies || [];
                setCompanies(companyList);

                if (companyList.length > 0) {
                    const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
                    let targetCompanyId = urlCompanyId;

                    if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
                        targetCompanyId = companyList[0].id.toString();
                    }

                    await loadOptions(targetCompanyId);

                    if (!urlCompanyId) {
                        patchUrl('company', targetCompanyId);
                    }
                }
            } catch (err) {
                showToast(err.message || 'Failed to load initial configuration.', 'danger');
            } finally {
                setInitLoading(false);
            }
        })();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const activeFilters = useMemo(() => {
        return {
            search: searchTextFromUrl,
            work_type_id: workTypeId,
        };
    }, [searchTextFromUrl, workTypeId]);

    // Fetch work breakdowns with debouncing when query parameters change
    useEffect(() => {
        if (!company || initLoading) return;

        const debounce = setTimeout(() => {
            fetchWorkBreakdowns(company, page, pageSize, activeFilters);
        }, 350);

        return () => clearTimeout(debounce);
    }, [company, page, pageSize, activeFilters, fetchWorkBreakdowns, initLoading]);

    // Sync Search state with URL with debounce
    useEffect(() => {
        const timeout = setTimeout(() => {
            if (searchText !== (searchParams.get('search') || '')) {
                patchUrl({
 search: searchText,
page: '1' 
});
            }
        }, 450);
        return () => clearTimeout(timeout);
    }, [searchText, patchUrl, searchParams]);

    useEffect(() => {
        setSearchText(searchTextFromUrl);
    }, [searchTextFromUrl]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleCompanyChange = useCallback(async (id) => {
        setWorkBreakdowns([]);
        setPagination(EMPTY_PAGINATION);
        setSearchText('');
        await loadOptions(id);
        patchUrl({ company: id }, ['search', 'work_type_id', 'page', 'page_size']);
    }, [patchUrl, loadOptions]);

    const handleFilterChange = useCallback((key, value) => {
        patchUrl({
 [key]: value,
page: '1' 
});
    }, [patchUrl]);

    const handleClearFilters = useCallback(() => {
        setSearchText('');
        patchUrl({}, ['search', 'work_type_id', 'page']);
    }, [patchUrl]);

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
                fetchWorkBreakdowns(company, page, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create work breakdown.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Form Submission
    const handleDeleteWorkBreakdown = async () => {
        if (!selectedWorkBreakdown?.id) return;
        setSubmitting(true);
        try {
            await workBreakdownApi.delete(selectedWorkBreakdown.id);
            showToast('Work Breakdown deleted successfully.', 'success');
            deleteConfirmModal.hide();
            setSelectedWorkBreakdown(null);
            fetchWorkBreakdowns(company, page, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to delete work breakdown.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ── Table Config ──────────────────────────────────────────────────────────
    const { columns, actions } = useWorkBreakdownTableConfig({
        onView: (row) => {
            router.push(`/project-management/work-breakdown/${row.id}?company=${company}`);
        },
        onHistory: (row) => {
            setSelectedWorkBreakdown(row);
            recordHistoryModal.show();
        },
        onDelete: (row) => {
            setSelectedWorkBreakdown(row);
            deleteConfirmModal.show();
        },
    });

    const activeCompanyName = useMemo(() => {
        const matchingCompany = companies.find(c => String(c.id) === String(company));
        return matchingCompany ? matchingCompany.company_name : '';
    }, [companies, company]);

    const companyOptions = useMemo(() => {
        return companies.map(c => ({
 value: c.id,
label: c.company_name 
}));
    }, [companies]);

    const workTypeOptions = useMemo(() => {
        return workTypes.map(w => ({
 value: w.id,
label: w.work_type 
}));
    }, [workTypes]);

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permissionsLoading || initLoading) {
        return (
            <LoadingComponent
                subName="Project Management"
                title="Work Breakdowns"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            />
        );
    }

    return (
        <PageAccessGuard featureName="work-breakdown" requiredAction="view">
            <>
                <PageTitle title="Work Breakdowns" />

                <Row>
                    <Col xl={12}>
                        <WorkBreakdownFilters
                            companyOptions={companyOptions}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            workTypeOptions={workTypeOptions}
                            filters={{ work_type_id: workTypeId }}
                            onFilterChange={handleFilterChange}
                            onClearFilters={handleClearFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={modelHistoryModal.show}
                            utilsLoading={utilsLoading}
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
page: '1' 
})}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={(row) => router.push(`/project-management/work-breakdown/${row.id}?company=${company}`)}
                            emptyText="No work breakdowns found for this company. Create the first one."
                            selectCompanyText="Select a company to load work breakdowns."
                        />
                    </Col>
                </Row>

                {/* ── Modals ──────────────────────────────────────────────────── */}
                <WorkBreakdownFilters.CreateModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateWorkBreakdown}
                    workTypeOptions={workTypeOptions}
                    preselectedWorkType={workTypeId}
                    companyName={activeCompanyName}
                    submitting={submitting}
                />

                <ActionConfirmModal
                    show={deleteConfirmModal.open}
                    onHide={() => {
                        deleteConfirmModal.hide();
                        setSelectedWorkBreakdown(null);
                    }}
                    onConfirm={handleDeleteWorkBreakdown}
                    actionName="Delete"
                    variant="danger"
                    icon="solar:trash-bin-trash-broken"
                    message="Are you sure you want to delete this work breakdown?"
                    itemName={selectedWorkBreakdown?.name}
                    submitting={submitting}
                />

                <HistoryViewModal
                    show={modelHistoryModal.open}
                    onHide={modelHistoryModal.hide}
                    fetchData={() => workBreakdownApi.getHistory()}
                />

                <RecordHistoryModal
                    show={recordHistoryModal.open}
                    onHide={() => {
                        recordHistoryModal.hide();
                        setSelectedWorkBreakdown(null);
                    }}
                    fetchData={() => workBreakdownApi.getHistory(selectedWorkBreakdown?.id)}
                    modelName={`Work Breakdown: ${selectedWorkBreakdown?.name}`}
                />
            </>
        </PageAccessGuard>
    );
};

// Expose CreateModal as a sub-component of WorkBreakdownFilters
WorkBreakdownFilters.CreateModal = CreateWorkBreakdownModal;

export default WorkBreakdownPage;
