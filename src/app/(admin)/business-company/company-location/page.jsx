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
import { companyLocationApi } from './utils/companyLocationApi';
import CompanyLocationFilters from './components/CompanyLocationFilters';
import { useCompanyLocationTableConfig } from './hooks/useCompanyLocationTableConfig';
import CreateCompanyLocationModal from './modals/CreateCompanyLocationModal';

const FEATURE_NAME = 'company-location';

export default function CompanyLocationManagementPage() {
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
        companyLocationApi.getUtils({ static: 'true' }).then((r) => r.companies || [])
    );

    // 3. Static Utils Metadata (Location Types)
    const [utilsLoading, setUtilsLoading] = useState(true);
    const [utilsData, setUtilsData] = useState({
        locationTypes: [],
    });

    const loadUtils = useCallback(async () => {
        setUtilsLoading(true);
        try {
            const staticRes = await companyLocationApi.getUtils({ static: 'true' }).catch(() => ({}));
            const locationTypes = Object.entries(staticRes?.location_type || {}).map(([val, lbl]) => ({
                value: val,
                label: lbl,
            }));
            setUtilsData({ locationTypes });
        } catch (err) {
            console.error('[CompanyLocationPage] Failed to fetch utils:', err);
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
    const urlLocationType = searchParams.get('location_type') || '';
    const urlIsActive = searchParams.get('is_active') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    const activeFilters = useMemo(() => {
        const filters = {};
        if (urlSearch) filters.search = urlSearch;
        if (urlLocationType) filters.location_type = urlLocationType;
        if (urlIsActive !== '') filters.is_active = urlIsActive;
        return filters;
    }, [urlSearch, urlLocationType, urlIsActive]);

    // 5. Paginated List Fetching
    const {
        dataList: locations,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchLocations,
    } = useFetchList(companyLocationApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: Boolean(company) && !initLoading,
        errorMessage: 'Failed to fetch company locations.',
    });

    // 6. Modals & Actions Setup
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const handleCreateLocation = async (payload) => {
        setSubmitting(true);
        try {
            const res = await companyLocationApi.create(payload);
            showToast('Company location created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/business-company/company-location/${res.id}`);
            } else {
                fetchLocations(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create company location.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 7. Record Actions Orchestration (View, Audit History, Delete Confirmation, Model History)
    const recordActions = useRecordActions({
        modelName: 'Company Location',
        basePath: '/business-company/company-location',
        selectedCompany: company,
        deleteApiFn: companyLocationApi.delete,
        historyApiFn: companyLocationApi.getHistory,
        modelHistoryApiFn: companyLocationApi.getModelHistory,
        recordLabel: (row) => row?.name || 'Company Location',
        onDeleteSuccess: () => {
            fetchLocations(company, pageNo, pageSize, activeFilters);
        },
    });

    // 8. Table Configuration (View & Audit History actions only)
    const { columns, actions } = useCompanyLocationTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    const handleFilterChange = (key, value) => {
        patchUrl({ [key]: value || undefined, page: '1' });
    };

    const handleResetFilters = () => {
        patchUrl({ location_type: undefined, is_active: undefined, page: '1' });
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading || utilsLoading}
                subName="Business & Company"
                title="Company Location Management"
            >
                <PageTitle title="Company Location Management" />

                <Row>
                    <Col xl={12}>
                        <CompanyLocationFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            filters={activeFilters}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleResetFilters}
                            locationTypeOptions={utilsData.locationTypes}
                            canCreate={can.create}
                            onCreateClick={createModal.show}
                            canAuditViewModel={can.auditViewModel}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={utilsLoading || initLoading}
                        />

                        <SmartTableSection
                            title="Company Locations"
                            titleIcon="solar:map-point-wave-bold-duotone"
                            data={locations}
                            columns={columns}
                            actions={actions}
                            can={can}
                            searchPlaceholder="Search by name, location code, short name, location type, city, country..."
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
                            emptyText="No company locations found."
                        />
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateCompanyLocationModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateLocation}
                    companies={companies}
                    preselectedCompany={company}
                    locationTypeOptions={utilsData.locationTypes}
                    submitting={submitting}
                />

                {/* Global Action Modals (Delete Confirm / Record History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}