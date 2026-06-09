'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import PageTitle        from '@/components/PageTitle';
import { Col, Row, Alert } from 'react-bootstrap';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import PageAccessGuard          from '@/components/PageAccessGuard';
import LoadingComponent         from '@/components/LoadingComponent';

import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import BudgetingModal     from './components/BudgetingModal';
import BudgetFilters      from './components/BudgetFilters';
import BudgetTableSection from './components/BudgetTableSection';

import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal }           from '@/hooks/useModalView';
import useUrlFilter           from '@/hooks/useUrlFilter';
import { toPositiveInt }      from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import { boqBudgetingApi }    from './utils/budgetApi';
import { useBudgetTableConfig } from './hooks/useBudgetTableConfig';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const toOpt = (arr, valFn, labelFn) => arr.map(i => ({ value: valFn(i), label: labelFn(i) }));
const SEARCH_KEYS = ['title'];

// ─────────────────────────────────────────────────────────────────────────────
const BudgetingPage = () => {

    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // ── URL Synchronization ───────────────────────────────────────────────────
    const selectedCompanyId = searchParams.get('company') || '';
    const selectedProjectCode = searchParams.get('project') || '';
    const selectedStatus = searchParams.get('status') || '';
    const currentPage = useMemo(() => Number(searchParams.get('page') || 1), [searchParams]);
    const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams]);
    const urlSearch = searchParams.get('search') || '';

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, hasPermission, isSuperUser } =
        usePagePermissions('budget-management', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']);

    const can = useMemo(() => ({
        create:         hasPermission('create'),
        update:         hasPermission('update'),
        delete:         hasPermission('delete'),
        auditView:      hasPermission('audit-view'),
        auditViewModel: hasPermission('audit-view-model'),
    }), [hasPermission, isSuperUser]);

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

    // ── Search ────────────────────────────────────────────────────────────────
    const [searchText, setSearchText] = useState(urlSearch);
    const searchTimerRef      = useRef(null);
    const budgetingHeadersRef = useRef([]);

    // ── Table ─────────────────────────────────────────────────────────────────
    const [budgetingHeaders, setBudgetingHeaders] = useState([]);
    const [pagination,       setPagination]       = useState(EMPTY_PAGINATION);
    const [tableLoading,     setTableLoading]     = useState(false);

    useEffect(() => { budgetingHeadersRef.current = budgetingHeaders; }, [budgetingHeaders]);

    const displayHeaders = useMemo(() => {
        if (!searchText) return budgetingHeaders;
        const q = searchText.toLowerCase();
        const filtered = budgetingHeaders.filter(row =>
            SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q))
        );
        return filtered.length > 0 ? filtered : budgetingHeaders;
    }, [budgetingHeaders, searchText]);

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

    const budgetingModal = useModal();
    const deleteModal    = useModal();
    const historyModal   = useModal();
    const recordHistory  = useModal();

    // ── Tab title ─────────────────────────────────────────────────────────────
    const companyName = useMemo(
        () => companies.find(c => c.id === selectedCompanyId)?.company_name ?? '',
        [companies, selectedCompanyId]
    );
    useEffect(() => {
        document.title = companyName ? `Budgeting - ${companyName} - NEXORA` : 'Budgeting - NEXORA';
        return () => { document.title = 'NEXORA'; };
    }, [companyName]);

    // ── Fetch helpers ─────────────────────────────────────────────────────────
    const fetchHeaders = useCallback(async (companyId, projectCode, status, page = 1, size = DEFAULT_PAGE_SIZE, search = '') => {
        if (!companyId) return;
        setTableLoading(true);
        try {
            const data = await boqBudgetingApi.get({
                companyId,
                projectCode: projectCode || undefined,
                status:      status      || undefined,
                search:      search      || undefined,
                page,
                pageSize:    size,
            });
            setBudgetingHeaders(data.results || []);
            setPagination({
                currentPage:  data.current_page ?? 1,
                totalPage:    data.total_pages  ?? 1,
                previousPage: data.previous,
                nextPage:     data.next,
                totalRecords: data.count        ?? 0,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch budgeting headers.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [showAlert]);

    const loadCompanyUtils = useCallback(async (companyId) => {
        setUtilsLoading(true);
        setProjects([]);
        try {
            const data = await boqBudgetingApi.getUtils({ companyId });
            setProjects(data.projects || []);
        } catch (err) {
            showAlert(err.message || 'Failed to load company data.', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    }, [showAlert]);

    // ── Step 1: Load companies and statuses on mount ───────────────────────────
    useEffect(() => {
        (async () => {
            try {
                const data = await boqBudgetingApi.getUtils({});
                const list = data.companies || [];
                setCompanies(list);
                setStatuses((data.status || []).map(s => s.toLowerCase()));

                const companyIdFromUrl = searchParams.get('company');
                if (!companyIdFromUrl && list.length > 0) {
                    const firstCompany = list[0].id.toString();
                    patchUrl({ company: firstCompany });
                }
            } catch (err) {
                showAlert(err.message || 'Failed to load companies.', 'danger');
            } finally {
                setInitLoading(false);
            }
        })();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Step 2: Load projects when company changes ─────────────────────────────
    useEffect(() => {
        if (!selectedCompanyId) {
            setProjects([]);
            return;
        }
        loadCompanyUtils(selectedCompanyId);
    }, [selectedCompanyId, loadCompanyUtils]);

    // ── Fetch headers ──────────────────────────────────────────────────────────
    useEffect(() => {
        fetchHeaders(selectedCompanyId, selectedProjectCode, selectedStatus, currentPage, pageSize, urlSearch);
    }, [fetchHeaders, selectedCompanyId, selectedProjectCode, selectedStatus, currentPage, pageSize, urlSearch]);

    // Sync input field value to URL search param
    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    // Debounced URL search sync
    useEffect(() => {
        clearTimeout(searchTimerRef.current);

        if (!searchText) {
            if (urlSearch) {
                patchUrl({ search: '', page: '1' });
            }
            return;
        }

        const q = searchText.toLowerCase();
        const clientHasMatch = budgetingHeadersRef.current.some(row =>
            SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q))
        );

        if (clientHasMatch) return;

        searchTimerRef.current = setTimeout(() => {
            patchUrl({ search: searchText, page: '1' });
        }, 500);

        return () => clearTimeout(searchTimerRef.current);
    }, [searchText, urlSearch, patchUrl]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleCompanyChange = (companyId) => {
        patchUrl({
            company: companyId,
            project: '',
            status: '',
            page: '1',
            search: '',
        });
        setSearchText('');
    };

    const handleProjectChange = (projectCode) => {
        patchUrl({ project: projectCode, page: '1' });
    };

    const handleStatusChange = (status) => {
        patchUrl({ status, page: '1' });
    };

    const handleClearFilters = () => {
        patchUrl({
            project: '',
            status: '',
            page: '1',
            search: '',
        });
        setSearchText('');
    };

    const handlePageSizeChange = useCallback((size) => {
        patchUrl({ page_size: String(size), page: '1' });
    }, [patchUrl]);

    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await boqBudgetingApi.delete(selected.id);
            showAlert('Budgeting header deleted successfully.', 'success');
            deleteModal.hide(); setSelected(null);
            fetchHeaders(selectedCompanyId, selectedProjectCode, selectedStatus, currentPage, pageSize, urlSearch);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete budgeting header.');
        } finally {
            setDeleting(false);
        }
    }, [selected, selectedCompanyId, selectedProjectCode, selectedStatus, currentPage, pageSize, urlSearch, deleteModal, fetchHeaders, showAlert]);

    const handleSave = useCallback(async (data) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                await boqBudgetingApi.create(data);
                showAlert('Budgeting header created successfully.', 'success');
            } else {
                await boqBudgetingApi.update(selected.id, data);
                showAlert('Budgeting header updated successfully.', 'success');
            }
            budgetingModal.hide(); setSelected(null);
            fetchHeaders(selectedCompanyId, selectedProjectCode, selectedStatus, currentPage, pageSize, urlSearch);
        } catch (err) {
            setModalError(err.message || 'Failed to save budgeting header.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, selectedCompanyId, selectedProjectCode, selectedStatus, currentPage, pageSize, urlSearch, budgetingModal, fetchHeaders, showAlert]);

    const openEditModal = (item) => {
        setModalMode('edit'); setSelected(item); setModalError(''); budgetingModal.show();
    };

    const openDeleteModal = (item) => {
        setSelected(item); setDeleteError(''); deleteModal.show();
    };

    const openRecordHistory = (item) => {
        setSelected(item); recordHistory.show();
    };

    const openCreateModal = () => {
        setModalMode('create'); setSelected(null); setModalError(''); budgetingModal.show();
    };

    const activeFilterCount = Object.values({ project: selectedProjectCode, status: selectedStatus }).filter(Boolean).length + (urlSearch ? 1 : 0);

    // ── Options ───────────────────────────────────────────────────────────────
    const companyOptions = useMemo(() => toOpt(companies, c => c.id, c => c.company_name), [companies]);
    const projectOptions = useMemo(() => toOpt(projects, p => p.project_code, p => p.project_name), [projects]);
    const statusOptions  = useMemo(() => statuses.map(s => ({
        value: s,
        label: s.charAt(0).toUpperCase() + s.slice(1),
    })), [statuses]);

    // ── Columns ───────────────────────────────────────────────────────────────
    const { columns, actions } = useBudgetTableConfig({
        can,
        openEditModal,
        openDeleteModal,
        openRecordHistory,
        router,
        companyId: selectedCompanyId,
    });

    const handleRowClick = useCallback((row) => {
        router.push(`/project-management/budget-management/budget-items/${row.id}?company_id=${selectedCompanyId}`);
    }, [selectedCompanyId, router]);

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permissionsLoading || initLoading) {
        return <LoadingComponent subName="Project Management" title="Budget Management" message={permissionsLoading ? 'Checking Permissions…' : 'Loading…'} />;
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="budget-management" requiredAction="view">
            <>
                <PageTitle subName="Project Management" title="Budget Management" />

                {alert.show && (
                    <Row><Col xl={12}>
                        <Alert variant={alert.type} dismissible onClose={() => setAlert(a => ({ ...a, show: false }))}>
                            {alert.message}
                        </Alert>
                    </Col></Row>
                )}

                <Row>
                    <Col xl={12}>
                        <BudgetFilters
                            companyOptions={companyOptions}
                            company={selectedCompanyId}
                            onCompanyChange={handleCompanyChange}
                            projectOptions={projectOptions}
                            project={selectedProjectCode}
                            onProjectChange={handleProjectChange}
                            statusOptions={statusOptions}
                            status={selectedStatus}
                            onStatusChange={handleStatusChange}
                            onClearFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={openCreateModal}
                            onHistoryClick={historyModal.show}
                            utilsLoading={utilsLoading}
                        />

                        <BudgetTableSection
                            company={selectedCompanyId}
                            displayHeaders={displayHeaders}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onClearSearch={() => patchUrl({ search: '', page: '1' })}
                            onPageChange={(page) => patchUrl({ page: String(page) })}
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onRowClick={handleRowClick}
                        />
                    </Col>
                </Row>

                {/* ── Modals ──────────────────────────────────────────── */}
                <BudgetingModal
                    show={budgetingModal.open}
                    mode={modalMode}
                    item={selected}
                    onHide={() => { budgetingModal.hide(); setSelected(null); setModalError(''); }}
                    onSave={handleSave}
                    submitting={submitting}
                    error={modalError}
                    preselectedCompany={selectedCompanyId}
                />

                <DeleteConfirmModal
                    show={deleteModal.open}
                    onHide={() => { deleteModal.hide(); setSelected(null); setDeleteError(''); }}
                    onConfirm={handleDeleteConfirm}
                    title="Delete Budgeting Header"
                    message="Are you sure you want to delete this budgeting header?"
                    itemName={selected?.title} submitting={deleting} error={deleteError}
                />

                <HistoryViewModal
                    show={historyModal.open} fetchData={boqBudgetingApi.getHistory} onHide={historyModal.hide}
                />

                <RecordHistoryModal
                    show={recordHistory.open}
                    fetchData={() => boqBudgetingApi.getHistory(selected?.id)}
                    onHide={() => { recordHistory.hide(); setSelected(null); }}
                    modelName="Budgeting Header"
                />
            </>
        </PageAccessGuard>
    );
};

export default BudgetingPage;
