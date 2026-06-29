'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Col, Row, Badge } from 'react-bootstrap';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal } from '@/hooks/useModalView';
import useUrlFilter from '@/hooks/useUrlFilter';
import { toPositiveInt } from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import { showToast } from '@/utils/toast';
import formatDateText from '@/utils/formatDateText';
import CopyButton from '@/components/ui/CopyButton'

import { projectWorkApi } from './utils/projectWorkApi';
import { boqApi } from '../boq-management/utils/boqApi';
import WorkModal from './[projectId]/components/WorkModal';
import BoqModal from '../boq-management/components/BoqModal';
import ProjectWorksFilters from './components/ProjectWorksFilters';
import ProjectWorksTableSection from './components/ProjectWorksTableSection';

// ─── Constants ────────────────────────────────────────────────────────────────
const WORK_STATUS = {
    pending: { bg: 'warning', label: 'Pending' },
    planned: { bg: 'info', label: 'Planned' },
    in_progress: { bg: 'primary', label: 'In Progress' },
    paused: { bg: 'secondary', label: 'Paused' },
    delayed: { bg: 'danger', label: 'Delayed' },
    cancelled: { bg: 'dark', label: 'Cancelled' },
    completed: { bg: 'success', label: 'Completed' },
    closed: { bg: 'success', label: 'Closed' },
};

const FALLBACK_STATUS_OPTIONS = [
    { value: '', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'planned', label: 'Planned' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'paused', label: 'Paused' },
    { value: 'delayed', label: 'Delayed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'completed', label: 'Completed' },
    { value: 'closed', label: 'Closed' },
];

// ─────────────────────────────────────────────────────────────────────────────
const ProjectWorksPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // ── URL params ────────────────────────────────────────────────────────────
    const company = searchParams.get('company') || '';
    const project = searchParams.get('project') || '';
    const parentWork = searchParams.get('parent_work') || '';
    const status = searchParams.get('status') || '';
    const urlSearch = searchParams.get('search') || '';
    const page = toPositiveInt(searchParams.get('page'), 1);
    const pageSize = toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE);

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, hasPermission } =
        usePagePermissions('project-works', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']);

    const { loading: boqItemsPermsLoading, hasPermission: hasBoqItemsPerm } =
        usePagePermissions('boq-items', ['view']);

    const { loading: boqMgmtPermsLoading, hasPermission: hasBoqMgmtPerm } =
        usePagePermissions('boq-management', ['create']);

    const can = useMemo(() => ({
        create: hasPermission('create'),
        update: hasPermission('update'),
        delete: hasPermission('delete'),
        auditView: hasPermission('audit-view'),
        auditViewModel: hasPermission('audit-view-model'),
        viewBoqItems: hasBoqItemsPerm('view'),
        createBoq: hasBoqMgmtPerm('create'),
    }), [hasPermission, hasBoqItemsPerm, hasBoqMgmtPerm]);

    // ── Utils state ───────────────────────────────────────────────────────────
    const [companies, setCompanies] = useState([]);
    const [projects, setProjects] = useState([]);
    const [parentWorks, setParentWorks] = useState([]);
    const [statusOptions, setStatusOptions] = useState(FALLBACK_STATUS_OPTIONS);

    const [initLoading, setInitLoading] = useState(true);
    const [projectsLoading, setProjectsLoading] = useState(false);
    const [parentWorksLoading, setParentWorksLoading] = useState(false);

    // ── Table state ───────────────────────────────────────────────────────────
    const [works, setWorks] = useState([]);
    const [pagination, setPagination] = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    // ── Search (local debounce mirror) ────────────────────────────────────────
    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => { setSearchText(urlSearch); }, [urlSearch]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            if (searchText !== urlSearch) {
                patchUrl({ search: searchText, page: '1' });
            }
        }, 450);
        return () => clearTimeout(timeout);
    }, [searchText, patchUrl, urlSearch]);

    // ── Modal state ───────────────────────────────────────────────────────────
    const [selected, setSelected] = useState(null);
    const [modalMode, setModalMode] = useState('create');
    const [modalError, setModalError] = useState('');
    const [deleteError, setDeleteError] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [boqCreateWork, setBoqCreateWork] = useState(null);
    const [boqModalError, setBoqModalError] = useState('');
    const [boqSubmitting, setBoqSubmitting] = useState(false);

    const workModal = useModal();
    const deleteModal = useModal();
    const historyModal = useModal();
    const recordHistory = useModal();
    const boqCreateModal = useModal();

    // ── Tab title ─────────────────────────────────────────────────────────────
    useEffect(() => {
        document.title = 'Project Works - NEXORA';
        return () => { document.title = 'NEXORA'; };
    }, []);

    // ── Utils helpers ─────────────────────────────────────────────────────────

    // Load companies + statuses (initial bootstrap, no params)
    const loadInitialUtils = useCallback(async () => {
        try {
            const data = await projectWorkApi.getUtils({});
            const list = data.companies || [];
            setCompanies(list);

            if (data.project_work_status) {
                setStatusOptions([
                    { value: '', label: 'All Statuses' },
                    ...Object.entries(data.project_work_status).map(([v, l]) => ({ value: v, label: l })),
                ]);
            }

            const urlCompany = searchParams.get('company');
            const targetCompany = urlCompany || (list.length > 0 ? list[0].id : '');

            if (targetCompany) {
                if (!urlCompany) patchUrl({ company: targetCompany });
                await loadProjectsForCompany(targetCompany);

                const urlProject = searchParams.get('project');
                if (urlProject) {
                    await loadParentWorksForProject(targetCompany, urlProject);
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to load initial data.', 'danger');
        } finally {
            setInitLoading(false);
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Load projects for a company
    const loadProjectsForCompany = useCallback(async (companyId) => {
        setProjectsLoading(true);
        setProjects([]);
        try {
            const data = await projectWorkApi.getUtils({ companyId });
            setProjects(data.projects || []);
        } catch (err) {
            showToast(err.message || 'Failed to load projects.', 'danger');
        } finally {
            setProjectsLoading(false);
        }
    }, []);

    // Load parent works for a project
    const loadParentWorksForProject = useCallback(async (companyId, projectCode) => {
        setParentWorksLoading(true);
        setParentWorks([]);
        try {
            const data = await projectWorkApi.getUtils({ companyId, projectCode });
            setParentWorks(data.project_works || []);
        } catch (err) {
            showToast(err.message || 'Failed to load parent works.', 'danger');
        } finally {
            setParentWorksLoading(false);
        }
    }, []);

    // ── Bootstrap on mount ────────────────────────────────────────────────────
    useEffect(() => { loadInitialUtils(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Fetch works ───────────────────────────────────────────────────────────
    const fetchWorks = useCallback(async () => {
        if (!company || initLoading) return;
        setTableLoading(true);
        try {
            const data = await projectWorkApi.getAll({
                companyId: company,
                projectCode: project || undefined,
                parentWork: parentWork || undefined,
                status: status || undefined,
                search: urlSearch || undefined,
                page,
                pageSize,
            });
            setWorks(data.results || []);
            setPagination({
                currentPage: data.current_page ?? 1,
                totalPage: data.total_pages ?? 1,
                previousPage: data.previous,
                nextPage: data.next,
                totalRecords: data.count ?? 0,
            });
        } catch (err) {
            showToast(err.message || 'Failed to fetch project works.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [company, project, parentWork, status, urlSearch, page, pageSize, initLoading]);

    useEffect(() => { fetchWorks(); }, [fetchWorks]);

    // ── Filter handlers ───────────────────────────────────────────────────────
    const handleCompanyChange = useCallback(async (id) => {
        setWorks([]); setPagination(EMPTY_PAGINATION);
        setProjects([]); setParentWorks([]);
        setSearchText('');
        patchUrl({ company: id }, ['project', 'parent_work', 'status', 'search', 'page']);
        if (id) await loadProjectsForCompany(id);
    }, [loadProjectsForCompany, patchUrl]);

    const handleProjectChange = useCallback(async (projectCode) => {
        setParentWorks([]);
        patchUrl({ project: projectCode, page: '1' }, ['parent_work']);
        if (projectCode && company) await loadParentWorksForProject(company, projectCode);
    }, [company, loadParentWorksForProject, patchUrl]);

    const handleParentWorkChange = useCallback((workId) => {
        patchUrl({ parent_work: workId, page: '1' });
    }, [patchUrl]);

    const handleStatusChange = useCallback((st) => {
        patchUrl({ status: st, page: '1' });
    }, [patchUrl]);

    const activeFilterCount = useMemo(() => (
        [project, parentWork, status, urlSearch].filter(Boolean).length
    ), [project, parentWork, status, urlSearch]);

    const clearFilters = useCallback(() => {
        setSearchText('');
        setParentWorks([]);
        patchUrl({}, ['project', 'parent_work', 'status', 'search', 'page']);
    }, [patchUrl]);

    // ── Modal helpers ─────────────────────────────────────────────────────────
    const openCreateModal = () => {
        setSelected(null); setModalMode('create'); setModalError(''); workModal.show();
    };

    const openEditModal = (work) => {
        setSelected(work); setModalMode('edit'); setModalError(''); workModal.show();
    };

    const openDeleteModal = (work) => {
        setSelected(work); setDeleteError(''); deleteModal.show();
    };

    const openRecordHistory = (work) => {
        setSelected(work); recordHistory.show();
    };

    const closeWorkModal = () => {
        workModal.hide(); setSelected(null); setModalError('');
    };

    const closeDeleteModal = () => {
        deleteModal.hide(); setSelected(null); setDeleteError('');
    };

    // ── Save / Delete ─────────────────────────────────────────────────────────
    const handleSaveWork = useCallback(async ({ payload }) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                await projectWorkApi.create(payload);
                showToast('Work created successfully.', 'success');
            } else {
                await projectWorkApi.update(selected.project_work_id, payload);
                showToast('Work updated successfully.', 'success');
            }
            closeWorkModal();
            fetchWorks();
        } catch (err) {
            setModalError(err.message || 'Failed to save work.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, fetchWorks]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await projectWorkApi.delete(selected.project_work_id);
            showToast('Work deleted successfully.', 'success');
            closeDeleteModal();
            fetchWorks();
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete work.');
        } finally {
            setDeleting(false);
        }
    }, [selected, fetchWorks]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── BOQ handlers ──────────────────────────────────────────────────────────
    const handleRowClick = useCallback((row) => {
        if (row.boq_header_pk != null) {
            router.push(`/project-management/boq-management/boq-items/${row.boq_header_pk}?company_id=${company}`);
        } else {
            setBoqCreateWork(row); setBoqModalError(''); boqCreateModal.show();
        }
    }, [company, router, boqCreateModal]);

    const handleCreateBoq = useCallback(async (data) => {
        setBoqSubmitting(true); setBoqModalError('');
        try {
            const created = await boqApi.create(data);
            boqCreateModal.hide(); setBoqCreateWork(null);
            router.push(`/project-management/boq-management/boq-items/${created.id}?company_id=${company}`);
        } catch (err) {
            setBoqModalError(err.message || 'Failed to create BOQ Header.');
        } finally {
            setBoqSubmitting(false);
        }
    }, [company, boqCreateModal, router]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Table options ─────────────────────────────────────────────────────────
    const companyOptions = useMemo(() =>
        companies.map(c => ({ value: c.id, label: c.company_name })),
        [companies]);

    const projectOptions = useMemo(() =>
        projects.map(p => ({ value: p.project_code, label: `${p.project_name} (${p.project_code})` })),
        [projects]);

    const parentWorkOptions = useMemo(() => [
        { value: '', label: 'All parent works' },
        ...parentWorks.map(w => ({ value: w.project_work_id, label: `${w.project_work_name} (${w.project_work_id})` })),
    ], [parentWorks]);

    // ── Table columns ─────────────────────────────────────────────────────────
    const columns = useMemo(() => [
        {
            key: 'project_work_id', label: 'Work ID',
            underlineOnHover: true,
            copyable: true,
            render: val => (
                <span style={{ minWidth: 100 }} className="text-secondary text-wrap d-block fw-normal font-monospace fs-14">
                    {val ?? '—'}
                </span>
            ),
        },
        {
            key: 'project_work_name', label: 'Work Name',
            underlineOnHover: true,
            render: val => <span style={{ minWidth: 160 }} className="text-wrap d-block">{val ?? '—'}</span>,
        },
        {
            key: 'project_name', label: 'Project',
            render: (val, row) => (
                <div style={{ minWidth: 130, maxWidth: 280, whiteSpace: 'normal' }}>
                    <span className="text-muted">
                        {val ?? '—'}
                    </span>
                    {row.project_code && (
                        <div className="d-flex align-items-center gap-1 mt-1">
                            <span className="font-monospace fs-13 text-secondary">
                                {row.project_code}
                            </span>
                            <CopyButton text={String(row.project_code)} label='Project Code' />
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'parent_work_name', label: 'Parent Work',
            render: val => <span>{val ?? '—'}</span>,
        },
        { key: 'expected_delivery_date', label: 'Expected Delivery', render: formatDateText },
        { key: 'created_at', label: 'Created', render: formatDateText },
        {
            key: 'project_work_status', label: 'Status',
            render: val => {
                const s = WORK_STATUS[val] ?? { bg: 'secondary', label: val ?? '—' };
                return (
                    <Badge
                        bg={s.bg}
                        className="bg-opacity-10 fw-normal"
                        style={{ color: `var(--bs-${s.bg})`, cursor: 'pointer' }}
                        onClick={e => {
                            e.stopPropagation();
                            patchUrl({ status: val || '', page: '1' });
                        }}
                        title={`Filter by ${s.label}`}
                    >
                        {s.label}
                    </Badge>
                );
            },
        },
    ], [patchUrl]);

    // ── Table actions ─────────────────────────────────────────────────────────
    const actions = useMemo(() => [
        {
            key: 'edit', label: 'Edit', icon: 'solar:pen-2-broken', variant: 'soft-warning',
            visible: can.update, onClick: openEditModal,
        },
        {
            key: 'boq-item-view', label: 'BOQ Items', icon: 'solar:document-text-broken', variant: 'soft-info',
            visible: can.viewBoqItems,
            visibleWhen: row => row.boq_header_pk != null,
            onClick: row => router.push(`/project-management/boq-management/boq-items/${row.boq_header_pk}?company_id=${company}`),
        },
        {
            key: 'boq-item-create', label: 'Create BOQ', icon: 'solar:add-square-broken', variant: 'soft-success',
            visible: can.createBoq,
            visibleWhen: row => row.boq_header_pk == null,
            onClick: row => { setBoqCreateWork(row); setBoqModalError(''); boqCreateModal.show(); },
        },
        {
            key: 'delete', label: 'Delete', icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',
            visible: can.delete, onClick: openDeleteModal,
        },
        {
            key: 'history', label: 'View History', icon: 'solar:history-broken', variant: 'soft-secondary',
            visible: can.auditView, onClick: openRecordHistory,
        },
    ], [can, company, router, boqCreateModal]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permissionsLoading || boqItemsPermsLoading || boqMgmtPermsLoading || initLoading) {
        return (
            <LoadingComponent
                subName="Project Management"
                title="Project Works"
                message={permissionsLoading || boqItemsPermsLoading || boqMgmtPermsLoading ? 'Checking Permissions…' : 'Loading…'}
            />
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="project-works" requiredAction="view">
            <>
                <PageTitle title="Project Works" />

                <Row>
                    <Col xl={12}>

                        <ProjectWorksFilters
                            companyOptions={companyOptions}
                            company={company}
                            onCompanyChange={handleCompanyChange}

                            projectOptions={projectOptions}
                            project={project}
                            onProjectChange={handleProjectChange}
                            projectsLoading={projectsLoading}

                            parentWorkOptions={parentWorkOptions}
                            parentWork={parentWork}
                            onParentWorkChange={handleParentWorkChange}
                            parentWorksLoading={parentWorksLoading}

                            statusOptions={statusOptions}
                            status={status}
                            onStatusChange={handleStatusChange}

                            activeFilterCount={activeFilterCount}
                            onResetFilters={clearFilters}

                            canCreate={can.create}
                            onCreateWork={openCreateModal}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={historyModal.show}
                        />

                        <ProjectWorksTableSection
                            company={company}
                            works={works}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            activeFilterCount={activeFilterCount}
                            pageSize={pageSize}
                            onPageSizeChange={size => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={pg => patchUrl({ page: String(pg) })}
                            onRowClick={handleRowClick}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onClearSearch={() => { setSearchText(''); patchUrl({ search: '', page: '1' }); }}
                        />

                    </Col>
                </Row>

                {/* ── Modals ─────────────────────────────────────────────── */}
                <WorkModal
                    show={workModal.open}
                    mode={modalMode}
                    work={selected}
                    projectCode={modalMode === 'edit' ? selected?.project_code : undefined}
                    projectName={modalMode === 'edit' ? selected?.project_name : undefined}
                    companyId={company || undefined}
                    onHide={closeWorkModal}
                    onSave={handleSaveWork}
                    submitting={submitting}
                    error={modalError}
                />

                <DeleteConfirmModal
                    show={deleteModal.open}
                    onHide={closeDeleteModal}
                    onConfirm={handleDeleteConfirm}
                    title="Delete Work"
                    message="Are you sure you want to delete this work item?"
                    itemName={selected?.project_work_name}
                    submitting={deleting}
                    error={deleteError}
                />

                <HistoryViewModal
                    show={historyModal.open}
                    fetchData={projectWorkApi.getHistory}
                    onHide={historyModal.hide}
                />

                <RecordHistoryModal
                    show={recordHistory.open}
                    fetchData={() => projectWorkApi.getHistory(selected?.project_work_id)}
                    onHide={() => { recordHistory.hide(); setSelected(null); }}
                    modelName="Project Work"
                />

                <BoqModal
                    show={boqCreateModal.open}
                    mode="create"
                    item={null}
                    onHide={() => { boqCreateModal.hide(); setBoqCreateWork(null); setBoqModalError(''); }}
                    onSave={handleCreateBoq}
                    submitting={boqSubmitting}
                    error={boqModalError}
                    prefilledWork={boqCreateWork ? {
                        project_code: boqCreateWork.project_code,
                        project_name: boqCreateWork.project_name,
                        project_work_id: boqCreateWork.project_work_id,
                        project_work_name: boqCreateWork.project_work_name,
                    } : null}
                />
            </>
        </PageAccessGuard>
    );
};

export default ProjectWorksPage;
