'use client';

import { useRouter, useSearchParams, usePathname }    from 'next/navigation';
import PageTitle        from '@/components/PageTitle';
import IconifyIcon      from '@/components/wrappers/IconifyIcon';
import {
    Badge, Button, Card, CardBody, CardHeader, Col, Row, Alert, Form, InputGroup,
} from 'react-bootstrap';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import PageAccessGuard          from '@/components/PageAccessGuard';
import LoadingComponent         from '@/components/LoadingComponent';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import TableView                from '@/components/TableView';
import PaginationBar            from '@/components/PaginationBar';

import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import BudgetingModal     from './components/BudgetingModal';

import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal }           from '@/hooks/useModalView';
import { boqBudgetingApi }    from '@/utils/projectManagementApi';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const toOpt = (arr, valFn, labelFn) => arr.map(i => ({ value: valFn(i), label: labelFn(i) }));

const SEARCH_KEYS = ['title'];

const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 };

const STATUS_BADGE = {
    draft:     { bg: 'secondary', label: 'Draft'     },
    submitted: { bg: 'warning',   label: 'Submitted' },
    approved:  { bg: 'success',   label: 'Approved'  },
    rejected:  { bg: 'danger',    label: 'Rejected'  },
    deleted:   { bg: 'dark',      label: 'Deleted'   },
};

// ─────────────────────────────────────────────────────────────────────────────
const BudgetingPage = () => {

    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, hasPermission, isSuperUser } =
        usePagePermissions('budget-management', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']);

    const can = useMemo(() => ({
        create:         hasPermission('create'),
        update:         hasPermission('update'),
        delete:         hasPermission('delete'),
        auditView:      hasPermission('audit-view'),
        auditViewModel: hasPermission('audit-view-model'),
    }), [hasPermission, isSuperUser]); // eslint-disable-line react-hooks/exhaustive-deps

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

    // ── Company (mandatory selector) ──────────────────────────────────────────
    const [company, setCompany] = useState('');

    // ── Filters ───────────────────────────────────────────────────────────────
    const [filters, setFilters] = useState({ project: '', status: '' });
    const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val }));

    // ── Search ────────────────────────────────────────────────────────────────
    const [searchText,        setSearchText]        = useState('');
    const searchTimerRef      = useRef(null);
    const activeBackendSearch = useRef('');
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
        () => companies.find(c => c.id === company)?.company_name ?? '',
        [companies, company]
    );
    useEffect(() => {
        document.title = companyName ? `Budgeting - ${companyName} - NEXORA` : 'Budgeting - NEXORA';
        return () => { document.title = 'NEXORA'; };
    }, [companyName]);

    // ── Fetch helpers ─────────────────────────────────────────────────────────
    const fetchHeaders = useCallback(async (companyId, f = filters, page = 1, search = '') => {
        if (!companyId) return;
        setTableLoading(true);
        try {
            const data = await boqBudgetingApi.get({
                companyId,
                projectCode: f.project || undefined,
                status:      f.status  || undefined,
                search:      search    || undefined,
                page,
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
    }, [showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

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

    // ── Bootstrap: companies + statuses + auto-select first ───────────────────
    useEffect(() => {
        (async () => {
            try {
                const data = await boqBudgetingApi.getUtils({});
                const list = data.companies || [];
                setCompanies(list);
                // status values come back capitalized — lowercase for consistent filtering
                setStatuses((data.status || []).map(s => s.toLowerCase()));
                
                // URL as source of truth
                const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
                let targetCompanyId = urlCompanyId;

                if (!targetCompanyId && list.length > 0) {
                    targetCompanyId = list[0].id.toString();
                }

                if (targetCompanyId) {
                    const exists = list.some(c => String(c.id) === String(targetCompanyId));
                    if (exists) {
                        setCompany(targetCompanyId);
                        await loadCompanyUtils(targetCompanyId);
                        await fetchHeaders(targetCompanyId, filters);

                        // Sync URL
                        if (!urlCompanyId) {
                            const params = new URLSearchParams(searchParams.toString());
                            params.set('company', targetCompanyId);
                            router.replace(`${pathname}?${params.toString()}`);
                        }
                    }
                }
            } catch (err) {
                showAlert(err.message || 'Failed to load companies.', 'danger');
            } finally {
                setInitLoading(false);
            }
        })();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Re-fetch when non-search filters change ───────────────────────────────
    useEffect(() => {
        if (!company) return;
        activeBackendSearch.current = '';
        fetchHeaders(company, filters, 1, '');
    }, [company, filters.project, filters.status]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Debounced backend search fallback ─────────────────────────────────────
    useEffect(() => {
        clearTimeout(searchTimerRef.current);

        if (!searchText) {
            if (activeBackendSearch.current !== '') {
                activeBackendSearch.current = '';
                fetchHeaders(company, filters, 1, '');
            }
            return;
        }

        const q = searchText.toLowerCase();
        const clientHasMatch = budgetingHeadersRef.current.some(row =>
            SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q))
        );

        if (clientHasMatch) return;

        searchTimerRef.current = setTimeout(() => {
            activeBackendSearch.current = searchText;
            fetchHeaders(company, filters, 1, searchText);
        }, 500);

        return () => clearTimeout(searchTimerRef.current);
    }, [searchText, fetchHeaders]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleCompanyChange = useCallback(async (id) => {
        setCompany(id);
        setFilters({ project: '', status: '' });
        setSearchText('');
        setBudgetingHeaders([]); setPagination(EMPTY_PAGINATION);
        setProjects([]);
        await loadCompanyUtils(id);

        // Update URL
        const params = new URLSearchParams();
        if (id) params.set('company', id);
        router.replace(`${pathname}?${params.toString()}`);
    }, [loadCompanyUtils, pathname, router]);

    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await boqBudgetingApi.delete(selected.id);
            showAlert('Budgeting header deleted successfully.', 'success');
            deleteModal.hide(); setSelected(null);
            fetchHeaders(company, filters, pagination.currentPage, activeBackendSearch.current);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete budgeting header.');
        } finally {
            setDeleting(false);
        }
    }, [selected, company, filters, pagination.currentPage, deleteModal, fetchHeaders, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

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
            fetchHeaders(company, filters, pagination.currentPage, activeBackendSearch.current);
        } catch (err) {
            setModalError(err.message || 'Failed to save budgeting header.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, company, filters, pagination.currentPage, budgetingModal, fetchHeaders, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    const openModal = (mode, item = null) => {
        setModalMode(mode); setSelected(item); setModalError(''); budgetingModal.show();
    };

    const activeFilterCount = Object.values(filters).filter(Boolean).length + (searchText ? 1 : 0);
    const clearFilters = () => {
        setFilters({ project: '', status: '' });
        setSearchText('');
    };

    // ── Options ───────────────────────────────────────────────────────────────
    const companyOptions = useMemo(() => toOpt(companies, c => c.id, c => c.company_name), [companies]);
    const projectOptions = useMemo(() => toOpt(projects, p => p.project_code, p => p.project_name), [projects]);
    const statusOptions  = useMemo(() => statuses.map(s => ({
        value: s,
        label: s.charAt(0).toUpperCase() + s.slice(1),
    })), [statuses]);

    // ── Columns ───────────────────────────────────────────────────────────────
    const columns = useMemo(() => [
        { key: 'title', label: 'Title' },
        {
            key: 'boq_header_project_code', label: 'Project Code',
            render: val => (
                <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">{val ?? '—'}</Badge>
            ),
        },
        {
            key: 'boq_header_code', label: 'BOQ Header Code',
            render: val => (
                <Badge bg="info" className="bg-opacity-10 text-info fw-normal fs-14 font-monospace">{val ?? '—'}</Badge>
            ),
        },
        {
            key: 'status_display', label: 'Status',
            render: (val) => {
                const key = val?.toLowerCase() ?? '';
                const cfg = STATUS_BADGE[key] ?? { bg: 'secondary', label: val };
                return <Badge className="fs-12" bg={cfg.bg}>{cfg.label}</Badge>;
            },
        },
    ], []);

    // ── Actions ───────────────────────────────────────────────────────────────
    const actions = useMemo(() => [
        { key: 'edit',    label: 'Edit',         icon: 'solar:pen-2-broken',                  variant: 'soft-warning',   visible: can.update,    onClick: h => openModal('edit', h) },
        { key: 'delete',  label: 'Delete',       icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',    visible: can.delete,    onClick: h => { setSelected(h); setDeleteError(''); deleteModal.show(); } },
        { key: 'history', label: 'View History', icon: 'solar:history-broken',                variant: 'soft-secondary', visible: can.auditView, onClick: h => { setSelected(h); recordHistory.show(); } },
    ], [can, deleteModal, recordHistory]); // eslint-disable-line react-hooks/exhaustive-deps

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

                        {/* ── Company selector ────────────────────────── */}
                        <Card className="mb-3">
                            <CardBody className="py-2">
                                <Row className="align-items-end g-2">
                                    <Col xs={12} sm={6} md={4}>
                                        <UniversalSearchableDropdown
                                            label="Company" required
                                            options={companyOptions} value={company}
                                            onChange={e => handleCompanyChange(e.target.value)}
                                            placeholder="Select company…" showIcon={false}
                                        />
                                    </Col>
                                    <Col className="d-flex justify-content-end gap-2 pb-1">
                                        {can.create && (
                                            <Button variant="primary" size="sm" onClick={() => openModal('create')} disabled={!company}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Budgeting Header
                                            </Button>
                                        )}
                                        {can.auditViewModel && (
                                            <Button variant="secondary" size="sm" onClick={historyModal.show}>
                                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                                            </Button>
                                        )}
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>

                        {/* ── Filters ─────────────────────────────────── */}
                        <Card className="mb-3 border">
                            <CardHeader className="py-2 border-bottom">
                                <div className="d-flex justify-content-between align-items-center">
                                    <span className="fw-medium d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:filter-broken" className="fs-16" /> Filters
                                        {activeFilterCount > 0 && <Badge bg="primary" pill>{activeFilterCount}</Badge>}
                                    </span>
                                    {activeFilterCount > 0 && (
                                        <Button variant="outline-secondary" size="sm" onClick={clearFilters}>
                                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" /> Clear
                                        </Button>
                                    )}
                                </div>
                            </CardHeader>
                            <CardBody className="py-2">
                                <Row className="g-2 align-items-end">
                                    <Col xs={12} sm={6} md={4} lg={3}>
                                        <UniversalSearchableDropdown
                                            label="Project" options={projectOptions} value={filters.project}
                                            onChange={e => setFilter('project', e.target.value)}
                                            placeholder={utilsLoading ? 'Loading…' : 'All projects'}
                                            showIcon={false} disabled={!company || utilsLoading}
                                        />
                                    </Col>

                                    <Col xs={12} sm={6} md={4} lg={3}>
                                        <UniversalSearchableDropdown
                                            label="Status" options={statusOptions} value={filters.status}
                                            onChange={e => setFilter('status', e.target.value)}
                                            placeholder="All statuses"
                                            showIcon={false} disabled={!company}
                                        />
                                    </Col>

                                    <Col xs={12} sm={6} md={4} lg={3} className="ms-auto">
                                        <Form.Label>Search</Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text className="bg-light border-end-0">
                                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                className="border-start-0 bg-light"
                                                placeholder="Title…"
                                                value={searchText}
                                                onChange={e => setSearchText(e.target.value)}
                                                disabled={!company}
                                            />
                                            {searchText && (
                                                <Button variant="outline-secondary" onClick={() => setSearchText('')}>
                                                    <IconifyIcon icon="solar:close-circle-broken" />
                                                </Button>
                                            )}
                                        </InputGroup>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>

                        {/* ── Table ───────────────────────────────────── */}
                        <Card>
                            <CardBody className="p-3">
                                {company && !tableLoading && (
                                    <div className="d-flex align-items-center justify-content-between mb-2">
                                        <small className="text-muted">
                                            Page <span className="fw-semibold text-dark">{pagination.currentPage}</span>
                                            {' '}of <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                                            {' '}— <span className="fw-semibold text-dark">{pagination.totalRecords}</span>
                                            {' '}total record{pagination.totalRecords !== 1 ? 's' : ''}
                                        </small>
                                        {activeFilterCount > 0 && (
                                            <small className="text-muted fst-italic">
                                                Showing <span className="fw-semibold text-dark">{budgetingHeaders.length}</span> filtered result{budgetingHeaders.length !== 1 ? 's' : ''}
                                            </small>
                                        )}
                                    </div>
                                )}

                                <TableView
                                    data={displayHeaders} columns={columns} actions={actions}
                                    loading={tableLoading}
                                    onRowClick={row => router.push(`/project-management/budget-management/budget-items/${row.id}?company_id=${company}`)}
                                    emptyText={
                                        !company          ? 'Select a company to load budgeting headers.'      :
                                        activeFilterCount ? 'No budgeting headers match the selected filters.' :
                                                           'No budgeting headers found. Create the first one.'
                                    }
                                    srStartsFrom={(pagination.currentPage - 1) * 10}
                                />

                                {company && !tableLoading && (
                                    <div className="mt-3">
                                        <PaginationBar
                                            info={pagination}
                                            onPage={page => fetchHeaders(company, filters, page, activeBackendSearch.current)}
                                        />
                                    </div>
                                )}
                            </CardBody>
                        </Card>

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
                    preselectedCompany={company}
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
