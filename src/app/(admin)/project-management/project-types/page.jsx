'use client';

import PageTitle from '@/components/PageTitle';
import { Col, Row, Alert } from 'react-bootstrap';
import { useState, useEffect, useCallback, useMemo } from 'react';
import PageAccessGuard from '@/components/PageAccessGuard';
import LoadingComponent from '@/components/LoadingComponent';

import ProjectTypeModal from './components/ProjectTypeModal';
import ProjectTypeFilters from './components/ProjectTypeFilters';
import ProjectTypeTableSection from './components/ProjectTypeTableSection';
import { useProjectTypeTableConfig } from './hooks/useProjectTypeTableConfig';

// ── Modals ────────────────────────────────────────────────────────────────────
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';

// ── Hooks / API ───────────────────────────────────────────────────────────────
import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal }           from '@/hooks/useModalView';
import { projectTypeApi }     from './utils/projectTypeApi';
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
    const { loading: permissionsLoading, hasPermission } = usePagePermissions('project-types', [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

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

        return () => { document.title = 'NEXORA'; };
    }, [selectedCompanyName]);

    // ── API ───────────────────────────────────────────────────────────────────
    const fetchUtils = async () => {
        setUtilsLoading(true);
        try {
            const data = await projectTypeApi.getUtils();
            const list = data.companies || [];
            setCompanies(list);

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

    // ── Company options for UniversalSearchableDropdown ───────────────────────
    const companyOptions = useOpt(companies, 'id', 'company_name');

    // ── Table config hook ─────────────────────────────────────────────────────
    const { columns, actions } = useProjectTypeTableConfig({
        can,
        setSelectedProjectType,
        setDeleteError,
        setShowDeleteModal: deleteModal.show,
        recordHistory,
        openProjectTypeModal,
    });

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
                        {utilsLoading ? (
                            <LoadingComponent
                                subName="Project Management"
                                title="Project Types"
                                message="Loading…"
                            />
                        ) : (
                            <>
                                <ProjectTypeFilters
                                    companyOptions={companyOptions}
                                    company={company}
                                    onCompanyChange={handleCompanyChange}
                                    canCreate={can.create}
                                    canAuditViewModel={can.auditViewModel}
                                    onCreateProjectType={() => openProjectTypeModal('create')}
                                    onOpenHistory={historyModal.show}
                                    utilsLoading={utilsLoading}
                                />

                                <ProjectTypeTableSection
                                    company={company}
                                    projectTypes={projectTypes}
                                    columns={columns}
                                    actions={actions}
                                    pagination={paginationInfo}
                                    tableLoading={loading}
                                    pageSize={pageSize}
                                    onPageSizeChange={handlePageSizeChange}
                                    onPageChange={handlePageChange}
                                    onRowClick={(row) => openProjectTypeModal('view', row)}
                                    searchText={searchText}
                                    onSearchChange={setSearchText}
                                    onClearSearch={() => setSearchText('')}
                                />
                            </>
                        )}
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