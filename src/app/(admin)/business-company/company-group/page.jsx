'use client';

import { useEffect, useMemo, useState } from 'react';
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

import FilterActionButtons from '@/components/ui/FilterActionButtons';

// Module-Specific API, Components, Modals, and Table Config
import { companyGroupApi } from './utils/companyGroupApi';
import { useCompanyGroupTableConfig } from './hooks/useCompanyGroupTableConfig';
import CreateCompanyGroupModal from './modals/CreateCompanyGroupModal';
import EditCompanyGroupModal from './modals/EditCompanyGroupModal';

const FEATURE_NAME = 'company-group';

export default function CompanyGroupManagementPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
    ]);

    // 2. URL Search & Pagination Parameters
    const pageNo = Number(searchParams.get('page')) || 1;
    const pageSize = Number(searchParams.get('page_size')) || 20;
    const urlSearch = searchParams.get('search') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    const activeFilters = useMemo(() => {
        const filters = {};
        if (urlSearch) filters.search = urlSearch;
        return filters;
    }, [urlSearch]);

    // 4. Paginated List Fetching
    const {
        dataList: companyGroups,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchCompanyGroups,
    } = useFetchList(companyGroupApi.get, {
        companyId: 'global',
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: true,
        errorMessage: 'Failed to fetch company groups.',
    });

    // 5. Modals & Action Setup
    const createModal = useModal();
    const editModal = useModal();
    const [editingRecord, setEditingRecord] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const handleCreateCompanyGroup = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyGroupApi.create(payload);
            showToast('Company group created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/business-company/company-group/${res.id}`);
            } else {
                fetchCompanyGroups('global', pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create company group.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateCompanyGroup = async (id, payload) => {
        setSubmitting(true);
        try {
            await companyGroupApi.update(id, payload);
            showToast('Company group updated successfully.', 'success');
            editModal.hide();
            setEditingRecord(null);
            fetchCompanyGroups('global', pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to update company group.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 6. Record Actions (View Navigation, Delete, Record History, Model History)
    const recordActions = useRecordActions({
        modelName: 'Company Group',
        basePath: '/business-company/company-group',
        deleteApiFn: companyGroupApi.delete,
        historyApiFn: companyGroupApi.getHistory,
        modelHistoryApiFn: companyGroupApi.getModelHistory,
        recordLabel: (row) => row?.name || 'Company Group',
        onDeleteSuccess: () => {
            fetchCompanyGroups('global', pageNo, pageSize, activeFilters);
        },
    });

    const handleEditClick = (row) => {
        setEditingRecord(row);
        editModal.show();
    };

    // 7. Table Configuration
    const { columns, actions } = useCompanyGroupTableConfig({
        can,
        onView: recordActions.handleView,
        onEdit: handleEditClick,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading}
                subName="Business & Company"
                title="Company Groups"
            >
                <PageTitle title="Company Groups" />

                {/* Filter Action Buttons Row */}
                <Row className="mb-2">
                    <Col xs={12}>
                        <FilterActionButtons
                            showCreate={can.create}
                            onCreate={createModal.show}
                            createLabel="Create Company Group"
                            showHistory={can.auditViewModel}
                            onHistory={recordActions.modelHistoryModal.show}
                        />
                    </Col>
                </Row>

                <Row>
                    <Col xl={12}>
                        <SmartTableSection
                            title="Company Group List"
                            titleIcon="solar:buildings-3-broken"
                            data={companyGroups}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by group name, city, website..."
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
                            emptyText="No company groups found."
                        />
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateCompanyGroupModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateCompanyGroup}
                    submitting={submitting}
                />

                {/* Edit Modal */}
                <EditCompanyGroupModal
                    show={editModal.open}
                    onHide={() => {
                        editModal.hide();
                        setEditingRecord(null);
                    }}
                    onSubmit={handleUpdateCompanyGroup}
                    record={editingRecord}
                    submitting={submitting}
                />

                {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}