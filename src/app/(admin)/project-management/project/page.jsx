'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Badge, Button, Card, CardBody, CardHeader, Col, Row, Alert, Form,
} from 'react-bootstrap';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import PageAccessGuard  from '@/components/PageAccessGuard';
import LoadingComponent from '@/components/LoadingComponent';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import TableView     from '@/components/TableView';
import PaginationBar from '@/components/PaginationBar';

import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import ProjectModal       from './components/ProjectModal';

import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal }           from '@/hooks/useModalView';
import { erpStore }           from '@/store/erpStore';
import { projectManagementApi } from '@/store/modules/erp/projectManagementEndpoints';
import { useRouter } from 'next/navigation';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const toOpt = (arr, valFn, labelFn) => arr.map(i => ({ value: valFn(i), label: labelFn(i) }));

const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 };

const STATUS_MAP = {
    active:    { bg: 'success', label: 'Active'    },
    inactive:  { bg: 'danger',  label: 'Inactive'  },
    completed: { bg: 'primary', label: 'Completed' },
};

// ─────────────────────────────────────────────────────────────────────────────
const ProjectPage = () => {

    const router = useRouter();

    const { loading: permissionsLoading, hasPermission, isSuperUser } =
        usePagePermissions('project', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']);

    const can = useMemo(() => ({
        create:       hasPermission('create'),
        update:       hasPermission('update'),
        delete:       hasPermission('delete'),
        auditView:    hasPermission('audit-view'),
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
    const [locations,    setLocations]    = useState([]);
    const [projectTypes, setProjectTypes] = useState([]);
    const [managers,     setManagers]     = useState([]);

    // ── Company (mandatory selector) ──────────────────────────────────────────
    const [company, setCompany] = useState('');

    // ── Filters (single object — one state update = one re-render) ────────────
    const [filters, setFilters] = useState({ location: '', projectType: '', manager: '', search: '' });
    const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val }));

    // ── Table ─────────────────────────────────────────────────────────────────
    const [projects,       setProjects]       = useState([]);
    const [pagination,     setPagination]     = useState(EMPTY_PAGINATION);
    const [tableLoading,   setTableLoading]   = useState(false);

    // ── Loading flags ─────────────────────────────────────────────────────────
    const [initLoading,     setInitLoading]     = useState(true);
    const [utilsLoading,    setUtilsLoading]    = useState(false);
    const [managersLoading, setManagersLoading] = useState(false);

    // ── Modals ────────────────────────────────────────────────────────────────
    const [selected,    setSelected]    = useState(null);
    const [modalMode,   setModalMode]   = useState('create');
    const [modalError,  setModalError]  = useState('');
    const [deleteError, setDeleteError] = useState('');
    const [deleting,    setDeleting]    = useState(false);
    const [submitting,  setSubmitting]  = useState(false);

    const projectModal  = useModal();
    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();

    // ── Tab title ─────────────────────────────────────────────────────────────
    const companyName = useMemo(
        () => companies.find(c => c.id === company)?.company_name ?? '',
        [companies, company]
    );
    useEffect(() => {
        document.title = companyName ? `Projects - ${companyName} - NEXORA` : 'Projects - NEXORA';
        return () => { document.title = 'NEXORA'; };
    }, [companyName]);

    // ── Fetch helpers ─────────────────────────────────────────────────────────

    // Fetch projects — accepts an explicit page so pagination handler doesn't
    // need to read stale filter state from a closure
    const fetchProjects = useCallback(async (companyId, f = filters, page = 1) => {
        if (!companyId) return;
        setTableLoading(true);
        try {
            const data = await projectApi.get({
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getProjects.initiate({
                    company_id: companyId,
                    location:   f.location    || undefined,
                    project_type: f.projectType || undefined,
                    manager:    f.manager     || undefined,
                    search:     f.search      || undefined,
                    page,
                }),
            ).unwrap();
            setProjects(data.results || []);
            setPagination({
                currentPage:  data.current_page ?? 1,
                totalPage:    data.total_pages  ?? 1,
                previousPage: data.previous,
                nextPage:     data.next,
                totalRecords: data.count        ?? 0,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch projects.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // Load locations + project_types for a company
    const loadCompanyUtils = useCallback(async (companyId) => {
        setUtilsLoading(true);
        setLocations([]); setProjectTypes([]); setManagers([]);
        try {
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getProjectUtils.initiate({ company_id: companyId }),
            ).unwrap();
            setLocations(data.location      || []);
            setProjectTypes(data.project_types || []);
        } catch (err) {
            showAlert(err.message || 'Failed to load company data.', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    }, [showAlert]);

    // Load employees for company + location (manager filter)
    const loadManagers = useCallback(async (companyId, locationId) => {
        if (!locationId) { setManagers([]); return; }
        setManagersLoading(true);
        try {
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getProjectUtils.initiate({ company_id: companyId, location_id: locationId }),
            ).unwrap();
            setManagers(data.employees || []);
        } catch (err) {
            showAlert(err.message || 'Failed to load managers.', 'danger');
        } finally {
            setManagersLoading(false);
        }
    }, [showAlert]);

    // ── Bootstrap: companies + auto-select first ──────────────────────────────
    useEffect(() => {
        (async () => {
            try {
                const data = await erpStore.dispatch(
                    projectManagementApi.endpoints.getProjectUtils.initiate({}),
                ).unwrap();
                const list = data.companies || [];
                setCompanies(list);
                if (list.length > 0) {
                    setCompany(list[0].id);
                    await loadCompanyUtils(list[0].id);
                    await fetchProjects(list[0].id, filters);
                }
            } catch (err) {
                showAlert(err.message || 'Failed to load companies.', 'danger');
            } finally {
                setInitLoading(false);
            }
        })();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Re-fetch table when filters change (debounce search only) ────────────
    const searchDebounce = useRef(null);
    useEffect(() => {
        if (!company) return;
        // Debounce only the search field; all other filter changes fire immediately
        if (searchDebounce.current) clearTimeout(searchDebounce.current);
        searchDebounce.current = setTimeout(() => {
            fetchProjects(company, filters, 1);
        }, filters.search ? 400 : 0);
        return () => clearTimeout(searchDebounce.current);
    }, [company, filters.location, filters.projectType, filters.manager, filters.search]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleCompanyChange = useCallback(async (id) => {
        setCompany(id);
        setFilters({ location: '', projectType: '', manager: '', search: '' });
        setProjects([]); setPagination(EMPTY_PAGINATION);
        await loadCompanyUtils(id);
    }, [loadCompanyUtils]);

    const handleLocationChange = useCallback(async (id) => {
        setFilter('location', id);
        setFilter('manager', '');
        setManagers([]);
        await loadManagers(company, id);
    }, [company, loadManagers]);

    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await erpStore.dispatch(
                projectManagementApi.endpoints.deleteProject.initiate(selected.project_code),
            ).unwrap();
            showAlert('Project deleted successfully.', 'success');
            deleteModal.hide(); setSelected(null);
            fetchProjects(company, filters, pagination.currentPage);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete project.');
        } finally {
            setDeleting(false);
        }
    }, [selected, company, filters, pagination.currentPage, deleteModal, fetchProjects, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleSaveProject = useCallback(async (data) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                await erpStore.dispatch(
                    projectManagementApi.endpoints.createProject.initiate(data),
                ).unwrap();
                showAlert('Project created successfully.', 'success');
            } else {
                await erpStore.dispatch(
                    projectManagementApi.endpoints.updateProject.initiate({ projectCode: selected.project_code, body: data }),
                ).unwrap();
                showAlert('Project updated successfully.', 'success');
            }
            projectModal.hide(); setSelected(null);
            fetchProjects(company, filters, pagination.currentPage);
        } catch (err) {
            setModalError(err.message || 'Failed to save project.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, company, filters, pagination.currentPage, projectModal, fetchProjects, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    const openModal = (mode, project = null) => {
        setModalMode(mode); setSelected(project); setModalError(''); projectModal.show();
    };

    const activeFilterCount = Object.values(filters).filter(Boolean).length;
    const clearFilters = () => { setFilters({ location: '', projectType: '', manager: '', search: '' }); setManagers([]); };

    // ── Options ───────────────────────────────────────────────────────────────
    const companyOptions     = useMemo(() => toOpt(companies,    c => c.id,          c => c.company_name),       [companies]);
    const locationOptions    = useMemo(() => toOpt(locations,    l => l.id,          l => l.location_name),      [locations]);
    const projectTypeOptions = useMemo(() => toOpt(projectTypes, p => p.id,          p => p.type_name),          [projectTypes]);
    const managerOptions     = useMemo(() => toOpt(managers,     e => e.employee_id, e => e.employee_full_name), [managers]);

    // ── Columns ───────────────────────────────────────────────────────────────
    const columns = useMemo(() => [
        {
            key: 'project_code', label: 'Code',
            render: val => (
                <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal font-monospace">{val ?? '—'}</Badge>
            ),
        },
        { key: 'project_name',      label: 'Project Name' },
        { key: 'project_type_name', label: 'Type'         },
        { key: 'location_name',     label: 'Location'     },
        { key: 'project_manager',   label: 'Manager'      },
        { key: 'works_count',       label: 'Works Count', },
    ], []);

    // ── Actions ───────────────────────────────────────────────────────────────
    const actions = useMemo(() => [
        { key: 'view',    label: 'Project Works',         icon: 'solar:arrow-right-up-broken',         variant: 'soft-primary',   visible: true,            onClick: p => router.push(`project-works/${p.project_code}`)},
        { key: 'edit',    label: 'Edit',         icon: 'solar:pen-2-broken',                  variant: 'soft-warning',   visible: can.update,      onClick: p => openModal('edit', p)},
        { key: 'delete',  label: 'Delete',       icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',    visible: can.delete,      onClick: p => { setSelected(p); setDeleteError(''); deleteModal.show(); }},
        { key: 'history', label: 'View History', icon: 'solar:history-broken',                variant: 'soft-secondary', visible: can.auditView,   onClick: p => { setSelected(p); recordHistory.show(); }},
    ], [can, deleteModal, recordHistory]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permissionsLoading || initLoading) {
        return <LoadingComponent subName="Project Management" title="Project" message={permissionsLoading ? 'Checking Permissions…' : 'Loading…'} />;
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="project" requiredAction="view">
            <>
                <PageTitle subName="Project Management" title="Project" />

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
                                    <Col xs={12} sm={6} md={4} lg={3}>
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
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Project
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
                                    <Col xs={12} sm={6} md={3}>
                                        <UniversalSearchableDropdown
                                            label="Location" options={locationOptions} value={filters.location}
                                            onChange={e => handleLocationChange(e.target.value)}
                                            placeholder={utilsLoading ? 'Loading…' : 'All locations'}
                                            showIcon={false} disabled={!company || utilsLoading}
                                        />
                                    </Col>
                                    <Col xs={12} sm={6} md={3}>
                                        <UniversalSearchableDropdown
                                            label="Project Type" options={projectTypeOptions} value={filters.projectType}
                                            onChange={e => setFilter('projectType', e.target.value)}
                                            placeholder={utilsLoading ? 'Loading…' : 'All types'}
                                            showIcon={false} disabled={!company || utilsLoading}
                                        />
                                    </Col>
                                    <Col xs={12} sm={6} md={3}>
                                        <UniversalSearchableDropdown
                                            label="Manager" options={managerOptions} value={filters.manager}
                                            onChange={e => setFilter('manager', e.target.value)}
                                            placeholder={!filters.location ? 'Select location first' : managersLoading ? 'Loading…' : 'All managers'}
                                            showIcon={false} disabled={!filters.location || managersLoading}
                                        />
                                    </Col>
                                    <Col xs={12} sm={6} md={3}>
                                        <Form.Group>
                                            <Form.Label>Search</Form.Label>
                                            <Form.Control
                                                placeholder="Name, code, short name…"
                                                value={filters.search}
                                                onChange={e => setFilter('search', e.target.value)}
                                                disabled={!company}
                                            />
                                        </Form.Group>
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
                                                Showing <span className="fw-semibold text-dark">{projects.length}</span> filtered result{projects.length !== 1 ? 's' : ''}
                                            </small>
                                        )}
                                    </div>
                                )}

                                <TableView
                                    data={projects} columns={columns} actions={actions}
                                    loading={tableLoading}
                                    emptyText={
                                        !company          ? 'Select a company to load projects.'         :
                                        activeFilterCount ? 'No projects match the selected filters.'    :
                                                           'No projects found. Create the first one.'
                                    }
                                    srStartsFrom={(pagination.currentPage - 1) * 10}
                                    onRowClick={row => router.push(`project-works/${row.project_code}`)}
                                />

                                {company && !tableLoading && (
                                    <div className="mt-3">
                                        <PaginationBar
                                            info={pagination}
                                            onPage={page => fetchProjects(company, filters, page)}
                                        />
                                    </div>
                                )}
                            </CardBody>
                        </Card>

                    </Col>
                </Row>

                {/* ── Modals ──────────────────────────────────────────── */}
                <ProjectModal
                    show={projectModal.open}
                    mode={modalMode}
                    project={selected}
                    onHide={() => { projectModal.hide(); setSelected(null); setModalError(''); }}
                    onSave={handleSaveProject}
                    submitting={submitting}
                    error={modalError}
                    companies={companies}
                    preselectedCompany={company}
                    utilsLoading={utilsLoading}
                />

                {/* <ProjectViewModal
                    show={modalMode === 'view' && projectModal.open}
                    projectCode={selected?.project_code}
                    onHide={() => { projectModal.hide(); setSelected(null); }}
                /> */}

                <DeleteConfirmModal
                    show={deleteModal.open}
                    onHide={() => { deleteModal.hide(); setSelected(null); setDeleteError(''); }}
                    onConfirm={handleDeleteConfirm}
                    title="Delete Project" message="Are you sure you want to delete this project?"
                    itemName={selected?.project_name} submitting={deleting} error={deleteError}
                />

                <HistoryViewModal
                    show={historyModal.open}
                    fetchData={() => erpStore.dispatch(
                        projectManagementApi.endpoints.getProjectHistory.initiate(),
                    ).unwrap()}
                    onHide={historyModal.hide}
                />

                <RecordHistoryModal
                    show={recordHistory.open}
                    fetchData={() => erpStore.dispatch(
                        projectManagementApi.endpoints.getProjectHistory.initiate(selected?.project_code),
                    ).unwrap()}
                    onHide={() => { recordHistory.hide(); setSelected(null); }}
                    modelName="Project"
                />
            </>
        </PageAccessGuard>
    );
};

export default ProjectPage;