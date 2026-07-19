'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useUrlFilter from '@/hooks/useUrlFilter';
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import SmartTableSection from '@/components/table/SmartTableSection';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { workTypeApi } from '../utils/workTypeApi';
import EditWorkTypeModal from '../modals/EditWorkTypeModal';
import { workBreakdownApi } from '@/app/(admin)/project-management/work-breakdown/utils/workBreakdownApi';
import CreateWorkBreakdownModal from '@/app/(admin)/project-management/work-breakdown/modals/CreateWorkBreakdownModal';
import { useWorkBreakdownTableConfig } from '@/app/(admin)/project-management/work-breakdown/hooks/useWorkBreakdownTableConfig';
import { showToast } from '@/utils/toast';

const WorkTypeDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();
    const workTypeId = params?.id;

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can: canWorkType } = useModulePermissions('work-type', [
        'view', 'update', 'delete', 'audit-view',
    ]);
    const { can: canWorkBreakdown } = useModulePermissions('work-breakdown');

    // ── URL Search & Pagination Params ─────────────────────────────────────────
    const page = searchParams.get('page') || '1';
    const pageSize = searchParams.get('page_size') || '10';
    const urlSearch = searchParams.get('search') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    // ── States & Modals ────────────────────────────────────────────────────────
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submittingBreakdown, setSubmittingBreakdown] = useState(false);
    const editModal = useModal();
    const createBreakdownModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!workTypeId) return;
        setPageLoading(true);
        try {
            const data = await workTypeApi.getById(workTypeId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load Work Type details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [workTypeId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    // ── Work Breakdown List Fetching ──────────────────────────────────────────
    const companyId = details?.company?.id;

    const {
        dataList: workBreakdowns,
        pagination: breakdownPagination,
        loading: breakdownLoading,
        fetchList: fetchWorkBreakdowns,
    } = useFetchList(workBreakdownApi.get, {
        companyId,
        page: Number(page),
        pageSize: Number(pageSize),
        filters: {
            work_type_id: workTypeId,
            work_type: workTypeId,
            search: urlSearch,
        },
        passAsObject: true,
        autoFetch: !pageLoading && !!companyId && !!workTypeId,
        errorMessage: 'Failed to fetch work breakdowns.',
    });

    // ── Record Actions for Work Breakdown Rows ───────────────────────────────
    const recordActions = useRecordActions({
        modelName: 'Work Breakdown',
        basePath: '/project-management/work-breakdown',
        selectedCompany: companyId,
        deleteApiFn: workBreakdownApi.delete,
        historyApiFn: workBreakdownApi.getHistory,
        modelHistoryApiFn: workBreakdownApi.getHistory,
        recordLabel: (row) => row?.name || 'Work Breakdown',
        onDeleteSuccess: () => {
            fetchWorkBreakdowns();
        },
    });

    const { columns: breakdownColumns, actions: breakdownTableActions } = useWorkBreakdownTableConfig({
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    const handleBack = () => {
        const defaultCompany = details?.company?.id || searchParams.get('company') || '';
        router.push(`/project-management/work-type?company=${defaultCompany}`);
    };

    const handleUpdateWorkType = async (payload) => {
        setSubmitting(true);
        try {
            await workTypeApi.update(workTypeId, payload);
            showToast('Work Type updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update Work Type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleCreateWorkBreakdown = async (payload) => {
        setSubmittingBreakdown(true);
        try {
            const res = await workBreakdownApi.create({
                ...payload,
                company: companyId,
                work_type: Number(workTypeId),
            });
            showToast('Work Breakdown created successfully.', 'success');
            createBreakdownModal.hide();
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(`/project-management/work-breakdown/${newId}?company=${companyId}`);
            } else {
                fetchWorkBreakdowns();
            }
        } catch (err) {
            showToast(err.message || 'Failed to create work breakdown.', 'danger');
        } finally {
            setSubmittingBreakdown(false);
        }
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Project Management"
                title="Work Type Details"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            />
        );
    }

    const headerActions = (
        <div className="d-flex align-items-center gap-2">
            {canWorkBreakdown.create && (
                <AppButton
                    variant="primary"
                    size="sm"
                    className="d-inline-flex align-items-center gap-1"
                    onClick={createBreakdownModal.show}
                >
                    <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                    <span>Create Work Breakdown</span>
                </AppButton>
            )}
            {canWorkBreakdown.auditViewModel && (
                <AppButton
                    variant="soft-secondary"
                    size="sm"
                    className="d-inline-flex align-items-center gap-1"
                    onClick={recordActions.modelHistoryModal.show}
                >
                    <IconifyIcon icon="solar:history-line-duotone" className="fs-16" />
                    <span>History</span>
                </AppButton>
            )}
        </div>
    );

    return (
        <PageAccessGuard featureName="work-type" requiredAction="view">
            <PageTitle title="Work Type Details" />

            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.work_type,
                }}
                can={canWorkType}
                api={workTypeApi}
                modelName="Work Type"
                setIsEditing={editModal.show}
                onBack={handleBack}
                showDelete={canWorkType?.delete}
                historyFetchData={() => workTypeApi.getHistory(workTypeId)}
            />

            <Row className="g-3">
                <Col xl={12}>
                    <Card className="h-100">
                        <CardHeader className="py-2 border-bottom">
                            <h6 className="mb-0">Work Type Specifications</h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            <Row className="gy-3 gx-3">
                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Work Type Name</span>
                                    <span className="text-dark fw-semibold fs-13">{details?.work_type || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Project</span>
                                    <div className="d-flex flex-column">
                                        <span className="text-dark fw-semibold fs-13">
                                            {details?.project?.project_name || details?.project_name || '—'}
                                        </span>
                                        {(details?.project?.project_code || details?.project_code) && (
                                            <small className="text-muted font-monospace fs-12">
                                                {details?.project?.project_code || details?.project_code}
                                            </small>
                                        )}
                                    </div>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Company</span>
                                    <span className="text-dark fw-semibold fs-13">{details?.company?.company_name || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Company Short Name</span>
                                    <span className="text-dark fw-semibold fs-13">{details?.company?.company_short_name || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Reference ID</span>
                                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.company?.reference_id || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Breakdowns Count</span>
                                    <span className="text-dark fw-semibold fs-13 font-monospace">{breakdownPagination?.totalRecords ?? details?.breakdowns?.length ?? 0}</span>
                                </Col>
                            </Row>
                        </CardBody>
                    </Card>
                </Col>

                {/* Associated Work Breakdowns Table */}
                <Col xl={12}>
                    <SmartTableSection
                        data={workBreakdowns}
                        columns={breakdownColumns}
                        actions={breakdownTableActions}
                        can={canWorkBreakdown}
                        title="Associated Work Breakdowns"
                        company={companyId || workTypeId}
                        searchPlaceholder="Search work breakdowns..."
                        pagination={breakdownPagination}
                        tableLoading={breakdownLoading}
                        searchText={searchText}
                        onSearchChange={setSearchText}
                        pageSize={Number(pageSize)}
                        onPageSizeChange={(size) => patchUrl({
                            page_size: String(size),
                            page: '1',
                        })}
                        onPageChange={(p) => patchUrl({ page: String(p) })}
                        onRowClick={recordActions.handleView}
                        headerActions={headerActions}
                        emptyText="No associated breakdowns found for this work type."
                    />
                </Col>
            </Row>

            {/* Modals */}
            <EditWorkTypeModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdateWorkType}
                workType={details}
                submitting={submitting}
            />

            <CreateWorkBreakdownModal
                show={createBreakdownModal.open}
                onHide={createBreakdownModal.hide}
                onSubmit={handleCreateWorkBreakdown}
                companies={details?.company ? [details.company] : []}
                preselectedCompany={companyId || ''}
                preselectedWorkType={workTypeId}
                disableWorkType={true}
                submitting={submittingBreakdown}
            />

            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
};

export default WorkTypeDetailsPage;
