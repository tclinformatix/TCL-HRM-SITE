'use client';

import { useRouter }    from 'next/navigation';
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
import BoqModal           from './components/BoqModal';

import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal }           from '@/hooks/useModalView';
import { erpStore } from '@/store/erpStore';
import { projectManagementApi } from '@/store/modules/erp/projectManagementEndpoints';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const toOpt = (arr, valFn, labelFn) => arr.map(i => ({ value: valFn(i), label: labelFn(i) }));

const SEARCH_KEYS = ['code', 'title']; // 'version', 'status_display', 'project_name', 'project_work_name'

const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 };

const STATUS_BADGE = {
    draft:    { bg: 'secondary', label: 'Draft'    },
    pending:  { bg: 'warning',   label: 'Pending'  },
    approved: { bg: 'success',   label: 'Approved' },
};

// ─────────────────────────────────────────────────────────────────────────────
const BoqManagementPage = () => {
    const router = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, hasPermission, isSuperUser } =
        usePagePermissions('boq-management', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']);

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
    const [companies,    setCompanies]    = useState([]);
    const [statuses,     setStatuses]     = useState([]);
    const [projects,     setProjects]     = useState([]);
    const [projectWorks, setProjectWorks] = useState([]);

    // ── Company (mandatory selector) ──────────────────────────────────────────
    const [company, setCompany] = useState('');

    // ── Filters ───────────────────────────────────────────────────────────────
    const [filters, setFilters] = useState({ project: '', projectWork: '', status: '' });
    const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val }));

    // ── Search ────────────────────────────────────────────────────────────────
    const [searchText,        setSearchText]        = useState('');
    const searchTimerRef      = useRef(null);
    const activeBackendSearch = useRef('');
    const boqHeadersRef       = useRef([]);

    // ── Table ─────────────────────────────────────────────────────────────────
    const [boqHeaders,   setBoqHeaders]   = useState([]);
    const [pagination,   setPagination]   = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    useEffect(() => { boqHeadersRef.current = boqHeaders; }, [boqHeaders]);

    const displayBoqHeaders = useMemo(() => {
        if (!searchText) return boqHeaders;
        const q = searchText.toLowerCase();
        const filtered = boqHeaders.filter(row =>
            SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q))
        );
        return filtered.length > 0 ? filtered : boqHeaders;
    }, [boqHeaders, searchText]);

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

    const fetchBoqHeaders = useCallback(async (companyId, f = filters, page = 1, search = '') => {
        if (!companyId) return;
        setTableLoading(true);
        try {
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getBoqHeaders.initiate({
                    company_id: companyId,
                    project_code: f.project || undefined,
                    project_work_id: f.projectWork || undefined,
                    status: f.status || undefined,
                    search: search || undefined,
                    page,
                }),
            ).unwrap();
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
    }, [showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // Load projects for a company
    const loadCompanyUtils = useCallback(async (companyId) => {
        setUtilsLoading(true);
        setProjects([]); setProjectWorks([]);
        try {
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getBoqHeaderUtils.initiate({ company_id: companyId }),
            ).unwrap();
            setProjects(data.projects || []);
        } catch (err) {
            showAlert(err.message || 'Failed to load company data.', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    }, [showAlert]);

    // Load project works for a project
    const loadProjectWorks = useCallback(async (companyId, projectCode) => {
        if (!projectCode) { setProjectWorks([]); return; }
        setUtilsLoading(true);
        try {
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getBoqHeaderUtils.initiate({
                    company_id: companyId,
                    project_code: projectCode,
                }),
            ).unwrap();
            setProjectWorks(data.project_works || []);
        } catch (err) {
            showAlert(err.message || 'Failed to load project works.', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    }, [showAlert]);

    // ── Bootstrap: companies + statuses + auto-select first ───────────────────
    useEffect(() => {
        (async () => {
            try {
                const data = await erpStore.dispatch(
                    projectManagementApi.endpoints.getBoqHeaderUtils.initiate({}),
                ).unwrap();
                const list = data.companies || [];
                setCompanies(list);
                setStatuses(data.boq_header_statuses || []);
                if (list.length > 0) {
                    setCompany(list[0].id);
                    await loadCompanyUtils(list[0].id);
                    await fetchBoqHeaders(list[0].id, filters);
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
        fetchBoqHeaders(company, filters, 1, '');
    }, [company, filters.project, filters.projectWork, filters.status]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Debounced backend search fallback ─────────────────────────────────────
    useEffect(() => {
        clearTimeout(searchTimerRef.current);

        if (!searchText) {
            if (activeBackendSearch.current !== '') {
                activeBackendSearch.current = '';
                fetchBoqHeaders(company, filters, 1, '');
            }
            return;
        }

        const q = searchText.toLowerCase();
        const clientHasMatch = boqHeadersRef.current.some(row =>
            SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q))
        );

        if (clientHasMatch) return;

        searchTimerRef.current = setTimeout(() => {
            activeBackendSearch.current = searchText;
            fetchBoqHeaders(company, filters, 1, searchText);
        }, 500);

        return () => clearTimeout(searchTimerRef.current);
    }, [searchText, fetchBoqHeaders]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleCompanyChange = useCallback(async (id) => {
        setCompany(id);
        setFilters({ project: '', projectWork: '', status: '' });
        setSearchText('');
        setBoqHeaders([]); setPagination(EMPTY_PAGINATION);
        setProjects([]); setProjectWorks([]);
        await loadCompanyUtils(id);
    }, [loadCompanyUtils]);

    const handleProjectFilterChange = useCallback(async (projectCode) => {
        setFilter('project', projectCode);
        setFilter('projectWork', '');
        setProjectWorks([]);
        if (projectCode) await loadProjectWorks(company, projectCode);
    }, [company, loadProjectWorks]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await erpStore.dispatch(
                projectManagementApi.endpoints.deleteBoqHeader.initiate(selected.id),
            ).unwrap();
            showAlert('BOQ Header deleted successfully.', 'success');
            deleteModal.hide(); setSelected(null);
            fetchBoqHeaders(company, filters, pagination.currentPage, activeBackendSearch.current);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete BOQ Header.');
        } finally {
            setDeleting(false);
        }
    }, [selected, company, filters, pagination.currentPage, deleteModal, fetchBoqHeaders, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleSaveBoq = useCallback(async (data) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                await erpStore.dispatch(
                    projectManagementApi.endpoints.createBoqHeader.initiate(data),
                ).unwrap();
                showAlert('BOQ Header created successfully.', 'success');
            } else {
                await erpStore.dispatch(
                    projectManagementApi.endpoints.updateBoqHeader.initiate({
                        id: selected.id,
                        body: data,
                    }),
                ).unwrap();
                showAlert('BOQ Header updated successfully.', 'success');
            }
            boqModal.hide(); setSelected(null);
            fetchBoqHeaders(company, filters, pagination.currentPage, activeBackendSearch.current);
        } catch (err) {
            setModalError(err.message || 'Failed to save BOQ Header.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, company, filters, pagination.currentPage, boqModal, fetchBoqHeaders, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    const openModal = (mode, item = null) => {
        setModalMode(mode); setSelected(item); setModalError(''); boqModal.show();
    };

    const activeFilterCount = Object.values(filters).filter(Boolean).length + (searchText ? 1 : 0);
    const clearFilters = () => {
        setFilters({ project: '', projectWork: '', status: '' });
        setSearchText('');
        setProjectWorks([]);
    };

    // ── Options ───────────────────────────────────────────────────────────────
    const companyOptions     = useMemo(() => toOpt(companies,    c => c.id,               c => c.company_name),      [companies]);
    const projectOptions     = useMemo(() => toOpt(projects,     p => p.project_code,     p => p.project_name),      [projects]);
    const projectWorkOptions = useMemo(() => toOpt(projectWorks, w => w.project_work_id,  w => w.project_work_name), [projectWorks]);
    const statusOptions      = useMemo(() => statuses.map(s => ({
        value: s,
        label: s.charAt(0).toUpperCase() + s.slice(1),
    })), [statuses]);

    // ── Columns ───────────────────────────────────────────────────────────────
    const columns = useMemo(() => [
        {
            key: 'code', label: 'Code',
            render: val => (
                <Badge bg="secondary" className="bg-opacity-10 text-secondary fs-14 fw-normal font-monospace">{val ?? '—'}</Badge>
            ),
        },
        { key: 'title',             label: 'Title'        },
        { key: 'version',           label: 'Version'      },
        {
            key: 'status_display', label: 'Status',
            render: (val, row) => {
                const cfg = STATUS_BADGE[row?.status] ?? { bg: 'secondary', label: val };
                return <Badge className=" fs-12" bg={cfg.bg}>{cfg.label}</Badge>;
            },
        },
        { key: 'project_name',      label: 'Project'      },
        { key: 'project_work_name', label: 'Project Work' },
    ], []);

    // ── Actions ───────────────────────────────────────────────────────────────
    const actions = useMemo(() => [
        { key: 'edit',    label: 'Edit',         icon: 'solar:pen-2-broken',                  variant: 'soft-warning',   visible: can.update,    onClick: b => openModal('edit', b) },
        { key: 'delete',  label: 'Delete',       icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',    visible: can.delete,    onClick: b => { setSelected(b); setDeleteError(''); deleteModal.show(); } },
        { key: 'history', label: 'View History', icon: 'solar:history-broken',                variant: 'soft-secondary', visible: can.auditView, onClick: b => { setSelected(b); recordHistory.show(); } },
    ], [can, deleteModal, recordHistory]); // eslint-disable-line react-hooks/exhaustive-deps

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
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create BOQ Header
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
                                            onChange={e => handleProjectFilterChange(e.target.value)}
                                            placeholder={utilsLoading ? 'Loading…' : 'All projects'}
                                            showIcon={false} disabled={!company || utilsLoading}
                                        />
                                    </Col>

                                    {/* <Col xs={12} sm={6} md={3}>
                                        <UniversalSearchableDropdown
                                            label="Project Work" options={projectWorkOptions} value={filters.projectWork}
                                            onChange={e => setFilter('projectWork', e.target.value)}
                                            placeholder={!filters.project ? 'Select project first' : utilsLoading ? 'Loading…' : 'All works'}
                                            showIcon={false} disabled={!filters.project || utilsLoading}
                                        />
                                    </Col> */}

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
                                                placeholder="Code, title…"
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
                                                Showing <span className="fw-semibold text-dark">{boqHeaders.length}</span> filtered result{boqHeaders.length !== 1 ? 's' : ''}
                                            </small>
                                        )}
                                    </div>
                                )}

                                <TableView
                                    data={displayBoqHeaders} columns={columns} actions={actions}
                                    loading={tableLoading}
                                    emptyText={
                                        !company          ? 'Select a company to load BOQ headers.'         :
                                        activeFilterCount ? 'No BOQ headers match the selected filters.'    :
                                                           'No BOQ headers found. Create the first one.'
                                    }
                                    srStartsFrom={(pagination.currentPage - 1) * 10}
                                    onRowClick={row => router.push(`/project-management/boq-management/boq-items/${row.id}?company_id=${company}`)}
                                />

                                {company && !tableLoading && (
                                    <div className="mt-3">
                                        <PaginationBar
                                            info={pagination}
                                            onPage={page => fetchBoqHeaders(company, filters, page, activeBackendSearch.current)}
                                        />
                                    </div>
                                )}
                            </CardBody>
                        </Card>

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
                    companies={companies}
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
                    show={historyModal.open}
                    fetchData={() => erpStore.dispatch(
                        projectManagementApi.endpoints.getBoqHeaderHistory.initiate(),
                    ).unwrap()}
                    onHide={historyModal.hide}
                />

                <RecordHistoryModal
                    show={recordHistory.open}
                    fetchData={() => erpStore.dispatch(
                        projectManagementApi.endpoints.getBoqHeaderHistory.initiate(selected?.id),
                    ).unwrap()}
                    onHide={() => { recordHistory.hide(); setSelected(null); }}
                    modelName="BOQ Header"
                />
            </>
        </PageAccessGuard>
    );
};

export default BoqManagementPage;
