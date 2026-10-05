'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useUrlFilter from '@/hooks/useUrlFilter';
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components, Modals, and Table Config
import { companyRelationshipApi, RELATIONSHIP_TYPES } from './utils/companyRelationshipApi';
import CompanyRelationshipFilters from './components/CompanyRelationshipFilters';
import { guideAnchor } from '@/guidance/anchor';
import CompanyRelationshipHierarchyTree from './components/CompanyRelationshipHierarchyTree';
import { useCompanyRelationshipTableConfig } from './hooks/useCompanyRelationshipTableConfig';
import CreateCompanyRelationshipModal from './modals/CreateCompanyRelationshipModal';
import EditCompanyRelationshipModal from './modals/EditCompanyRelationshipModal';

const FEATURE_NAME = 'company-relationship';

export default function CompanyRelationshipManagementPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
    ]);

    // 2. Global Company Filter
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() =>
        companyRelationshipApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
    );

    // 3. Static Utils Metadata (Relationship Types)
    const [utilsLoading, setUtilsLoading] = useState(true);
    const [typeChoices, setTypeChoices] = useState(RELATIONSHIP_TYPES);
    const [viewMode, setViewMode] = useState('table'); // 'table' | 'hierarchy'

    const loadUtils = useCallback(async () => {
        setUtilsLoading(true);
        try {
            const staticRes = await companyRelationshipApi.getUtils({ static: 'true' }).catch(() => ({}));
            if (staticRes?.relationship_types && Array.isArray(staticRes.relationship_types)) {
                setTypeChoices(staticRes.relationship_types.map(([val, lbl]) => ({ value: val, label: lbl })));
            }
        } catch (err) {
            console.error('[CompanyRelationshipPage] Failed to fetch utils:', err);
        } finally {
            setUtilsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUtils();
    }, [loadUtils]);

    // 4. URL Search, Filters & Pagination Parameters
    const pageNo = Number(searchParams.get('page')) || 1;
    const pageSize = Number(searchParams.get('page_size')) || 20;
    const urlSearch = searchParams.get('search') || '';
    const urlRelType = searchParams.get('relationship_type') || '';
    const urlIsActive = searchParams.get('is_active') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    const activeFilters = useMemo(() => {
        const filters = {};
        if (urlSearch) filters.search = urlSearch;
        if (urlRelType) filters.relationship_type = urlRelType;
        if (urlIsActive !== '') filters.is_active = urlIsActive;
        return filters;
    }, [urlSearch, urlRelType, urlIsActive]);

    // 5. Paginated List Fetching
    const {
        dataList: relationships,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchRelationships,
    } = useFetchList(companyRelationshipApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !initLoading,
        errorMessage: 'Failed to fetch company relationships.',
    });

    // 6. Modals & Actions Setup
    const createModal = useModal();
    const editModal = useModal();
    const [activeRecord, setActiveRecord] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const handleCreateRelationship = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyRelationshipApi.create(payload);
            showToast('Company relationship created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/business-company/company-relationship/${res.id}`);
            } else {
                fetchRelationships(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create company relationship.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateRelationship = async (id, payload) => {
        setSubmitting(true);
        try {
            await companyRelationshipApi.update(id, payload);
            showToast('Company relationship updated successfully.', 'success');
            editModal.hide();
            fetchRelationships(company, pageNo, pageSize, activeFilters);
        } catch (err) {
            showToast(err.message || 'Failed to update company relationship.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 7. Record Actions Orchestration (View, Audit History, Delete Confirmation, Model History)
    const recordActions = useRecordActions({
        modelName: 'Company Relationship',
        basePath: '/business-company/company-relationship',
        selectedCompany: company,
        deleteApiFn: companyRelationshipApi.delete,
        historyApiFn: companyRelationshipApi.getHistory,
        modelHistoryApiFn: companyRelationshipApi.getModelHistory,
        recordLabel: (row) => `${row?.from_company_name || 'Company'} → ${row?.to_company_name || 'Company'}`,
        onDeleteSuccess: () => {
            fetchRelationships(company, pageNo, pageSize, activeFilters);
        },
    });

    // 8. Table Configuration
    const { columns, actions } = useCompanyRelationshipTableConfig({
        can,
        onView: recordActions.handleView,
        onEdit: (row) => {
            setActiveRecord(row);
            editModal.show();
        },
        onDelete: recordActions.handleDelete,
        onHistory: recordActions.recordHistoryModal.show,
    });

    const handleFilterChange = (key, value) => {
        patchUrl({ [key]: value || undefined, page: '1' });
    };

    const handleResetFilters = () => {
        patchUrl({ relationship_type: undefined, is_active: undefined, page: '1' });
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading || utilsLoading}
                subName="Business & Company"
                title="Company Relationships Management"
            >
                <PageTitle title="Company Relationships Management" />

                <Row>
                    <Col xl={12}>
                        <CompanyRelationshipFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            filters={activeFilters}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleResetFilters}
                            typeOptions={typeChoices}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={utilsLoading || initLoading}
                            viewMode={viewMode}
                            onViewModeChange={setViewMode}
                        />

                        {viewMode === 'table' ? (
                            <SmartTableSection
                                guideId="company-relationship.list"
                                title="Inter-Company Relationships"
                                titleIcon="solar:link-bold-duotone"
                                data={relationships}
                                columns={columns}
                                actions={actions}
                                can={can}
                                searchPlaceholder="Search by company name, relationship type, or terms..."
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
                                company={company}
                                onRowClick={recordActions.handleView}
                                rowClassName="entity-list-row cursor-pointer"
                                emptyText="No company relationships found."
                            />
                        ) : (
                            <div {...guideAnchor('company-relationship.tree')}>
                                <CompanyRelationshipHierarchyTree
                                    companyId={company}
                                    companies={companies}
                                    onSelectCompany={handleCompanyChange}
                                />
                            </div>
                        )}
                    </Col>
                </Row>

                {/* Modals */}
                <CreateCompanyRelationshipModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateRelationship}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                <EditCompanyRelationshipModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleUpdateRelationship}
                    record={activeRecord}
                    submitting={submitting}
                />

                {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}