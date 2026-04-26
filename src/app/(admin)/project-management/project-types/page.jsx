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
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────
const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 };

const ProjectTypesPage = () => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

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

    // ── Data ──────────────────────────────────────────────────────────────────
    const [projectTypes,    setProjectTypes]    = useState([]);
    const [companies,       setCompanies]       = useState([]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [searchInput,     setSearchInput]     = useState('');
    const [paginationInfo,  setPaginationInfo]  = useState(EMPTY_PAGINATION);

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
        () => companies.find(c => c.id === selectedCompany)?.company_name ?? '',
        [companies, selectedCompany]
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
                handleCompanySelection(urlCompanyId, 1);
            } else if (list.length > 0) {
                const firstCompanyId = list[0].id.toString();
                handleCompanySelection(firstCompanyId, 1);

                // Sync URL
                const params = new URLSearchParams(searchParams.toString());
                params.set('company', firstCompanyId);
                router.replace(`${pathname}?${params.toString()}`);
            }
        } catch (err) {
            showAlert(err.message || 'Failed to load filter options', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    };

    const fetchProjectTypes = useCallback(async (companyId, page = 1) => {
        if (!companyId) return;
        setLoading(true);
        try {
            // Response shape: { count, total_pages, current_page, next, previous, results }
            const data = await projectTypeApi.get(companyId, page);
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

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleCompanySelection = useCallback((id, page = 1) => {
        setSelectedCompany(id);
        setProjectTypes([]);
        setSearchInput('');
        setPaginationInfo(EMPTY_PAGINATION);
        fetchProjectTypes(id, page);

        // Update URL
        const params = new URLSearchParams();
        if (id) params.set('company', id);
        router.replace(`${pathname}?${params.toString()}`);
    }, [fetchProjectTypes, pathname, router]);

    const handlePageChange = useCallback((page) => {
        fetchProjectTypes(selectedCompany, page);
    }, [selectedCompany, fetchProjectTypes]);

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
            fetchProjectTypes(selectedCompany, paginationInfo.currentPage);
        } catch (err) {
            setModalError(err.message || 'Failed to save project type');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selectedProjectType, selectedCompany, paginationInfo.currentPage,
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
            fetchProjectTypes(selectedCompany, paginationInfo.currentPage);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete project type');
        } finally {
            setDeleting(false);
        }
    }, [selectedProjectType, selectedCompany, paginationInfo.currentPage,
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

    // ── Client-side search filter (on current page's data) ────────────────────
    const filteredProjectTypes = useMemo(() => {
        if (!searchInput.trim()) return projectTypes;
        const q = searchInput.toLowerCase();
        return projectTypes.filter(pt =>
            pt.type_name?.toLowerCase().includes(q) ||
            pt.company_name?.toLowerCase().includes(q)
        );
    }, [projectTypes, searchInput]);

    // ── Empty message ─────────────────────────────────────────────────────────
    const emptyText = useMemo(() => {
        if (!selectedCompany) return 'Select a company to load project types.';
        if (searchInput)      return `No project types match "${searchInput}".`;
        return 'No types found for this company. Create the first one.';
    }, [selectedCompany, searchInput]);

    // ── Company options for UniversalSearchableDropdown ───────────────────────
    const companyOptions = useMemo(
        () => companies.map(c => ({ value: c.id, label: c.company_name })),
        [companies]
    );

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
                                                    value={selectedCompany}
                                                    onChange={e => {
                                                        handleCompanySelection(e.target.value, 1);
                                                        setSearchInput('');
                                                    }}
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
                                                            disabled={!selectedCompany}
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
                                                        value={searchInput}
                                                        onChange={e => setSearchInput(e.target.value)}
                                                        disabled={!selectedCompany}
                                                    />
                                                    {searchInput && (
                                                        <Button
                                                            variant="outline-secondary"
                                                            onClick={() => setSearchInput('')}
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" />
                                                        </Button>
                                                    )}
                                                </InputGroup>
                                            </div>
                                        </div>

                                        {/* ── Pagination meta ──────────────────────── */}
                                        {selectedCompany && !loading && (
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

                                                {searchInput && (
                                                    <small className="text-muted fst-italic">
                                                        Showing{' '}
                                                        <span className="fw-semibold text-dark">{filteredProjectTypes.length}</span>
                                                        {' '}filtered result{filteredProjectTypes.length !== 1 ? 's' : ''}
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
                                            srStartsFrom={(paginationInfo.currentPage - 1) * 10}
                                            onRowClick={(row) => openProjectTypeModal('view', row)}
                                        />

                                        {/* ── PaginationBar — always shown once a company is selected ── */}
                                        {selectedCompany && !loading && !searchInput && (
                                            <div className="mt-3 px-1">
                                                <PaginationBar
                                                    info={paginationInfo}
                                                    onPage={handlePageChange}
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
                    preselectedCompany={selectedCompany}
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