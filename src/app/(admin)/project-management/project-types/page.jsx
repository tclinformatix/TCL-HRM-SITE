'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Badge, Button, Card, CardBody, Col, Row, Alert,
    Form, InputGroup, Table,
} from 'react-bootstrap';
import { useState, useEffect, useCallback, useMemo } from 'react';
import PageAccessGuard from '@/components/PageAccessGuard';
import LoadingComponent from '@/components/LoadingComponent';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';

// Modals — swap for your actual modal components
import ProjectTypeModal from './components/ProjectTypeModal';
import DeleteConfirmModal from '@/components/DeleteConfirmModal';
import HistoryViewModal from '@/components/HistoryViewModal';
import RecordHistoryModal from '@/components/RecordHistoryModal';

// API
import { projectTypeApi } from '@/api/projectTypeApi';
import { utilsApi } from '@/api/utilsApi';

// Hooks
import { usePagePermissions } from '@/hooks/usePagePermissions';
import { useModal } from '@/hooks/useModal';

// ─────────────────────────────────────────────────────────────────────────────

const ProjectTypesPage = () => {

    // ── Permissions ───────────────────────────────────────────────────────────
    const {
        loading: permissionsLoading,
        hasPermission,
        isSuperUser,
    } = usePagePermissions('project-type', [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    const uiPermissions = useMemo(() => ({
        canView:          hasPermission('view'),
        canCreate:        hasPermission('create'),
        canUpdate:        hasPermission('update'),
        canDelete:        hasPermission('delete'),
        canAuditView:     hasPermission('audit-view'),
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
    const [projectTypes,         setProjectTypes]         = useState([]);
    const [companies,            setCompanies]            = useState([]);
    const [projectTypeCategories, setProjectTypeCategories] = useState([]);
    const [selectedCompany,      setSelectedCompany]      = useState('');
    const [searchInput,          setSearchInput]          = useState('');

    // ── Loading ───────────────────────────────────────────────────────────────
    const [loading,      setLoading]      = useState(false);
    const [utilsLoading, setUtilsLoading] = useState(false);
    const [submitting,   setSubmitting]   = useState(false);
    const [deleting,     setDeleting]     = useState(false);

    // ── Selected row + modal mode ─────────────────────────────────────────────
    const [selectedProjectType, setSelectedProjectType] = useState(null);
    const [modalMode,           setModalMode]           = useState('create');
    const [modalError,          setModalError]          = useState('');
    const [deleteError,         setDeleteError]         = useState('');

    // ── Modals ────────────────────────────────────────────────────────────────
    const projectTypeModal = useModal();
    const deleteModal      = useModal();
    const historyModal     = useModal();
    const recordHistory    = useModal();

    // ── Initial load ──────────────────────────────────────────────────────────
    useEffect(() => { fetchUtils(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── API ──────────────────────────────────────────────────────────────────

    const fetchUtils = async () => {
        setUtilsLoading(true);
        try {
            const data = await utilsApi.getProjectTypeUtils();
            setCompanies(data.companies || []);
            if (data.companies?.length > 0) handleCompanySelection(data.companies[0].id);
            setProjectTypeCategories(
                data.project_type_categories || ['General', 'Internal', 'External', 'Research', 'Operations']
            );
        } catch (err) {
            showAlert(err.message || 'Failed to load filter options', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    };

    const fetchProjectTypes = useCallback(async (companyId) => {
        if (!companyId) return;
        setLoading(true);
        try {
            const data = await projectTypeApi.getAll(companyId);
            setProjectTypes(data);
        } catch (err) {
            showAlert(err.message || 'Failed to fetch project types', 'danger');
        } finally {
            setLoading(false);
        }
    }, [showAlert]);

    // ─── Handlers ─────────────────────────────────────────────────────────────

    const handleCompanySelection = useCallback(async (id) => {
        setSelectedCompany(id);
        setProjectTypes([]);
        await fetchProjectTypes(id);
    }, [fetchProjectTypes]);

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
            fetchProjectTypes(selectedCompany);
        } catch (err) {
            setModalError(err.message || 'Failed to save project type');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selectedProjectType, selectedCompany, projectTypeModal, fetchProjectTypes, showAlert]);

    const handleDeleteClick = useCallback((projectType) => {
        setSelectedProjectType(projectType);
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
            fetchProjectTypes(selectedCompany);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete project type');
        } finally {
            setDeleting(false);
        }
    }, [selectedProjectType, selectedCompany, deleteModal, fetchProjectTypes, showAlert]);

    const handleShowRecordHistory = useCallback((projectType) => {
        setSelectedProjectType(projectType);
        recordHistory.show();
    }, [recordHistory]);

    // ─── Derived ──────────────────────────────────────────────────────────────

    const filteredProjectTypes = useMemo(() => {
        if (!searchInput.trim()) return projectTypes;
        const q = searchInput.toLowerCase();
        return projectTypes.filter(pt =>
            pt.name?.toLowerCase().includes(q) ||
            pt.category?.toLowerCase().includes(q)
        );
    }, [projectTypes, searchInput]);

    const companyOptions = useMemo(
        () => companies.map(c => ({ value: c.id, label: c.company_name })),
        [companies]
    );

    // ─── Guards ───────────────────────────────────────────────────────────────

    if (permissionsLoading) {
        return (
            <LoadingComponent
                subName="Accounting"
                title="Project Type Management"
                message="Checking Permissions…"
            />
        );
    }

    // ─── Render ───────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="project-type" requiredAction="view">
            <>
                <PageTitle subName="Accounting" title="Project Type Management" />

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
                                        subName="Accounting"
                                        title="Project Types"
                                        message="Loading…"
                                    />
                                ) : (
                                    <div className="p-3">

                                        {/* ── Header ──────────────────────────────── */}
                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <div style={{ minWidth: 250 }}>
                                                <h5 className="mb-2">Project Types</h5>
                                                <UniversalSearchableDropdown
                                                    required
                                                    options={companyOptions}
                                                    value={selectedCompany}
                                                    onChange={e => {
                                                        handleCompanySelection(e.target.value);
                                                        setSearchInput('');
                                                    }}
                                                    placeholder="Select Company…"
                                                    showIcon={false}
                                                />
                                            </div>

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

                                                <InputGroup style={{ width: 320 }}>
                                                    <InputGroup.Text className="bg-light border-end-0">
                                                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        className="border-start-0 bg-light"
                                                        placeholder="Search by name or category…"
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

                                        {/* ── Table ───────────────────────────────── */}
                                        <div className="table-responsive">
                                            <Table hover className="mb-0">
                                                <thead>
                                                    <tr>
                                                        <th>Code</th>
                                                        <th>Name</th>
                                                        <th>Category</th>
                                                        <th>Company</th>
                                                        <th>Currency</th>
                                                        <th>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {loading ? (
                                                        <tr>
                                                            <td colSpan={6} className="text-center py-4 text-muted">
                                                                Loading…
                                                            </td>
                                                        </tr>
                                                    ) : filteredProjectTypes.length === 0 ? (
                                                        <tr>
                                                            <td colSpan={6} className="text-center py-4 text-muted">
                                                                {!selectedCompany
                                                                    ? 'Select a company to load project types.'
                                                                    : searchInput
                                                                    ? `No project types match "${searchInput}".`
                                                                    : 'No types found for this company. Create the first one.'}
                                                            </td>
                                                        </tr>
                                                    ) : (
                                                        filteredProjectTypes.map(pt => (
                                                            <tr key={pt.id}>
                                                                <td>{pt.code}</td>
                                                                <td>{pt.name}</td>
                                                                <td>
                                                                    <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                                                        {pt.category}
                                                                    </Badge>
                                                                </td>
                                                                <td>{pt.company_name}</td>
                                                                <td>{pt.default_currency_name}</td>
                                                                <td>
                                                                    <div className="d-flex gap-1">
                                                                        <Button
                                                                            variant="soft-primary" size="sm" title="View"
                                                                            onClick={() => openProjectTypeModal('view', pt)}
                                                                        >
                                                                            <IconifyIcon icon="solar:eye-broken" />
                                                                        </Button>
                                                                        {uiPermissions.canUpdate && (
                                                                            <Button
                                                                                variant="soft-warning" size="sm" title="Edit"
                                                                                onClick={() => openProjectTypeModal('edit', pt)}
                                                                            >
                                                                                <IconifyIcon icon="solar:pen-2-broken" />
                                                                            </Button>
                                                                        )}
                                                                        {uiPermissions.canDelete && (
                                                                            <Button
                                                                                variant="soft-danger" size="sm" title="Delete"
                                                                                onClick={() => handleDeleteClick(pt)}
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                                            </Button>
                                                                        )}
                                                                        {uiPermissions.canAuditView && (
                                                                            <Button
                                                                                variant="soft-secondary" size="sm" title="View History"
                                                                                onClick={() => handleShowRecordHistory(pt)}
                                                                            >
                                                                                <IconifyIcon icon="solar:history-broken" />
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </Table>
                                        </div>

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
                    projectTypeCategories={projectTypeCategories}
                    utilsLoading={utilsLoading}
                />

                <DeleteConfirmModal
                    show={deleteModal.open}
                    onHide={() => { deleteModal.hide(); setSelectedProjectType(null); setDeleteError(''); }}
                    onConfirm={handleDeleteConfirm}
                    title="Delete Project Type"
                    message="Are you sure you want to delete this project type?"
                    itemName={selectedProjectType?.name}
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