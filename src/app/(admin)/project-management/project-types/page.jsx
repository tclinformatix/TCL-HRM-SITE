'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Badge, Button, Card, CardBody, Col, Row, Alert,
    Form, InputGroup,
} from 'react-bootstrap';
import { useState, useEffect, useCallback, useMemo } from 'react';
import PageAccessGuard from '@/components/PageAccessGuard';
import LoadingComponent from '@/components/LoadingComponent';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';

// ── Shared components ─────────────────────────────────────────────────────────
import TableView from '@/components/TableView';
import PaginationBar from '@/components/PaginationBar';
import ProjectTypeModal from './components/ProjectTypeModal';

// ── Modals ────────────────────────────────────────────────────────────────────
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';

// ── Hooks / API ───────────────────────────────────────────────────────────────
import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal }           from '@/hooks/useModalView';
import { projectTypeApi }     from '@/utils/projectManagementApi';
import { useSearchParams } from 'next/navigation';
import { toPositiveInt }      from '@/utils/query';
import { EMPTY_PAGINATION } from '@/utils/pagination';
import useUrlFilter           from '@/hooks/useUrlFilter';
import useOpt                 from '@/hooks/useOpt';

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────
const ProjectTypesPage = () => {
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const {
        loading: permissionsLoading,
        hasPermission,
        isSuperUser,
    } = usePagePermissions('project-types', [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    const uiPermissions = useMemo(() => ({
        canView:           hasPermission('view'),
        canCreate:         hasPermission('create'),
        canUpdate:         hasPermission('update'),
        canDelete:         hasPermission('delete'),
        canAuditView:      hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    // ── Alert ─────────────────────────────────────────────────────────────────
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const showAlert = useCallback((message, type) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // ── URL-derived State & Memos ─────────────────────────────────────────────
    const company = searchParams.get('company') || '';
    const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams]);
    const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams]);
    const searchTextFromUrl = searchParams.get('search') || '';

    // ── State ──────────────────────────────────────────────────────────────────
    const [companies,       setCompanies]       = useState([]);
    const [projectTypes,    setProjectTypes]    = useState([]);
    const [paginationInfo,  setPaginationInfo]  = useState(EMPTY_PAGINATION);
    const [searchText,      setSearchText]      = useState(searchTextFromUrl);

    // ── Loading ───────────────────────────────────────────────────────────────
    const [loading,      setLoading]      = useState(false);
    const [utilsLoading, setUtilsLoading] = useState(false);
    const [submitting,   setSubmitting]   = useState(false);
    const [deleting,     setDeleting]     = useState(false);

    // ── Selected row ──────────────────────────────────────────────────────────
    const [selectedProjectType, setSelectedProjectType] = useState(null);
    const [modalMode,           setModalMode]           = useState('create');
    const [modalError,          setModalError]          = useState('');
    const [deleteError,         setDeleteError]         = useState('');

    // ── Modals ────────────────────────────────────────────────────────────────
    const projectTypeModal = useModal();
    const deleteModal      = useModal();
    const historyModal     = useModal();
    const recordHistory    = useModal();

    const selectedCompanyName = useMemo(
        () => companies.find(c => c.id === company)?.company_name ?? '',
        [companies, company]
    );

    // ── Initial load ──────────────────────────────────────────────────────────
    useEffect(() => { fetchUtils(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        document.title = selectedCompanyName
            ? `Project Type - ${selectedCompanyName} - NEXORA`
            : 'Project Type - NEXORA';

        // Restore a sensible default when the user navigates away
        return () => { document.title = 'NEXORA'; };
    }, [selectedCompanyName]);

    // ── API ───────────────────────────────────────────────────────────────────
    const fetchUtils = async () => {
        setUtilsLoading(true);
        try {
            const data = await projectTypeApi.getUtils();
            const list = data.companies || [];
            setCompanies(list);

            // URL as source of truth
            const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');

            if (urlCompanyId) {
                if (!searchParams.get('company') && searchParams.get('company_id')) {
                    patchUrl('company', urlCompanyId);
                }
            } else if (list.length > 0) {
                const firstCompanyId = list[0].id.toString();
                patchUrl('company', firstCompanyId);
            }
        } catch (err) {
            showAlert(err.message || 'Failed to load filter options', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    };

    const fetchProjectTypes = useCallback(async (companyId, page, size, filters = {}) => {
        if (!companyId) return;
        setLoading(true);
        try {
            // Response shape: { count, total_pages, current_page, next, previous, results }
            const data = await projectTypeApi.get(companyId, page, size, filters.search || '');
            setProjectTypes(data.results || []);
            setPaginationInfo({
                currentPage:  data.current_page  ?? 1,
                totalPage:    data.total_pages   ?? 1,
                previousPage: data.previous,
                nextPage:     data.next,
                totalRecords: data.count         ?? 0,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch project types', 'danger');
        } finally {
            setLoading(false);
        }
    }, [showAlert]);

    const activeFilters = useMemo(() => {
        const filters = {};
        if (searchTextFromUrl) filters.search = searchTextFromUrl;
        return filters;
    }, [searchTextFromUrl]);

    // ── Backend Filtering & Pagination triggers ──────────────────────────────
    useEffect(() => {
        if (!company || utilsLoading) return;

        const debounce = setTimeout(() => {
            fetchProjectTypes(company, page, pageSize, activeFilters);
        }, 350);

        return () => clearTimeout(debounce);
    }, [company, page, pageSize, activeFilters, fetchProjectTypes, utilsLoading]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            if (searchText !== (searchParams.get('search') || '')) {
                patchUrl({ search: searchText, page: '1' });
            }
        }, 450);
        return () => clearTimeout(timeout);
    }, [searchText, patchUrl, searchParams]);

    useEffect(() => {
        setSearchText(searchTextFromUrl);
    }, [searchTextFromUrl]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleCompanyChange = useCallback((id) => {
        setProjectTypes([]);
        setPaginationInfo(EMPTY_PAGINATION);
        setSearchText('');
        patchUrl({ company: id }, ['search', 'page', 'page_size']);
    }, [patchUrl]);

    const handlePageChange = useCallback((page) => {
        patchUrl({ page: String(page) });
    }, [patchUrl]);

    const handlePageSizeChange = useCallback((size) => {
        patchUrl({ page_size: String(size), page: '1' });
    }, [patchUrl]);

    const openProjectTypeModal = useCallback((mode, projectType = null) => {
        setModalMode(mode);
        setSelectedProjectType(projectType);
        setModalError('');
        projectTypeModal.show();
    }, [projectTypeModal]);

    const handleSaveProjectType = useCallback(async (data) => {
        setSubmitting(true);
        setModalError('');
        try {
            if (modalMode === 'create') {
                await projectTypeApi.create(data);
                showAlert('Project type created successfully', 'success');
            } else {
                await projectTypeApi.update(selectedProjectType.id, data);
                showAlert('Project type updated successfully', 'success');
            }
            projectTypeModal.hide();
            await fetchProjectTypes(company, page, pageSize, activeFilters);
        } catch (err) {
            setModalError(err.message || 'Failed to save project type');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selectedProjectType, company, page, pageSize, activeFilters,
        projectTypeModal, fetchProjectTypes, showAlert]);

    const handleDeleteClick = useCallback((pt) => {
        setSelectedProjectType(pt);
        setDeleteError('');
        deleteModal.show();
    }, [deleteModal]);

    const handleDeleteConfirm = useCallback(async () => {
        if (!selectedProjectType) return;
        setDeleting(true);
        setDeleteError('');
        try {
            await projectTypeApi.delete(selectedProjectType.id);
            showAlert('Project type deleted successfully', 'success');
            deleteModal.hide();
            setSelectedProjectType(null);
            await fetchProjectTypes(company, page, pageSize, activeFilters);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete project type');
        } finally {
            setDeleting(false);
        }
    }, [selectedProjectType, company, page, pageSize, activeFilters,
        deleteModal, fetchProjectTypes, showAlert]);

    const handleShowRecordHistory = useCallback((pt) => {
        setSelectedProjectType(pt);
        recordHistory.show();
    }, [recordHistory]);

    // ── TableView: column definitions ─────────────────────────────────────────
    const columns = useMemo(() => [
        {
            key:   'type_name',
            label: 'Type Name',
        },
        {
            key:   'company_name',
            label: 'Company',
        },
        {
            key:    'company_reference_id',
            label:  'Ref. ID',
            render: (val) => (
                <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                    {val ?? '—'}
                </Badge>
            ),
        },
        {
            key:    'project_count',
            label:  'Projects',
            align:  'center',
            render: (val) => (
                <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                    {val ?? 0}
                </Badge>
            ),
        },
    ], []);

    // ── TableView: action definitions ─────────────────────────────────────────
    const actions = useMemo(() => [
        {
            key:     'view',
            label:   'Project Type Details',
            icon:    'solar:eye-broken',
            variant: 'soft-primary',
            visible: true,
            onClick: (pt) => openProjectTypeModal('view', pt),
        },
        {
            key:     'edit',
            label:   'Edit',
            icon:    'solar:pen-2-broken',
            variant: 'soft-warning',
            visible: uiPermissions.canUpdate,
            onClick: (pt) => openProjectTypeModal('edit', pt),
        },
        {
            key:     'delete',
            label:   'Delete',
            icon:    'solar:trash-bin-minimalistic-broken',
            variant: 'soft-danger',
            visible: uiPermissions.canDelete,
            onClick: handleDeleteClick,
        },
        {
            key:     'history',
            label:   'View History',
            icon:    'solar:history-broken',
            variant: 'soft-secondary',
            visible: uiPermissions.canAuditView,
            onClick: handleShowRecordHistory,
        },
    ], [uiPermissions, openProjectTypeModal, handleDeleteClick, handleShowRecordHistory]);

    // ── Backend search results list ───────────────────────────────────────────
    const filteredProjectTypes = projectTypes;

    // ── Empty message ─────────────────────────────────────────────────────────
    const emptyText = useMemo(() => {
        if (!company) return 'Select a company to load project types.';
        if (searchTextFromUrl) return `No project types match "${searchTextFromUrl}".`;
        return 'No types found for this company. Create the first one.';
    }, [company, searchTextFromUrl]);

    // ── Company options for UniversalSearchableDropdown ───────────────────────
    const companyOptions = useOpt(companies, 'id', 'company_name');

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permissionsLoading) {
        return (
            <LoadingComponent
                subName="Project Management"
                title="Project Type Management"
                message="Checking Permissions…"
            />
        );
    }

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="project-types" requiredAction="view">
            <>
                <PageTitle subName="Project Management" title="Project Type Management" />

                {/* ── Alert ───────────────────────────────────────────── */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert
                                variant={alert.type}
                                dismissible
                                onClose={() => setAlert({ show: false, message: '', type: '' })}
                            >
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* ── Main Content ────────────────────────────────────── */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="p-0">

                                {utilsLoading ? (
                                    <LoadingComponent
                                        subName="Project Management"
                                        title="Project Types"
                                        message="Loading…"
                                    />
                                ) : (
                                    <div className="p-3">

                                        {/* ── Header ──────────────────────────────── */}
                                        <div className="d-flex justify-content-between align-items-center mb-3">

                                            {/* Company picker */}
                                            <div style={{ minWidth: 280 }}>
                                                <h5 className="mb-2">Project Types</h5>
                                                <UniversalSearchableDropdown
                                                    required
                                                    options={companyOptions}
                                                    value={company}
                                                    onChange={e => handleCompanyChange(e.target.value)}
                                                    placeholder="Select Company…"
                                                    showIcon={false}
                                                />
                                            </div>

                                            {/* Toolbar */}
                                            <div className="d-flex flex-column gap-2 align-items-end">
                                                <div className="d-flex gap-2">
                                                    {uiPermissions.canCreate && (
                                                        <Button
                                                            variant="primary"
                                                            size="sm"
                                                            onClick={() => openProjectTypeModal('create')}
                                                            disabled={!company}
                                                        >
                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                            Create Project Type
                                                        </Button>
                                                    )}
                                                    {uiPermissions.canAuditViewModel && (
                                                        <Button
                                                            variant="secondary"
                                                            size="sm"
                                                            onClick={historyModal.show}
                                                        >
                                                            <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                                                            History
                                                        </Button>
                                                    )}
                                                </div>

                                                {/* Search */}
                                                <InputGroup style={{ width: 320 }}>
                                                    <InputGroup.Text className="bg-light border-end-0">
                                                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        className="border-start-0 bg-light"
                                                        placeholder="Search by name or company…"
                                                        value={searchText}
                                                        onChange={e => setSearchText(e.target.value)}
                                                        disabled={!company}
                                                    />
                                                    {searchText && (
                                                        <Button
                                                            variant="outline-secondary"
                                                            onClick={() => setSearchText('')}
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" />
                                                        </Button>
                                                    )}
                                                </InputGroup>
                                            </div>
                                        </div>

                                        {/* ── Pagination meta ──────────────────────── */}
                                        {company && !loading && (
                                            <div className="d-flex align-items-center justify-content-between mb-2 px-1">
                                                <small className="text-muted">
                                                    Page{' '}
                                                    <span className="fw-semibold text-dark">{paginationInfo.currentPage}</span>
                                                    {' '}of{' '}
                                                    <span className="fw-semibold text-dark">{paginationInfo.totalPage}</span>
                                                    {' '}—{' '}
                                                    <span className="fw-semibold text-dark">{paginationInfo.totalRecords}</span>
                                                    {' '}total record{paginationInfo.totalRecords !== 1 ? 's' : ''}
                                                </small>

                                                {searchTextFromUrl && (
                                                    <small className="text-muted fst-italic">
                                                        Showing{' '}
                                                        <span className="fw-semibold text-dark">{projectTypes.length}</span>
                                                        {' '}filtered result{projectTypes.length !== 1 ? 's' : ''}
                                                    </small>
                                                )}
                                            </div>
                                        )}

                                        {/* ── TableView ───────────────────────────── */}
                                        <TableView
                                            data={filteredProjectTypes}
                                            columns={columns}
                                            actions={actions}
                                            loading={loading}
                                            emptyText={emptyText}
                                            srStartsFrom={(paginationInfo.currentPage - 1) * pageSize}
                                            onRowClick={(row) => openProjectTypeModal('view', row)}
                                        />

                                        {/* ── PaginationBar — always shown once a company is selected ── */}
                                        {company && !loading && (
                                            <div className="mt-3 px-1">
                                                <PaginationBar
                                                    info={paginationInfo}
                                                    onPage={handlePageChange}
                                                    pageSize={pageSize}
                                                    onPageSizeChange={handlePageSizeChange}
                                                />
                                            </div>
                                        )}

                                    </div>
                                )}

                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* ── Modals ──────────────────────────────────────────── */}
                <ProjectTypeModal
                    show={projectTypeModal.open}
                    mode={modalMode}
                    projectType={selectedProjectType}
                    onHide={() => { projectTypeModal.hide(); setSelectedProjectType(null); }}
                    onSave={handleSaveProjectType}
                    submitting={submitting}
                    error={modalError}
                    showAlert={showAlert}
                    companies={companies}
                    preselectedCompany={company}
                    utilsLoading={utilsLoading}
                />

                <DeleteConfirmModal
                    show={deleteModal.open}
                    onHide={() => { deleteModal.hide(); setSelectedProjectType(null); setDeleteError(''); }}
                    onConfirm={handleDeleteConfirm}
                    title="Delete Project Type"
                    message="Are you sure you want to delete this project type?"
                    itemName={selectedProjectType?.type_name}
                    submitting={deleting}
                    error={deleteError}
                />

                <HistoryViewModal
                    show={historyModal.open}
                    fetchData={projectTypeApi.getHistory}
                    onHide={historyModal.hide}
                />

                <RecordHistoryModal
                    show={recordHistory.open}
                    fetchData={() => projectTypeApi.getHistory(selectedProjectType?.id)}
                    onHide={() => { recordHistory.hide(); setSelectedProjectType(null); }}
                    modelName="Project Type"
                />
            </>
        </PageAccessGuard>
    );
};

export default ProjectTypesPage;