'use client';

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Global Hooks
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useModulePermissions from '@/hooks/useModulePermissions';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useUrlFilter from '@/hooks/useUrlFilter';

// Feature Components & Modals
import SignatoryBreadcrumbNav from './components/SignatoryBreadcrumbNav';
import CompanyCardGrid from './components/CompanyCardGrid';
import LocationCardGrid from './components/LocationCardGrid';
import PolicyCardGrid from './components/PolicyCardGrid';
import SignatoryLayerFilters from './components/SignatoryLayerFilters';
import CreateSignatoryLayerModal from './modals/CreateSignatoryLayerModal';
import { signatoryLayerApi } from './utils/signatoryLayerApi';
import { useSignatoryLayerTableConfig } from './hooks/useSignatoryLayerTableConfig';

const extractList = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (data.results && Array.isArray(data.results)) return data.results;
    if (typeof data === 'object') {
        return Object.entries(data).map(([k, v]) => ({
            id: k,
            name: typeof v === 'string' ? v : v?.name || v?.leave_type || k,
        }));
    }
    return [];
};

const SignatoryLayersPage = () => {
    const FEATURE_NAME = 'leave-signatory-layers';
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // 1. RBAC Permissions
    const customActions = useMemo(
        () => ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
        []
    );
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, customActions);

    // 2. Parse Active Drill-Down State from URL
    const companyId = searchParams.get('company_id') || searchParams.get('company') || '';
    const locationId = searchParams.get('location_id') || '';
    const policyId = searchParams.get('policy_id') || '';
    const departmentId = searchParams.get('department_id') || '';
    const searchText = searchParams.get('search') || '';
    const pageNo = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('page_size') || '20', 10);

    // Determine current level in hierarchy (1: Company, 2: Location, 3: Leave Policy, 4: Table)
    const currentStep = useMemo(() => {
        if (companyId && locationId && policyId) return 4;
        if (companyId && locationId) return 3;
        if (companyId) return 2;
        return 1;
    }, [companyId, locationId, policyId]);

    // 3. State for Lists & Dropdowns
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [policies, setPolicies] = useState([]);
    const [departments, setDepartments] = useState([]);

    // Loading states
    const [companiesLoading, setCompaniesLoading] = useState(true);
    const [locationsLoading, setLocationsLoading] = useState(false);
    const [policiesLoading, setPoliciesLoading] = useState(false);
    const [departmentsLoading, setDepartmentsLoading] = useState(false);
    const [apiError, setApiError] = useState(null);

    // 4. Initial Fetch: Companies (Step 1)
    const fetchCompanies = useCallback(async () => {
        setCompaniesLoading(true);
        try {
            const res = await signatoryLayerApi.getUtils({ static: 'true' });
            const list = extractList(res?.companies);
            setCompanies(list);
        } catch (err) {
            console.error('Failed to load companies:', err);
            setApiError(err.message || 'Failed to load companies');
        } finally {
            setCompaniesLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCompanies();
    }, [fetchCompanies]);

    // 5. Fetch Locations for selected company (Step 2)
    const fetchLocations = useCallback(async (cId) => {
        if (!cId) {
            setLocations([]);
            return;
        }
        setLocationsLoading(true);
        try {
            const res = await signatoryLayerApi.getUtils({ company_id: cId, location: 'true' });
            const list = extractList(res?.locations || res?.location);
            setLocations(list);
        } catch (err) {
            console.error('Failed to load locations:', err);
        } finally {
            setLocationsLoading(false);
        }
    }, []);

    // 6. Fetch Policies for selected company (Step 3)
    const fetchPolicies = useCallback(async (cId) => {
        if (!cId) {
            setPolicies([]);
            return;
        }
        setPoliciesLoading(true);
        try {
            const res = await signatoryLayerApi.getUtils({ company_id: cId, leave: 'true' });
            const list = extractList(res?.leave || res?.leaves || res?.leave_policies);
            setPolicies(list);
        } catch (err) {
            console.error('Failed to load leave policies:', err);
        } finally {
            setPoliciesLoading(false);
        }
    }, []);

    // 7. Fetch Departments for selected company & location (Step 4)
    const fetchDepartments = useCallback(async (cId, lId) => {
        if (!cId) {
            setDepartments([]);
            return;
        }
        setDepartmentsLoading(true);
        try {
            const params = { company_id: cId, department: 'true' };
            if (lId) params.location_id = lId;
            const res = await signatoryLayerApi.getUtils(params);
            const list = extractList(res?.departments || res?.department);
            setDepartments(list);
        } catch (err) {
            console.error('Failed to load departments:', err);
        } finally {
            setDepartmentsLoading(false);
        }
    }, []);

    // Trigger reactive data loads when dependencies change
    useEffect(() => {
        if (companyId) {
            fetchLocations(companyId);
            fetchPolicies(companyId);
        } else {
            setLocations([]);
            setPolicies([]);
            setDepartments([]);
        }
    }, [companyId, fetchLocations, fetchPolicies]);

    useEffect(() => {
        if (companyId && locationId) {
            fetchDepartments(companyId, locationId);
        } else {
            setDepartments([]);
        }
    }, [companyId, locationId, fetchDepartments]);

    // 8. Resolve Display Names for Breadcrumbs and Context Cards
    const companyObj = useMemo(
        () => companies.find((c) => String(c.id) === String(companyId)),
        [companies, companyId]
    );
    const companyName = companyObj?.name || (companyId ? `Company #${companyId}` : '');

    const locationObj = useMemo(
        () => locations.find((l) => String(l.id) === String(locationId)),
        [locations, locationId]
    );
    const locationName =
        locationObj?.name || (locationId ? `Location #${locationId}` : '');

    const policyObj = useMemo(
        () => policies.find((p) => String(p.id) === String(policyId)),
        [policies, policyId]
    );
    const policyName =
        policyObj?.leave_type || policyObj?.name || (policyId ? `Policy #${policyId}` : '');

    // 9. Step Navigation Handlers
    const handleSelectCompany = (newCompId) => {
        patchUrl({
            company_id: newCompId,
            location_id: '',
            policy_id: '',
            department_id: '',
            search: '',
            page: '1',
        }, ['company', 'location_id', 'policy_id', 'department_id', 'search', 'page']);
    };

    const handleSelectLocation = (newLocId) => {
        patchUrl({
            company_id: companyId,
            location_id: newLocId,
            policy_id: '',
            department_id: '',
            search: '',
            page: '1',
        }, ['policy_id', 'department_id', 'search', 'page']);
    };

    const handleSelectPolicy = (newPolId) => {
        patchUrl({
            company_id: companyId,
            location_id: locationId,
            policy_id: newPolId,
            department_id: '',
            search: '',
            page: '1',
        }, ['department_id', 'search', 'page']);
    };

    const handleStepSelect = (targetStep) => {
        if (targetStep === 1) {
            patchUrl({}, ['company_id', 'company', 'location_id', 'policy_id', 'department_id', 'search', 'page', 'page_size']);
        } else if (targetStep === 2) {
            patchUrl({
                company_id: companyId,
            }, ['location_id', 'policy_id', 'department_id', 'search', 'page']);
        } else if (targetStep === 3) {
            patchUrl({
                company_id: companyId,
                location_id: locationId,
            }, ['policy_id', 'department_id', 'search', 'page']);
        }
    };

    const handleBack = () => {
        if (currentStep === 4) handleStepSelect(3);
        else if (currentStep === 3) handleStepSelect(2);
        else if (currentStep === 2) handleStepSelect(1);
    };

    // 10. Table Filters for Step 4
    const departmentDropdownOptions = useMemo(() => {
        return departments.map((d) => ({
            value: String(d.id),
            label: d.department_code ? `${d.name} (${d.department_code})` : d.name,
        }));
    }, [departments]);

    const tableFilterFields = useMemo(() => [
        {
            queryParamKey: 'department_id',
            label: 'Department',
            value: departmentId,
            options: departmentDropdownOptions,
            disabled: departmentsLoading,
            placeholder: 'All Departments',
        },
    ], [departmentId, departmentDropdownOptions, departmentsLoading]);

    const appliedTableFilters = useMemo(() => {
        const list = [];
        if (departmentId) {
            const matchedDept = departmentDropdownOptions.find((d) => d.value === String(departmentId));
            list.push({
                key: 'department_id',
                label: 'Department',
                value: matchedDept?.label || `Dept #${departmentId}`,
            });
        }
        return list;
    }, [departmentId, departmentDropdownOptions]);

    const handleTableFilterChange = (key, val) => {
        patchUrl({
            [key]: val,
            page: '1',
        });
    };

    const handleResetTableFilters = () => {
        patchUrl({}, ['department_id', 'search', 'page']);
    };

    // 11. Fetch Signatory Layers for Step 4 Table
    const tableActiveFilters = useMemo(() => {
        const filters = {};
        if (locationId) filters.location_id = locationId;
        if (policyId) filters.policy_id = policyId;
        if (departmentId) filters.department_id = departmentId;
        return filters;
    }, [locationId, policyId, departmentId]);

    const {
        dataList: layersList,
        pagination,
        loading: tableLoading,
        fetchList: fetchLayers,
    } = useFetchList(signatoryLayerApi.get, {
        companyId: companyId,
        page: pageNo,
        pageSize: pageSize,
        filters: tableActiveFilters,
        passAsObject: true,
        autoFetch: currentStep === 4 && Boolean(companyId && locationId && policyId),
        errorMessage: 'Failed to fetch signatory layers.',
    });

    // Re-fetch when step 4 is active and filters/page change
    useEffect(() => {
        if (currentStep === 4 && companyId && locationId && policyId) {
            fetchLayers();
        }
    }, [currentStep, companyId, locationId, policyId, departmentId, searchText, pageNo, pageSize, fetchLayers]);

    // 12. Record Actions Orchestration
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Signatory Layer',
        basePath: '/leave-management/signatory-layers',
        selectedCompany: companyId,
        urlCompanyKey: 'company_id',
        deleteApiFn: signatoryLayerApi.delete,
        historyApiFn: signatoryLayerApi.getHistory,
        modelHistoryApiFn: () => signatoryLayerApi.getHistory(null),
        recordLabel: (row) =>
            row?.company_leave_policy?.leave_type
                ? `Layer ${row.signatory_layer} (${row.company_leave_policy.leave_type})`
                : `Layer ${row?.signatory_layer || row?.id}`,
        onDeleteSuccess: () => {
            fetchLayers();
        },
    });

    const { columns, actions } = useSignatoryLayerTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const res = await signatoryLayerApi.create(payload);
            showToast('Signatory layer created successfully.', 'success');
            createModal.hide();
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(
                    `/leave-management/signatory-layers/${newId}?company_id=${companyId}&location_id=${locationId}&policy_id=${policyId}`
                );
            } else {
                fetchLayers();
            }
        } catch (err) {
            showToast(err.message || 'Failed to create signatory layer.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companiesLoading}
                subName="Leave Management"
                title="Signatory Layers"
            >
                <PageTitle title="Signatory Layers" />

                {/* Progressive Breadcrumb Navigation Bar */}
                <SignatoryBreadcrumbNav
                    currentStep={currentStep}
                    companyName={companyName}
                    locationName={locationName}
                    policyName={policyName}
                    onStepSelect={handleStepSelect}
                    onBack={handleBack}
                />

                <Row>
                    <Col xl={12}>
                        {/* STEP 1: Company Cards Grid */}
                        {currentStep === 1 && (
                            <CompanyCardGrid
                                companies={companies}
                                selectedCompanyId={companyId}
                                onSelectCompany={handleSelectCompany}
                                loading={companiesLoading}
                            />
                        )}

                        {/* STEP 2: Location Cards Grid */}
                        {currentStep === 2 && (
                            <LocationCardGrid
                                locations={locations}
                                selectedLocationId={locationId}
                                onSelectLocation={handleSelectLocation}
                                companyName={companyName}
                                loading={locationsLoading}
                            />
                        )}

                        {/* STEP 3: Leave Policy Cards Grid */}
                        {currentStep === 3 && (
                            <PolicyCardGrid
                                policies={policies}
                                selectedPolicyId={policyId}
                                onSelectPolicy={handleSelectPolicy}
                                companyName={companyName}
                                locationName={locationName}
                                loading={policiesLoading}
                            />
                        )}

                        {/* STEP 4: Signatory Layers Table View */}
                        {currentStep === 4 && (
                            <>
                                <SignatoryLayerFilters
                                    companyName={companyName}
                                    locationName={locationName}
                                    policyName={policyName}
                                    fields={tableFilterFields}
                                    onFilterChange={handleTableFilterChange}
                                    onResetFilters={handleResetTableFilters}
                                    activeFilterCount={appliedTableFilters.length + (searchText ? 1 : 0)}
                                    appliedFilters={appliedTableFilters}
                                    canCreate={can.create}
                                    canAuditViewModel={can.auditViewModel}
                                    onCreateClick={createModal.show}
                                    onOpenHistory={recordActions.modelHistoryModal.show}
                                    utilsLoading={departmentsLoading || tableLoading}
                                    onChangeStep={handleStepSelect}
                                />

                                <SmartTableSection
                                    data={layersList}
                                    columns={columns}
                                    actions={actions}
                                    can={can}
                                    pagination={pagination}
                                    tableLoading={tableLoading}
                                    searchText={searchText}
                                    onSearchChange={(val) => patchUrl({ search: val, page: '1' })}
                                    searchPlaceholder="Search by department name, signatory name, signatory ID..."
                                    pageSize={pageSize}
                                    onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                                    onPageChange={(p) => patchUrl({ page: String(p) })}
                                    company={companyId}
                                    isNavigation={true}
                                    onRowClick={recordActions.handleView}
                                    title={`${policyName || 'Leave Policy'} Signatory Layers`}
                                    titleIcon="solar:layers-minimalistic-broken"
                                    className="mt-3"
                                    emptyText={`No signatory layers found for ${policyName || 'this policy'} at ${locationName || 'this location'}.`}
                                    selectCompanyText="Select a company, location, and policy to view signatory layers."
                                />
                            </>
                        )}
                    </Col>
                </Row>

                {/* Create Signatory Layer Modal */}
                <CreateSignatoryLayerModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={companyId}
                    preselectedLocation={locationId}
                    preselectedPolicy={policyId}
                    submitting={submitting}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SignatoryLayersPage;
