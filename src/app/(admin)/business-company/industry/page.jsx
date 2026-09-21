'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useUrlFilter from '@/hooks/useUrlFilter';
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components, Modals, and Table Config
import { industryApi } from './utils/industryApi';
import IndustryFilters from './components/IndustryFilters';
import { useIndustryTableConfig } from './hooks/useIndustryTableConfig';
import CreateIndustryModal from './modals/CreateIndustryModal';
import EditIndustryModal from './modals/EditIndustryModal';

const FEATURE_NAME = 'industry';

export default function IndustryManagementPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
    ]);

    // 2. Utils Metadata Fetching
    const [utilsLoading, setUtilsLoading] = useState(true);
    const [utilsData, setUtilsData] = useState(null);

    const loadUtils = useCallback(async () => {
        setUtilsLoading(true);
        try {
            const data = await industryApi.getUtils({ static: 'true' });
            setUtilsData(data);
        } catch (err) {
            console.error('[IndustryPage] Failed to fetch utils:', err);
        } finally {
            setUtilsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUtils();
    }, [loadUtils]);

    const industryTypeMap = useMemo(() => utilsData?.industry_type || {}, [utilsData]);

    const industryTypeOptions = useMemo(() => {
        if (!utilsData?.industry_type) return [];
        return Object.entries(utilsData.industry_type).map(([value, label]) => ({
            value,
            label,
        }));
    }, [utilsData]);

    // 3. URL Search, Filters & Pagination Parameters
    const pageNo = Number(searchParams.get('page')) || 1;
    const pageSize = Number(searchParams.get('page_size')) || 20;
    const urlSearch = searchParams.get('search') || '';
    const urlIndustryType = searchParams.get('industry_type') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    const activeFilters = useMemo(() => {
        const filters = {};
        if (urlSearch) filters.search = urlSearch;
        if (urlIndustryType) filters.industry_type = urlIndustryType;
        return filters;
    }, [urlSearch, urlIndustryType]);

    // 4. Paginated List Fetching
    const {
        dataList: industries,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchIndustries,
    } = useFetchList(industryApi.get, {
        companyId: 'global',
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !utilsLoading,
        errorMessage: 'Failed to fetch industries.',
    });

    // 5. Modals & Action Setup
    const createModal = useModal();
    const editModal = useModal();
    const [editingRecord, setEditingRecord] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const handleCreateIndustry = async (payload) => {
        setSubmitting(true);
        try {
            const res = await industryApi.create(payload);
            showToast('Industry created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/business-company/industry/${res.id}`);
            } else {
                fetchIndustries('global', pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create industry.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateIndustry = async (id, payload) => {
        setSubmitting(true);
        try {
            await industryApi.update(id, payload);
            showToast('Industry updated successfully.', 'success');
            editModal.hide();
            setEditingRecord(null);
            fetchIndustries('global', pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to update industry.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 6. Record Actions (View, Delete, Record History, Model History)
    const recordActions = useRecordActions({
        modelName: 'Industry',
        basePath: '/business-company/industry',
        deleteApiFn: industryApi.delete,
        historyApiFn: industryApi.getHistory,
        modelHistoryApiFn: industryApi.getModelHistory,
        recordLabel: (row) => row?.name || 'Industry',
        onDeleteSuccess: () => {
            fetchIndustries('global', pageNo, pageSize, activeFilters);
        },
    });

    const handleEditClick = (row) => {
        setEditingRecord(row);
        editModal.show();
    };

    // 7. Table Configuration
    const { columns, actions } = useIndustryTableConfig({
        can,
        industryTypeMap,
        onView: recordActions.handleView,
        onEdit: handleEditClick,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    });

    const handleFilterChange = (key, value) => {
        patchUrl({ [key]: value || undefined, page: '1' });
    };

    const handleResetFilters = () => {
        patchUrl({ industry_type: undefined, page: '1' });
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || utilsLoading}
                subName="Business & Company"
                title="Industry Management"
            >
                <PageTitle title="Industry Management" />

                <Row>
                    <Col xl={12}>
                        <IndustryFilters
                            filters={activeFilters}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleResetFilters}
                            industryTypeOptions={industryTypeOptions}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={utilsLoading}
                        />

                        <SmartTableSection
                            title="Industry List"
                            titleIcon="solar:buildings-2-broken"
                            data={industries}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by industry name, description..."
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) =>
                                patchUrl({
                                    page_size: String(size),
                                    page: '1',
                                })
                            }
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            onRowClick={recordActions.handleView}
                            rowClassName="entity-list-row cursor-pointer"
                            emptyText="No industries found."
                        />
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateIndustryModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateIndustry}
                    industryTypeOptions={industryTypeOptions}
                    submitting={submitting}
                />

                {/* Edit Modal */}
                <EditIndustryModal
                    show={editModal.open}
                    onHide={() => {
                        editModal.hide();
                        setEditingRecord(null);
                    }}
                    onSubmit={handleUpdateIndustry}
                    record={editingRecord}
                    industryTypeOptions={industryTypeOptions}
                    submitting={submitting}
                />

                {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}