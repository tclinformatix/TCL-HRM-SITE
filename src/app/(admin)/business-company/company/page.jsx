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
import { companyApi } from './utils/companyApi';
import CompanyFilters from './components/CompanyFilters';
import { useCompanyTableConfig } from './hooks/useCompanyTableConfig';
import CreateCompanyModal from './modals/CreateCompanyModal';

const FEATURE_NAME = 'company';

export default function CompanyManagementPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
    ]);

    // 2. Utils Metadata Fetching
    const [utilsLoading, setUtilsLoading] = useState(true);
    const [utilsData, setUtilsData] = useState({
        companyTypes: [],
        statuses: [],
        companyGroups: [],
        industries: [],
    });

    const loadUtils = useCallback(async () => {
        setUtilsLoading(true);
        try {
            const [staticRes, groupsRes, indRes] = await Promise.all([
                companyApi.getUtils({ static: 'true' }).catch(() => ({})),
                companyApi.getUtils({ company_group: 'true' }).catch(() => ({})),
                companyApi.getUtils({ industry: 'true' }).catch(() => ({})),
            ]);

            const companyTypes = Object.entries(staticRes?.company_type || {}).map(([val, lbl]) => ({
                value: val,
                label: lbl,
            }));

            const statuses = Object.entries(staticRes?.status || {}).map(([val, lbl]) => ({
                value: val,
                label: lbl,
            }));

            const companyGroups = (groupsRes?.company_group?.results || []).map((grp) => ({
                value: grp.id,
                label: grp.name,
            }));

            const industries = (indRes?.industry?.results || []).map((ind) => ({
                value: ind.id,
                label: ind.name,
            }));

            setUtilsData({
                companyTypes,
                statuses,
                companyGroups,
                industries,
            });
        } catch (err) {
            console.error('[CompanyPage] Failed to fetch utils:', err);
        } finally {
            setUtilsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUtils();
    }, [loadUtils]);

    // 3. URL Search, Filters & Pagination Parameters
    const pageNo = Number(searchParams.get('page')) || 1;
    const pageSize = Number(searchParams.get('page_size')) || 20;
    const urlSearch = searchParams.get('search') || '';
    const urlCompanyType = searchParams.get('company_type') || '';
    const urlStatus = searchParams.get('status') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    const activeFilters = useMemo(() => {
        const filters = {};
        if (urlSearch) filters.search = urlSearch;
        if (urlCompanyType) filters.company_type = urlCompanyType;
        if (urlStatus) filters.status = urlStatus;
        return filters;
    }, [urlSearch, urlCompanyType, urlStatus]);

    // 4. Paginated List Fetching
    const {
        dataList: companies,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchCompanies,
    } = useFetchList(companyApi.get, {
        companyId: 'global',
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !utilsLoading,
        errorMessage: 'Failed to fetch companies.',
    });

    // 5. Modals & Action Setup
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const handleCreateCompany = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyApi.create(payload);
            showToast('Company created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/business-company/company/${res.id}`);
            } else {
                fetchCompanies('global', pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create company.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 6. Record Actions (View Navigation, Delete, Record History, Model History)
    const recordActions = useRecordActions({
        modelName: 'Company',
        basePath: '/business-company/company',
        deleteApiFn: companyApi.delete,
        historyApiFn: companyApi.getHistory,
        modelHistoryApiFn: companyApi.getModelHistory,
        recordLabel: (row) => row?.name || 'Company',
        onDeleteSuccess: () => {
            fetchCompanies('global', pageNo, pageSize, activeFilters);
        },
    });

    // 7. Table Configuration
    const { columns, actions } = useCompanyTableConfig({
        can,
        onView: recordActions.handleView,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    });

    const handleFilterChange = (key, value) => {
        patchUrl({ [key]: value || undefined, page: '1' });
    };

    const handleResetFilters = () => {
        patchUrl({ company_type: undefined, status: undefined, page: '1' });
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || utilsLoading}
                subName="Business & Company"
                title="Company Management"
            >
                <PageTitle title="Company Management" />

                <Row>
                    <Col xl={12}>
                        <CompanyFilters
                            filters={activeFilters}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleResetFilters}
                            companyTypeOptions={utilsData.companyTypes}
                            statusOptions={utilsData.statuses}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={utilsLoading}
                        />

                        <SmartTableSection
                            title="Company List"
                            titleIcon="solar:buildings-2-broken"
                            data={companies}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by name, short name, company type, city, country, status..."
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
                            emptyText="No companies found."
                        />
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateCompanyModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateCompany}
                    companyTypeOptions={utilsData.companyTypes}
                    statusOptions={utilsData.statuses}
                    companyGroupOptions={utilsData.companyGroups}
                    industryOptions={utilsData.industries}
                    submitting={submitting}
                />

                {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}