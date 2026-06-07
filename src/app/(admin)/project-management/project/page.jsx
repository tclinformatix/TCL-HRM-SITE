'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Badge, Button, Card, CardBody, CardHeader, Col, Row, Alert, Form,
} from 'react-bootstrap';
import { useState, useEffect, useCallback, useMemo } from 'react';
import PageAccessGuard  from '@/components/PageAccessGuard';
import LoadingComponent from '@/components/LoadingComponent';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';

import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import ProjectModal       from './components/ProjectModal';
import ProjectTableSection from './components/ProjectTableSection';
import { useProjectTableConfig } from './hooks/useProjectTableConfig';

import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal }           from '@/hooks/useModalView';
import { projectApi }         from '@/utils/projectManagementApi';
import { useSearchParams, useRouter } from 'next/navigation';
import useUrlFilter           from '@/hooks/useUrlFilter';
import { toPositiveInt }      from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const toOpt = (arr, valFn, labelFn) => arr.map(i => ({ value: valFn(i), label: labelFn(i) }));

// ─────────────────────────────────────────────────────────────────────────────
const ProjectPage = () => {

    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    const company = searchParams.get('company') || searchParams.get('company_id') || '';
    const location = searchParams.get('location_id') || '';
    const projectType = searchParams.get('project_type') || '';
    const manager = searchParams.get('manager_id') || '';
    const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams]);
    const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams]);
    const searchFromUrl = searchParams.get('search') || '';

    const { loading: permissionsLoading, hasPermission } =
        usePagePermissions('project', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']);

    const can = useMemo(() => ({
        create:       hasPermission('create'),
        update:       hasPermission('update'),
        delete:       hasPermission('delete'),
        auditView:    hasPermission('audit-view'),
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
    const [companies,    setCompanies]    = useState([]);
    const [locations,    setLocations]    = useState([]);
    const [projectTypes, setProjectTypes] = useState([]);
    const [managers,     setManagers]     = useState([]);

    // ── Search State ──────────────────────────────────────────────────────────
    const [searchText, setSearchText] = useState(searchFromUrl);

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
    const fetchProjects = useCallback(async (companyId, f = {}, pageNum = 1, size = DEFAULT_PAGE_SIZE) => {
        if (!companyId) return;
        setTableLoading(true);
        try {
            const data = await projectApi.get({
                companyId,
                location_id: f.location_id || undefined,
                projectType: f.projectType || undefined,
                manager_id:  f.manager_id  || undefined,
                search:      f.search      || undefined,
                page:        pageNum,
                pageSize:    size,
            });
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
    }, [showAlert]);

    // Load locations + project_types for a company
    const loadCompanyUtils = useCallback(async (companyId) => {
        setUtilsLoading(true);
        setLocations([]); setProjectTypes([]); setManagers([]);
        try {
            const data = await projectApi.getUtils({ companyId });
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
            const data = await projectApi.getUtils({ companyId, location_id: locationId });
            setManagers(data.employees || []);
        } catch (err) {
            showAlert(err.message || 'Failed to load managers.', 'danger');
        } finally {
            setManagersLoading(false);
        }
    }, [showAlert]);

    // ── Bootstrap: companies + auto-select first + autofill URL ─────────────────
    useEffect(() => {
        (async () => {
            try {
                const data = await projectApi.getUtils({});
                const list = data.companies || [];
                setCompanies(list);
                
                const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
                let targetCompanyId = urlCompanyId;

                if (!targetCompanyId && list.length > 0) {
                    targetCompanyId = list[0].id.toString();
                }

                if (targetCompanyId) {
                    await loadCompanyUtils(targetCompanyId);
                    const urlLocationId = searchParams.get('location_id');
                    if (urlLocationId) {
                        await loadManagers(targetCompanyId, urlLocationId);
                    }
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
        setSearchText(searchFromUrl);
    }, [searchFromUrl]);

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
        if (location) f.location_id = location;
        if (projectType) f.projectType = projectType;
        if (manager) f.manager_id = manager;
        if (searchFromUrl) f.search = searchFromUrl;
        return f;
    }, [location, projectType, manager, searchFromUrl]);

    useEffect(() => {
        if (!company || initLoading) return;

        const debounce = setTimeout(() => {
            fetchProjects(company, activeFilters, page, pageSize);
        }, 350);

        return () => clearTimeout(debounce);
    }, [company, page, pageSize, activeFilters, fetchProjects, initLoading]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleCompanyChange = useCallback(async (id) => {
        setProjects([]); setPagination(EMPTY_PAGINATION);
        setSearchText('');
        await loadCompanyUtils(id);
        patchUrl({ company: id }, ['location_id', 'project_type', 'manager_id', 'search', 'page']);
    }, [loadCompanyUtils, patchUrl]);

    const handleLocationChange = useCallback(async (id) => {
        setManagers([]);
        await loadManagers(company, id);
        patchUrl({ location_id: id, page: '1' }, ['manager_id']);
    }, [company, loadManagers, patchUrl]);

    const handleProjectTypeChange = useCallback((id) => {
        patchUrl({ project_type: id, page: '1' });
    }, [patchUrl]);

    const handleManagerChange = useCallback((id) => {
        patchUrl({ manager_id: id, page: '1' });
    }, [patchUrl]);

    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await projectApi.delete(selected.project_code);
            showAlert('Project deleted successfully.', 'success');
            deleteModal.hide(); setSelected(null);
            fetchProjects(company, activeFilters, page, pageSize);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete project.');
        } finally {
            setDeleting(false);
        }
    }, [selected, company, activeFilters, page, pageSize, deleteModal, fetchProjects, showAlert]);

    const handleSaveProject = useCallback(async (data) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                const res = await projectApi.create(data);
                showAlert('Project created successfully.', 'success');
                projectModal.hide(); setSelected(null);
                router.push(`project-works/${res.project_code}`);
            } else {
                await projectApi.update(selected.project_code, data);
                showAlert('Project updated successfully.', 'success');
                projectModal.hide(); setSelected(null);
                fetchProjects(company, activeFilters, page, pageSize);
            }
        } catch (err) {
            setModalError(err.message || 'Failed to save project.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, company, activeFilters, page, pageSize, projectModal, fetchProjects, showAlert, router]);

    const openModal = (mode, project = null) => {
        setModalMode(mode); setSelected(project); setModalError(''); projectModal.show();
    };

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (location) count++;
        if (projectType) count++;
        if (manager) count++;
        if (searchFromUrl) count++;
        return count;
    }, [location, projectType, manager, searchFromUrl]);

    const clearFilters = useCallback(() => {
        setSearchText('');
        patchUrl({}, ['location_id', 'project_type', 'manager_id', 'search', 'page']);
        setManagers([]);
    }, [patchUrl]);

    // ── Options ───────────────────────────────────────────────────────────────
    const companyOptions     = useMemo(() => toOpt(companies,    c => c.id,          c => c.company_name),       [companies]);
    const locationOptions    = useMemo(() => toOpt(locations,    l => l.id,          l => l.location_name),      [locations]);
    const projectTypeOptions = useMemo(() => toOpt(projectTypes, p => p.id,          p => p.type_name),          [projectTypes]);
    const managerOptions     = useMemo(() => toOpt(managers,     e => e.employee_id, e => e.employee_full_name), [managers]);

    const { columns, actions } = useProjectTableConfig({
        can,
        setSelectedProject: setSelected,
        setDeleteError,
        setShowDeleteModal: deleteModal.show,
        recordHistory,
        openModal,
        router,
    });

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
                                            label="Location" options={locationOptions} value={location}
                                            onChange={e => handleLocationChange(e.target.value)}
                                            placeholder={utilsLoading ? 'Loading…' : 'All locations'}
                                            showIcon={false} disabled={!company || utilsLoading}
                                        />
                                    </Col>
                                    <Col xs={12} sm={6} md={3}>
                                        <UniversalSearchableDropdown
                                            label="Project Type" options={projectTypeOptions} value={projectType}
                                            onChange={e => handleProjectTypeChange(e.target.value)}
                                            placeholder={utilsLoading ? 'Loading…' : 'All types'}
                                            showIcon={false} disabled={!company || utilsLoading}
                                        />
                                    </Col>
                                    <Col xs={12} sm={6} md={3}>
                                        <UniversalSearchableDropdown
                                            label="Manager" options={managerOptions} value={manager}
                                            onChange={e => handleManagerChange(e.target.value)}
                                            placeholder={!location ? 'Select location first' : managersLoading ? 'Loading…' : 'All managers'}
                                            showIcon={false} disabled={!location || managersLoading}
                                        />
                                    </Col>
                                    <Col xs={12} sm={6} md={3}>
                                        <Form.Group>
                                            <Form.Label>Search</Form.Label>
                                            <Form.Control
                                                placeholder="Name, code, short name…"
                                                value={searchText}
                                                onChange={e => setSearchText(e.target.value)}
                                                disabled={!company}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>

                        {/* ── Table ───────────────────────────────────── */}
                        <ProjectTableSection
                            company={company}
                            projects={projects}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            activeFilterCount={activeFilterCount}
                            pageSize={pageSize}
                            onPageSizeChange={size => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={pageNum => patchUrl({ page: String(pageNum) })}
                            onRowClick={row => router.push(`project-works/${row.project_code}`)}
                        />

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

                <DeleteConfirmModal
                    show={deleteModal.open}
                    onHide={() => { deleteModal.hide(); setSelected(null); setDeleteError(''); }}
                    onConfirm={handleDeleteConfirm}
                    title="Delete Project" message="Are you sure you want to delete this project?"
                    itemName={selected?.project_name} submitting={deleting} error={deleteError}
                />

                <HistoryViewModal
                    show={historyModal.open} fetchData={projectApi.getHistory} onHide={historyModal.hide}
                />

                <RecordHistoryModal
                    show={recordHistory.open}
                    fetchData={() => projectApi.getHistory(selected?.project_code)}
                    onHide={() => { recordHistory.hide(); setSelected(null); }}
                    modelName="Project"
                />
            </>
        </PageAccessGuard>
    );
};

export default ProjectPage;