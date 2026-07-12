'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import { toPositiveInt } from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useModal } from '@/hooks/useModalView';
import { workTypeApi } from './utils/workTypeApi';
import WorkTypeFilters from './components/WorkTypeFilters';
import CreateWorkTypeModal from './components/CreateWorkTypeModal';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useWorkTypeTableConfig } from './hooks/useWorkTypeTableConfig';
import useUrlFilter from '@/hooks/useUrlFilter';
import { showToast } from '@/utils/toast';

const WorkTypePage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
        'work-type': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
    });

    const can = useMemo(() => ({
        view: hasPermission('work-type', 'view'),
        create: hasPermission('work-type', 'create'),
        update: hasPermission('work-type', 'update'),
        delete: hasPermission('work-type', 'delete'),
        auditView: hasPermission('work-type', 'audit-view'),
        auditViewModel: hasPermission('work-type', 'audit-view-model'),
    }), [hasPermission]);

    // ── URL-derived State & Memos ─────────────────────────────────────────────
    const company = searchParams.get('company') || '';
    const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams]);
    const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams]);
    const searchTextFromUrl = searchParams.get('search') || '';

    // ── State ──────────────────────────────────────────────────────────────────
    const [companies, setCompanies] = useState([]);
    const [workTypes, setWorkTypes] = useState([]);
    const [pagination, setPagination] = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);
    const [initLoading, setInitLoading] = useState(true);
    const [searchText, setSearchText] = useState(searchTextFromUrl);

    const [selectedWorkType, setSelectedWorkType] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Modals
    const createModal = useModal();
    const deleteConfirmModal = useModal();
    const modelHistoryModal = useModal();
    const recordHistoryModal = useModal();

    // ── API calls ──────────────────────────────────────────────────────────────
    const fetchWorkTypes = useCallback(async (companyId, pageNum, size, searchVal = '') => {
        if (!companyId) return;
        setTableLoading(true);
        try {
            const data = await workTypeApi.get(companyId, pageNum, size, searchVal);
            setWorkTypes(data.results || []);
            setPagination({
                currentPage: data.current_page ?? 1,
                totalPage: data.total_pages ?? 1,
                previousPage: data.previous,
                nextPage: data.next,
                totalRecords: data.count ?? 0,
            });
        } catch (err) {
            showToast(err.message || 'Failed to fetch work types.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, []);

    // Load initial data (companies from utils)
    useEffect(() => {
        (async () => {
            try {
                const data = await workTypeApi.getUtils();
                const companyList = data.companies || [];
                setCompanies(companyList);

                if (companyList.length > 0) {
                    const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
                    let targetCompanyId = urlCompanyId;

                    if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
                        targetCompanyId = companyList[0].id.toString();
                    }

                    if (!urlCompanyId) {
                        patchUrl('company', targetCompanyId);
                    }
                }
            } catch (err) {
                showToast(err.message || 'Failed to load initial configuration.', 'danger');
            } finally {
                setInitLoading(false);
            }
        })();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Fetch work types with debouncing when query parameters change
    useEffect(() => {
        if (!company || initLoading) return;

        const debounce = setTimeout(() => {
            fetchWorkTypes(company, page, pageSize, searchTextFromUrl);
        }, 350);

        return () => clearTimeout(debounce);
    }, [company, page, pageSize, searchTextFromUrl, fetchWorkTypes, initLoading]);

    // Sync Search state with URL with debounce
    useEffect(() => {
        const timeout = setTimeout(() => {
            if (searchText !== (searchParams.get('search') || '')) {
                patchUrl({
 search: searchText,
page: '1' 
});
            }
        }, 450);
        return () => clearTimeout(timeout);
    }, [searchText, patchUrl, searchParams]);

    useEffect(() => {
        setSearchText(searchTextFromUrl);
    }, [searchTextFromUrl]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleCompanyChange = useCallback((id) => {
        setWorkTypes([]);
        setPagination(EMPTY_PAGINATION);
        setSearchText('');
        patchUrl({ company: id }, ['search', 'page', 'page_size']);
    }, [patchUrl]);

    // Create Form Submission
    const handleCreateWorkType = async (payload) => {
        setSubmitting(true);
        try {
            const res = await workTypeApi.create(payload);
            showToast('Work Type created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/project-management/work-type/${res.id}?company=${company}`);
            } else {
                fetchWorkTypes(company, page, pageSize, searchTextFromUrl);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create work type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Form Submission
    const handleDeleteWorkType = async () => {
        if (!selectedWorkType?.id) return;
        setSubmitting(true);
        try {
            await workTypeApi.delete(selectedWorkType.id);
            showToast('Work Type deleted successfully.', 'success');
            deleteConfirmModal.hide();
            setSelectedWorkType(null);
            fetchWorkTypes(company, page, pageSize, searchTextFromUrl);
        } catch (err) {
            showToast(err.message || 'Failed to delete work type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ── Table Config ──────────────────────────────────────────────────────────
    const { columns, actions } = useWorkTypeTableConfig({
        onView: (row) => {
            router.push(`/project-management/work-type/${row.id}?company=${company}`);
        },
        onHistory: (row) => {
            setSelectedWorkType(row);
            recordHistoryModal.show();
        },
        onDelete: (row) => {
            setSelectedWorkType(row);
            deleteConfirmModal.show();
        },
    });

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permissionsLoading || initLoading) {
        return (
            <LoadingComponent
                subName="Project Management"
                title="Work Types"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            />
        );
    }

    return (
        <PageAccessGuard featureName="work-type" requiredAction="view">
            <>
                <PageTitle title="Work Types" />

                <Row>
                    <Col xl={12}>
                        <WorkTypeFilters
                            companyOptions={companies.map(c => ({
 value: c.id,
label: c.company_name 
}))}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateWorkType={createModal.show}
                            onOpenHistory={modelHistoryModal.show}
                            utilsLoading={initLoading}
                        />

                        <SmartTableSection
                            data={workTypes}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by work type..."
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({
 page_size: String(size),
page: '1' 
})}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={company}
                            onRowClick={(row) => router.push(`/project-management/work-type/${row.id}?company=${company}`)}
                            emptyText="No work types found for this company. Create the first one."
                            selectCompanyText="Select a company to load work types."
                        />
                    </Col>
                </Row>

                {/* ── Modals ──────────────────────────────────────────────────── */}
                <WorkTypeFilters.CreateModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateWorkType}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                <ActionConfirmModal
                    show={deleteConfirmModal.open}
                    onHide={() => {
                        deleteConfirmModal.hide();
                        setSelectedWorkType(null);
                    }}
                    onConfirm={handleDeleteWorkType}
                    actionName="Delete"
                    variant="danger"
                    icon="solar:trash-bin-trash-broken"
                    message="Are you sure you want to delete this work type?"
                    itemName={selectedWorkType?.work_type}
                    submitting={submitting}
                />

                <HistoryViewModal
                    show={modelHistoryModal.open}
                    onHide={modelHistoryModal.hide}
                    fetchData={() => workTypeApi.getHistory()}
                />

                <RecordHistoryModal
                    show={recordHistoryModal.open}
                    onHide={() => {
                        recordHistoryModal.hide();
                        setSelectedWorkType(null);
                    }}
                    fetchData={() => workTypeApi.getHistory(selectedWorkType?.id)}
                    modelName={`Work Type: ${selectedWorkType?.work_type}`}
                />
            </>
        </PageAccessGuard>
    );
};

// Expose CreateModal as a sub-component of WorkTypeFilters
WorkTypeFilters.CreateModal = CreateWorkTypeModal;

export default WorkTypePage;
