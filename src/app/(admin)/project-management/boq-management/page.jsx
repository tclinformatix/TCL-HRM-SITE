'use client';

import PageTitle        from '@/components/PageTitle';
import { Col, Row, Alert } from 'react-bootstrap';
import { useState, useEffect, useCallback, useMemo } from 'react';
import PageAccessGuard          from '@/components/PageAccessGuard';
import LoadingComponent         from '@/components/LoadingComponent';

import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import BoqModal           from './components/BoqModal';
import BoqFilters         from './components/BoqFilters';
import BoqTableSection    from './components/BoqTableSection';
import { useBoqTableConfig } from './hooks/useBoqTableConfig';

import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal }           from '@/hooks/useModalView';
import { boqApi }             from './utils/boqApi';
import { useSearchParams, useRouter } from 'next/navigation';
import useUrlFilter           from '@/hooks/useUrlFilter';
import { toPositiveInt }      from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const toOpt = (arr, valFn, labelFn) => arr.map(i => ({ value: valFn(i), label: labelFn(i) }));

// ─────────────────────────────────────────────────────────────────────────────
const BoqManagementPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    const company = searchParams.get('company') || '';
    const project = searchParams.get('project') || '';
    const status = searchParams.get('status') || '';
    const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams]);
    const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams]);
    const searchTextFromUrl = searchParams.get('search') || '';

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, hasPermission } =
        usePagePermissions('boq-management', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']);

    const can = useMemo(() => ({
        create:         hasPermission('create'),
        update:         hasPermission('update'),
        delete:         hasPermission('delete'),
        auditView:      hasPermission('audit-view'),
        auditViewModel: hasPermission('audit-view-model'),
    }), [hasPermission]);

    // ── Alert ─────────────────────────────────────────────────────────────────
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const showAlert = useCallback((message, type) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert(a => ({ ...a, show: false })), 5000);
    }, []);

    // ── Utils data ────────────────────────────────────────────────────────────
    const [companies, setCompanies] = useState([]);
    const [statuses,  setStatuses]  = useState([]);
    const [projects,  setProjects]  = useState([]);

    // ── Search State ──────────────────────────────────────────────────────────
    const [searchText, setSearchText] = useState(searchTextFromUrl);

    // ── Table ─────────────────────────────────────────────────────────────────
    const [boqHeaders,   setBoqHeaders]   = useState([]);
    const [pagination,   setPagination]   = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    // ── Loading flags ─────────────────────────────────────────────────────────
    const [initLoading,  setInitLoading]  = useState(true);
    const [utilsLoading, setUtilsLoading] = useState(false);

    // ── Modals ────────────────────────────────────────────────────────────────
    const [selected,    setSelected]    = useState(null);
    const [modalMode,   setModalMode]   = useState('create');
    const [modalError,  setModalError]  = useState('');
    const [deleteError, setDeleteError] = useState('');
    const [deleting,    setDeleting]    = useState(false);
    const [submitting,  setSubmitting]  = useState(false);

    const boqModal      = useModal();
    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();

    // ── Tab title ─────────────────────────────────────────────────────────────
    const companyName = useMemo(
        () => companies.find(c => c.id === company)?.company_name ?? '',
        [companies, company]
    );
    useEffect(() => {
        document.title = companyName ? `BOQ Management - ${companyName} - NEXORA` : 'BOQ Management - NEXORA';
        return () => { document.title = 'NEXORA'; };
    }, [companyName]);

    // ── Fetch helpers ─────────────────────────────────────────────────────────
    const fetchBoqHeaders = useCallback(async (companyId, f = {}, pageNum = 1, size = DEFAULT_PAGE_SIZE) => {
        if (!companyId) return;
        setTableLoading(true);
        try {
            const data = await boqApi.get({
                companyId,
                projectCode: f.projectCode || undefined,
                status:      f.status      || undefined,
                search:      f.search      || undefined,
                page:        pageNum,
                pageSize:    size,
            });
            setBoqHeaders(data.results || []);
            setPagination({
                currentPage:  data.current_page ?? 1,
                totalPage:    data.total_pages  ?? 1,
                previousPage: data.previous,
                nextPage:     data.next,
                totalRecords: data.count        ?? 0,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch BOQ headers.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [showAlert]);

    // Load projects for a company
    const loadCompanyUtils = useCallback(async (companyId) => {
        setUtilsLoading(true);
        setProjects([]);
        try {
            const data = await boqApi.getUtils({ companyId });
            setProjects(data.projects || []);
        } catch (err) {
            showAlert(err.message || 'Failed to load company data.', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    }, [showAlert]);

    // ── Bootstrap: companies + statuses + auto-select first ───────────────────
    useEffect(() => {
        (async () => {
            try {
                const data = await boqApi.getUtils({});
                const list = data.companies || [];
                setCompanies(list);
                setStatuses(data.boq_header_statuses || []);

                const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
                let targetCompanyId = urlCompanyId;

                if (!targetCompanyId && list.length > 0) {
                    targetCompanyId = list[0].id.toString();
                }

                if (targetCompanyId) {
                    await loadCompanyUtils(targetCompanyId);
                    if (!urlCompanyId) {
                        patchUrl('company', targetCompanyId);
                    }
                }
            } catch (err) {
                showAlert(err.message || 'Failed to load companies.', 'danger');
            } finally {
                setInitLoading(false);
            }
        })();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Sync search input state with URL search parameters
    useEffect(() => {
        setSearchText(searchTextFromUrl);
    }, [searchTextFromUrl]);

    // Debounce search input changes to the URL
    useEffect(() => {
        const timeout = setTimeout(() => {
            if (searchText !== (searchParams.get('search') || '')) {
                patchUrl({ search: searchText, page: '1' });
            }
        }, 450);
        return () => clearTimeout(timeout);
    }, [searchText, patchUrl, searchParams]);

    // Main fetch effect triggered by query parameter changes
    const activeFilters = useMemo(() => {
        const f = {};
        if (project) f.projectCode = project;
        if (status) f.status = status;
        if (searchTextFromUrl) f.search = searchTextFromUrl;
        return f;
    }, [project, status, searchTextFromUrl]);

    useEffect(() => {
        if (!company || initLoading) return;

        const debounce = setTimeout(() => {
            fetchBoqHeaders(company, activeFilters, page, pageSize);
        }, 350);

        return () => clearTimeout(debounce);
    }, [company, page, pageSize, activeFilters, fetchBoqHeaders, initLoading]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleCompanyChange = useCallback(async (id) => {
        setBoqHeaders([]); setPagination(EMPTY_PAGINATION);
        setSearchText('');
        await loadCompanyUtils(id);
        patchUrl({ company: id }, ['project', 'status', 'search', 'page']);
    }, [loadCompanyUtils, patchUrl]);

    const handleProjectChange = useCallback((projCode) => {
        patchUrl({ project: projCode, page: '1' });
    }, [patchUrl]);

    const handleStatusChange = useCallback((st) => {
        patchUrl({ status: st, page: '1' });
    }, [patchUrl]);

    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await boqApi.delete(selected.id);
            showAlert('BOQ Header deleted successfully.', 'success');
            deleteModal.hide(); setSelected(null);
            fetchBoqHeaders(company, activeFilters, page, pageSize);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete BOQ Header.');
        } finally {
            setDeleting(false);
        }
    }, [selected, company, activeFilters, page, pageSize, deleteModal, fetchBoqHeaders, showAlert]);

    const handleSaveBoq = useCallback(async (data) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                await boqApi.create(data);
                showAlert('BOQ Header created successfully.', 'success');
            } else {
                await boqApi.update(selected.id, data);
                showAlert('BOQ Header updated successfully.', 'success');
            }
            boqModal.hide(); setSelected(null);
            fetchBoqHeaders(company, activeFilters, page, pageSize);
        } catch (err) {
            setModalError(err.message || 'Failed to save BOQ Header.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, company, activeFilters, page, pageSize, boqModal, fetchBoqHeaders, showAlert]);

    const openModal = (mode, item = null) => {
        setModalMode(mode); setSelected(item); setModalError(''); boqModal.show();
    };

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (project) count++;
        if (status) count++;
        if (searchTextFromUrl) count++;
        return count;
    }, [project, status, searchTextFromUrl]);

    const clearFilters = useCallback(() => {
        setSearchText('');
        patchUrl({}, ['project', 'status', 'search', 'page']);
    }, [patchUrl]);

    // ── Options ───────────────────────────────────────────────────────────────
    const companyOptions     = useMemo(() => toOpt(companies,    c => c.id,           c => c.company_name),      [companies]);
    const projectOptions     = useMemo(() => toOpt(projects,     p => p.project_code, p => p.project_name),      [projects]);
    const statusOptions      = useMemo(() => statuses.map(s => ({
        value: s,
        label: s.charAt(0).toUpperCase() + s.slice(1),
    })), [statuses]);

    const { columns, actions } = useBoqTableConfig({
        can,
        setSelectedBoq: setSelected,
        setDeleteError,
        setShowDeleteModal: deleteModal.show,
        recordHistory,
        openModal,
        router
    });

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permissionsLoading || initLoading) {
        return <LoadingComponent subName="Project Management" title="BOQ Management" message={permissionsLoading ? 'Checking Permissions…' : 'Loading…'} />;
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="boq-management" requiredAction="view">
            <>
                <PageTitle subName="Project Management" title="Bill Of Quotation (BOQ) Management" />

                {alert.show && (
                    <Row><Col xl={12}>
                        <Alert variant={alert.type} dismissible onClose={() => setAlert(a => ({ ...a, show: false }))}>
                            {alert.message}
                        </Alert>
                    </Col></Row>
                )}

                <Row>
                    <Col xl={12}>

                        <BoqFilters
                            companyOptions={companyOptions}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            projectOptions={projectOptions}
                            project={project}
                            onProjectChange={handleProjectChange}
                            statusOptions={statusOptions}
                            status={status}
                            onStatusChange={handleStatusChange}
                            onResetFilters={clearFilters}
                            activeFilterCount={activeFilterCount}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateBoqHeader={() => openModal('create')}
                            onOpenHistory={historyModal.show}
                            utilsLoading={utilsLoading}
                        />

                        {/* ── Table ───────────────────────────────────── */}
                        <BoqTableSection
                            company={company}
                            boqHeaders={boqHeaders}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            activeFilterCount={activeFilterCount}
                            pageSize={pageSize}
                            onPageSizeChange={size => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={pageNum => patchUrl({ page: String(pageNum) })}
                            onRowClick={row => router.push(`/project-management/boq-management/boq-items/${row.id}?company_id=${company}`)}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onClearSearch={() => setSearchText('')}
                        />

                    </Col>
                </Row>

                {/* ── Modals ──────────────────────────────────────────── */}
                <BoqModal
                    show={boqModal.open}
                    mode={modalMode}
                    item={selected}
                    onHide={() => { boqModal.hide(); setSelected(null); setModalError(''); }}
                    onSave={handleSaveBoq}
                    submitting={submitting}
                    error={modalError}
                    preselectedCompany={company}
                    statuses={statuses}
                />

                <DeleteConfirmModal
                    show={deleteModal.open}
                    onHide={() => { deleteModal.hide(); setSelected(null); setDeleteError(''); }}
                    onConfirm={handleDeleteConfirm}
                    title="Delete BOQ Header" message="Are you sure you want to delete this BOQ header?"
                    itemName={selected?.title} submitting={deleting} error={deleteError}
                />

                <HistoryViewModal
                    show={historyModal.open} fetchData={boqApi.getHistory} onHide={historyModal.hide}
                />

                <RecordHistoryModal
                    show={recordHistory.open}
                    fetchData={() => boqApi.getHistory(selected?.id)}
                    onHide={() => { recordHistory.hide(); setSelected(null); }}
                    modelName="BOQ Header"
                />
            </>
        </PageAccessGuard>
    );
};

export default BoqManagementPage;
