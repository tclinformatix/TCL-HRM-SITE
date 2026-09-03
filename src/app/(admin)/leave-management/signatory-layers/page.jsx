'use client';

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';
import { EMPTY_PAGINATION } from '@/utils/pagination';

// Global Hooks
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useUrlFilter from '@/hooks/useUrlFilter';
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';

// Feature Components & Modals
import SignatoryBreadcrumbNav from './components/SignatoryBreadcrumbNav';
import LeaveTypeLayersAccordion from './components/LeaveTypeLayersAccordion';
import CreateSignatoryLayerModal from './modals/CreateSignatoryLayerModal';
import EditSignatoryLayerModal from './modals/EditSignatoryLayerModal';
import BulkCreateSignatoryLayersModal from './modals/BulkCreateSignatoryLayersModal';
import SignatoryListModal from './modals/SignatoryListModal';
import { signatoryLayerApi } from './utils/signatoryLayerApi';
import {
    useCompanyTableConfig,
    useLocationTableConfig,
} from './hooks/useSignatoryLayerTableConfig';

const extractList = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (data.results && Array.isArray(data.results)) return data.results;
    if (data.data && Array.isArray(data.data)) return data.data;
    return [];
};

const extractPagination = (data, pageNum = 1) => {
    if (data && ('count' in data || 'total_pages' in data || 'current_page' in data)) {
        return {
            currentPage: data.current_page ?? pageNum,
            totalPage: data.total_pages ?? 1,
            previousPage: data.previous,
            nextPage: data.next,
            totalRecords: data.count ?? 0,
        };
    }
    return EMPTY_PAGINATION;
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

    // 2. Active Drill-Down State from URL
    const tabParam = searchParams.get('tab') || '';
    const companyId = searchParams.get('company_id') || searchParams.get('company') || '';
    const locationId = searchParams.get('location_id') || '';
    const departmentId = searchParams.get('department_id') || '';
    const urlSearch = searchParams.get('search') || '';
    const pageNo = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('page_size') || '20', 10);

    const [searchText, setSearchText] = useState(urlSearch);

    // Sync searchText when URL search changes externally (e.g. step change or navigation)
    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    // Debounce syncing searchText to URL query parameters
    useDebounceSearchSync(searchText, patchUrl, { delay: 400 });

    // Resolved names for Breadcrumb and Headers
    const [resolvedCompanyName, setResolvedCompanyName] = useState('');
    const [resolvedLocationName, setResolvedLocationName] = useState('');

    // Auto-resolve names from API when IDs are present
    useEffect(() => {
        if (!companyId) {
            setResolvedCompanyName('');
            setResolvedLocationName('');
            return;
        }
        let isMounted = true;
        const resolveNames = async () => {
            try {
                const res = await signatoryLayerApi.getUtils({
                    company_id: companyId,
                    company: 'true',
                    location: 'true',
                });
                if (!isMounted) return;
                const companies = extractList(res?.companies || res?.company);
                const matchedComp = companies.find((c) => String(c.id) === String(companyId));
                if (matchedComp?.name) {
                    setResolvedCompanyName(matchedComp.name);
                }
                if (locationId) {
                    const locations = extractList(res?.locations || res?.location);
                    const matchedLoc = locations.find((l) => String(l.id) === String(locationId));
                    if (matchedLoc?.name) {
                        setResolvedLocationName(matchedLoc.name);
                    }
                }
            } catch (err) {
                console.error('Failed to resolve company or location names:', err);
            }
        };
        resolveNames();
        return () => {
            isMounted = false;
        };
    }, [companyId, locationId]);

    // Determine current level in hierarchy (1: Company, 2: Location, 3: Signatory Layers by Leave Types)
    const currentStep = useMemo(() => {
        if (tabParam === 'signatory_layers' || tabParam === 'layers' || tabParam === '3') {
            if (companyId && locationId) return 3;
            if (companyId) return 2;
            return 1;
        }
        if (tabParam === 'location' || tabParam === 'locations' || tabParam === '2') {
            if (companyId) return 2;
            return 1;
        }
        if (tabParam === 'company' || tabParam === 'companies' || tabParam === '1') {
            return 1;
        }
        if (companyId && locationId) return 3;
        if (companyId) return 2;
        return 1;
    }, [tabParam, companyId, locationId]);

    // 3. Table Data & Loading States
    const [dataList, setDataList] = useState([]);
    const [pagination, setPagination] = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);
    const [navigatingRowId, setNavigatingRowId] = useState(null);
    const [apiError, setApiError] = useState(null);

    // Step 3 Specific states: Leave Types & Grouped Layers
    const [leaveTypesList, setLeaveTypesList] = useState([]);
    const [layersByPolicy, setLayersByPolicy] = useState({});
    const [policyLoadingMap, setPolicyLoadingMap] = useState({});
    const [preselectedPolicyForModal, setPreselectedPolicyForModal] = useState('');

    // Fetch layers for a specific policy on demand when expanded
    const fetchPolicyLayers = useCallback(
        async (policyId) => {
            if (!companyId || !locationId || !policyId) return;
            const pIdStr = String(policyId);
            setPolicyLoadingMap((prev) => ({ ...prev, [pIdStr]: true }));
            try {
                const res = await signatoryLayerApi.fetchSignatories({
                    company_id: companyId,
                    location_id: locationId,
                    policy_id: policyId,
                    department_id: departmentId,
                    search: urlSearch,
                });
                const layers = extractList(res);
                setLayersByPolicy((prev) => ({
                    ...prev,
                    [pIdStr]: layers,
                }));
            } catch (err) {
                console.error(`Failed to load layers for policy ${policyId}:`, err);
            } finally {
                setPolicyLoadingMap((prev) => ({ ...prev, [pIdStr]: false }));
            }
        },
        [companyId, locationId, departmentId, urlSearch]
    );

    // 4. Department Dropdown options for Step 3
    const [departmentOptions, setDepartmentOptions] = useState([]);
    const [departmentsLoading, setDepartmentsLoading] = useState(false);

    // Fetch Departments only when reaching Step 3
    const fetchDepartments = useCallback(async (cId, lId) => {
        if (!cId) {
            setDepartmentOptions([]);
            return;
        }
        setDepartmentsLoading(true);
        try {
            const params = { company_id: cId, department: 'true' };
            if (lId) params.location_id = lId;
            const res = await signatoryLayerApi.getUtils(params);
            const list = extractList(res?.departments || res?.department);
            setDepartmentOptions(
                list.map((d) => ({
                    value: String(d.id),
                    label: d.name,
                }))
            );
        } catch (err) {
            console.error('Failed to load departments:', err);
        } finally {
            setDepartmentsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (currentStep === 3 && companyId) {
            fetchDepartments(companyId, locationId);
        } else {
            setDepartmentOptions([]);
        }
    }, [currentStep, companyId, locationId, fetchDepartments]);

    // 5. Fetch Active Step Data
    const fetchActiveStepData = useCallback(async () => {
        setTableLoading(true);
        setApiError(null);
        try {
            if (currentStep === 1) {
                // Step 1: Companies (passes search query param to API)
                const res = await signatoryLayerApi.fetchCompanies({
                    page: pageNo,
                    page_size: pageSize,
                    search: urlSearch,
                });
                if (res) {
                    setDataList(extractList(res));
                    setPagination(extractPagination(res, pageNo));
                }
            } else if (currentStep === 2) {
                // Step 2: Locations (passes company_id and search query param to API)
                const res = await signatoryLayerApi.fetchLocations({
                    company_id: companyId,
                    page: pageNo,
                    page_size: pageSize,
                    search: urlSearch,
                });
                if (res) {
                    setDataList(extractList(res));
                    setPagination(extractPagination(res, pageNo));
                }
            } else if (currentStep === 3) {
                // Step 3: Fetch the paginated list of leave types
                const typesRes = await signatoryLayerApi.fetchLeaveTypes({
                    company_id: companyId,
                    location_id: locationId,
                    page: pageNo,
                    page_size: pageSize,
                    search: urlSearch,
                });
                const rawTypes = extractList(typesRes);
                setLeaveTypesList(rawTypes);
                setPagination(extractPagination(typesRes, pageNo));
            }
        } catch (err) {
            console.error('Failed to load active step data:', err);
            setApiError(err);
            showToast(err.message || 'Failed to fetch records.', 'danger');
        } finally {
            setTableLoading(false);
            setNavigatingRowId(null);
        }
    }, [currentStep, companyId, locationId, urlSearch, pageNo, pageSize]);

    useEffect(() => {
        fetchActiveStepData();
    }, [fetchActiveStepData]);

    // 6. Step Selection Navigation Handlers
    const handleSelectCompany = (selectedId, selectedName = '') => {
        setNavigatingRowId(String(selectedId));
        setSearchText('');
        if (selectedName) setResolvedCompanyName(selectedName);
        patchUrl(
            {
                tab: 'location',
                company_id: String(selectedId),
                search: '',
                page: '1',
            },
            ['company_name', 'location_id', 'location_name', 'department_id'],
            { push: true }
        );
    };

    const handleSelectLocation = (selectedId, selectedName = '') => {
        setNavigatingRowId(String(selectedId));
        setSearchText('');
        if (selectedName) setResolvedLocationName(selectedName);
        patchUrl(
            {
                tab: 'signatory_layers',
                location_id: String(selectedId),
                search: '',
                page: '1',
            },
            ['company_name', 'location_name', 'department_id'],
            { push: true }
        );
    };

    const handleStepSelect = (targetStep) => {
        setNavigatingRowId(null);
        setSearchText('');
        if (targetStep === 1) {
            setResolvedCompanyName('');
            setResolvedLocationName('');
            patchUrl(
                {
                    tab: 'company',
                },
                [
                    'company_id',
                    'company_name',
                    'location_id',
                    'location_name',
                    'department_id',
                    'search',
                    'page',
                ],
                { push: true }
            );
        } else if (targetStep === 2) {
            setResolvedLocationName('');
            patchUrl(
                {
                    tab: 'location',
                    company_id: companyId,
                    search: '',
                    page: '1',
                },
                ['location_id', 'location_name', 'department_id', 'company_name'],
                { push: true }
            );
        } else if (targetStep === 3) {
            patchUrl(
                {
                    tab: 'signatory_layers',
                    company_id: companyId,
                    location_id: locationId,
                    search: '',
                    page: '1',
                },
                ['company_name', 'location_name'],
                { push: true }
            );
        }
    };

    const handleBack = () => {
        setNavigatingRowId(null);
        setSearchText('');
        if (currentStep === 3) {
            handleStepSelect(2);
        } else if (currentStep === 2) {
            handleStepSelect(1);
        }
    };

    // 7. Search & Pagination Handlers
    const handlePageChange = (newPage) => {
        patchUrl({ page: String(newPage) });
    };

    const handlePageSizeChange = (newSize) => {
        patchUrl({
            page_size: String(newSize),
            page: '1',
        });
    };

    // 8. Step 3 Filters & Action Modals
    const tableFilterFields = useMemo(
        () => [
            {
                key: 'department_id',
                queryParamKey: 'department_id',
                label: 'Signatory Department',
                value: departmentId,
                options: departmentOptions,
                disabled: departmentsLoading,
                placeholder: 'All Departments',
                fetchOptions: async (query, page) => {
                    if (!companyId) return { options: [], hasMore: false };
                    const res = await signatoryLayerApi.getUtils({
                        company_id: companyId,
                        location_id: locationId,
                        department: 'true',
                        department_search: query || '',
                        page: page || 1,
                    });
                    const list = extractList(res?.departments || res?.department);
                    return {
                        options: list.map((d) => ({ value: String(d.id), label: d.name })),
                        hasMore: Boolean(res?.next),
                    };
                },
            },
        ],
        [departmentId, departmentOptions, departmentsLoading, companyId, locationId]
    );

    const appliedTableFilters = useMemo(() => {
        const list = [];
        if (departmentId) {
            const matchedDept = departmentOptions.find((d) => d.value === String(departmentId));
            list.push({
                key: 'department_id',
                label: 'Department',
                value: matchedDept?.label || `Dept #${departmentId}`,
            });
        }
        return list;
    }, [departmentId, departmentOptions]);

    const handleDepartmentFilterChange = (key, val) => {
        patchUrl({
            [key]: val,
            page: '1',
        });
    };

    const handleResetDepartmentFilter = () => {
        patchUrl({}, ['department_id']);
    };

    // 9. CRUD Operations & State
    const [editingRecord, setEditingRecord] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const createModal = useModal();
    const editModal = useModal();
    const bulkCreateModal = useModal();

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
        onDeleteSuccess: (deletedRow) => {
            fetchActiveStepData();
            if (currentStep === 3) {
                const pId =
                    deletedRow?.company_leave_policy?.id ||
                    deletedRow?.company_leave_policy ||
                    deletedRow?.policy_id;
                if (pId) {
                    fetchPolicyLayers(pId);
                }
                if (deletedRow?.id) {
                    setLayersByPolicy((prev) => {
                        const next = {};
                        Object.entries(prev).forEach(([key, list]) => {
                            next[key] = (list || []).filter(
                                (l) => String(l.id) !== String(deletedRow.id)
                            );
                        });
                        return next;
                    });
                }
            }
        },
    });

    const handleCreate = async (payload) => {
        setSubmitting(true);
        try {
            const res = await signatoryLayerApi.create(payload);
            showToast('Signatory layer created successfully.', 'success');
            createModal.hide();
            setPreselectedPolicyForModal('');
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(
                    `/leave-management/signatory-layers/${newId}?tab=signatory_layers&company_id=${companyId}&location_id=${locationId}`
                );
            } else {
                fetchActiveStepData();
                if (payload?.company_leave_policy) {
                    fetchPolicyLayers(payload.company_leave_policy);
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to create signatory layer.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleOpenEdit = (layer) => {
        setEditingRecord(layer);
        editModal.show();
    };

    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        try {
            await signatoryLayerApi.update(id, payload);
            showToast('Signatory layer updated successfully.', 'success');
            const pId =
                editingRecord?.company_leave_policy?.id ||
                editingRecord?.company_leave_policy ||
                editingRecord?.policy_id;
            editModal.hide();
            setEditingRecord(null);
            fetchActiveStepData();
            if (pId) {
                fetchPolicyLayers(pId);
            }
        } catch (err) {
            showToast(err.message || 'Failed to update signatory layer.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleBulkCreate = async (payload) => {
        setSubmitting(true);
        try {
            await signatoryLayerApi.bulkCreate(payload);
            showToast('Signatory layers created successfully in bulk.', 'success');
            bulkCreateModal.hide();
            fetchActiveStepData();
            (payload?.leave_policies || []).forEach((pId) => {
                fetchPolicyLayers(pId);
            });
        } catch (err) {
            showToast(err.message || 'Failed to bulk create signatory layers.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 10. Table Configurations for Step 1 & Step 2
    const companyTable = useCompanyTableConfig({
        onSelect: (row) => handleSelectCompany(row.id, row.name),
    });

    const locationTable = useLocationTableConfig({
        onSelect: (row) => handleSelectLocation(row.id, row.name),
    });

    const handleViewLayer = useCallback(
        (row) => {
            if (!row?.id) return;
            setNavigatingRowId(String(row.id));
            router.push(
                `/leave-management/signatory-layers/${row.id}?tab=signatory_layers&company_id=${companyId}&location_id=${locationId}`
            );
        },
        [router, companyId, locationId]
    );

    // 11. Signatories List Preview Modal State
    const [signatoryModalData, setSignatoryModalData] = useState(null);
    const [showSignatoryModal, setShowSignatoryModal] = useState(false);

    const handleOpenSignatoriesModal = useCallback((row) => {
        setSignatoryModalData(row);
        setShowSignatoryModal(true);
    }, []);

    const handleCloseSignatoriesModal = useCallback(() => {
        setShowSignatoryModal(false);
        setSignatoryModalData(null);
    }, []);

    // 12. Create layer shortcut from a specific leave policy card
    const handleCreateLayerForPolicy = (policyId) => {
        setPreselectedPolicyForModal(String(policyId));
        createModal.show();
    };

    // Active Table Configuration for Step 1 and Step 2
    const activeTableConfig = useMemo(() => {
        if (currentStep === 1) {
            return {
                title: 'Companies',
                titleIcon: 'solar:buildings-3-broken',
                columns: companyTable.columns,
                actions: companyTable.actions,
                searchPlaceholder: 'Search by company name',
                onRowClick: (row) => handleSelectCompany(row.id, row.name),
                emptyText: 'No companies found.',
            };
        }
        return {
            title: resolvedCompanyName ? `Locations — ${resolvedCompanyName}` : 'Locations',
            titleIcon: 'solar:point-on-map-broken',
            columns: locationTable.columns,
            actions: locationTable.actions,
            searchPlaceholder: 'Search by location name',
            onRowClick: (row) => handleSelectLocation(row.id, row.name),
            emptyText: 'No locations found for this company.',
        };
    }, [
        currentStep,
        resolvedCompanyName,
        companyTable.columns,
        companyTable.actions,
        locationTable.columns,
        locationTable.actions,
    ]);

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading}
                subName="Leave Management"
                title="Signatory Layers"
            >
                <PageTitle title="Signatory Layers" />

                {/* Progressive Breadcrumb Navigation Bar (3 Steps) */}
                <SignatoryBreadcrumbNav
                    currentStep={currentStep}
                    companyName={resolvedCompanyName || (companyId ? `Company #${companyId}` : '')}
                    locationName={resolvedLocationName || (locationId ? `Location #${locationId}` : '')}
                    onStepSelect={handleStepSelect}
                    onBack={handleBack}
                />

                {/* Main Content Area */}
                <Row>
                    <Col xl={12}>
                        {currentStep <= 2 ? (
                            /* Step 1 & 2: Standard SmartTableSection */
                            <SmartTableSection
                                key={currentStep}
                                title={activeTableConfig.title}
                                titleIcon={activeTableConfig.titleIcon}
                                data={dataList}
                                columns={activeTableConfig.columns}
                                actions={activeTableConfig.actions}
                                searchPlaceholder={activeTableConfig.searchPlaceholder}
                                pagination={pagination}
                                tableLoading={tableLoading}
                                searchText={searchText}
                                onSearchChange={setSearchText}
                                pageSize={pageSize}
                                onPageChange={handlePageChange}
                                onPageSizeChange={handlePageSizeChange}
                                onRowClick={activeTableConfig.onRowClick}
                                emptyText={activeTableConfig.emptyText}
                                showSerial={true}
                                asDropdown={false}
                                isNavigation={false}
                                rowLoading={(record) => String(record?.id) === String(navigatingRowId)}
                            />
                        ) : (
                            /* Step 3: Collapsible Leave Types & Signatory Layers Accordion */
                            <LeaveTypeLayersAccordion
                                leaveTypes={leaveTypesList}
                                layersByPolicy={layersByPolicy}
                                policyLoadingMap={policyLoadingMap}
                                loading={tableLoading}
                                can={can}
                                pagination={pagination}
                                pageSize={pageSize}
                                onPageChange={handlePageChange}
                                onPageSizeChange={handlePageSizeChange}
                                onViewLayer={handleViewLayer}
                                onEditLayer={handleOpenEdit}
                                onDeleteLayer={recordActions.openDelete}
                                onHistoryLayer={recordActions.openHistory}
                                onOpenSignatoriesModal={handleOpenSignatoriesModal}
                                onCreateLayerForPolicy={handleCreateLayerForPolicy}
                                onFetchPolicyLayers={fetchPolicyLayers}
                                onBulkCreateClick={bulkCreateModal.show}
                                onOpenHistory={recordActions.modelHistoryModal.show}
                                navigatingRowId={navigatingRowId}
                                searchText={urlSearch}
                                departmentId={departmentId}
                            />
                        )}
                    </Col>
                </Row>

                {/* Create Signatory Layer Modal */}
                {createModal.open && (
                    <CreateSignatoryLayerModal
                        show={createModal.open}
                        onHide={() => {
                            createModal.hide();
                            setPreselectedPolicyForModal('');
                        }}
                        onSubmit={handleCreate}
                        preselectedCompany={companyId}
                        preselectedLocation={locationId}
                        preselectedPolicy={preselectedPolicyForModal}
                        submitting={submitting}
                    />
                )}

                {/* Edit Signatory Layer Modal */}
                {editModal.open && (
                    <EditSignatoryLayerModal
                        show={editModal.open}
                        onHide={() => {
                            editModal.hide();
                            setEditingRecord(null);
                        }}
                        onSubmit={handleUpdate}
                        record={editingRecord}
                        companyId={companyId}
                        submitting={submitting}
                    />
                )}

                {/* Bulk Create Signatory Layers Modal */}
                {bulkCreateModal.open && (
                    <BulkCreateSignatoryLayersModal
                        show={bulkCreateModal.open}
                        onHide={bulkCreateModal.hide}
                        onSubmit={handleBulkCreate}
                        preselectedCompany={companyId}
                        preselectedLocation={locationId}
                        preselectedDepartment={departmentId}
                        submitting={submitting}
                    />
                )}

                {/* Signatory List Details Modal */}
                <SignatoryListModal
                    show={showSignatoryModal}
                    onHide={handleCloseSignatoriesModal}
                    layerData={signatoryModalData}
                />

                {/* Standard Record Actions Modals */}
                <ModuleActionModals
                    recordActions={recordActions}
                    deleteSubmitting={recordActions.deleteConfirmModal.submitting}
                />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SignatoryLayersPage;
