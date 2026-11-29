'use client';

import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import useModulePermissions from '@/hooks/useModulePermissions';
import { EMPTY_PAGINATION } from '@/utils/pagination';
import {
  SmartTableSection,
  showToast,
  useModal,
  useRecordActions,
  ModuleActionModals,
  useUrlFilter,
} from '@/core';

// Feature Configurations & Hooks
import { SIGNATORY_LAYERS_CONFIG } from './config/module.config';
import { signatoryLayerApi } from './utils/signatoryLayerApi';
import { useCompanyTableConfig } from './hooks/useCompanyTableConfig';
import { useLocationTableConfig } from './hooks/useLocationTableConfig';
import { guideAnchor } from '@/guidance/anchor';

// Feature Components & Modals
import SignatoryBreadcrumbNav from './components/SignatoryBreadcrumbNav';
import PolicyLayersAccordion from './components/PolicyLayersAccordion';
import CreateSignatoryLayerModal from './modals/CreateSignatoryLayerModal';
import EditSignatoryLayerModal from './modals/EditSignatoryLayerModal';
import BulkCreateSignatoryLayersModal from './modals/BulkCreateSignatoryLayersModal';
import SignatoryListModal from './modals/SignatoryListModal';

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

/**
 * Signatory Layers Hub (Archetype A — Multi-Stage Hierarchical Configuration Hub)
 * Stage 1: Company Drill-down
 * Stage 2: Location Drill-down
 * Stage 3: Leave Policies Approval Workflows & Layers Matrix
 */
export default function SignatoryLayersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  // 1. RBAC Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(
    SIGNATORY_LAYERS_CONFIG.featureName,
    SIGNATORY_LAYERS_CONFIG.actions
  );

  // 2. Drill-down state from URL
  const tabParam = searchParams.get('tab') || '';
  const companyId = searchParams.get('company_id') || searchParams.get('company') || '';
  const companyNameParam = searchParams.get('company_name') || '';
  const locationId = searchParams.get('location_id') || '';
  const locationNameParam = searchParams.get('location_name') || '';
  const departmentId = searchParams.get('department_id') || '';
  const searchText = searchParams.get('search') || '';
  const pageNo = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || '20', 10);

  const [resolvedCompanyName, setResolvedCompanyName] = useState(companyNameParam);
  const [resolvedLocationName, setResolvedLocationName] = useState(locationNameParam);

  // Sync state with URL params
  useEffect(() => {
    if (companyNameParam) {
      setResolvedCompanyName(companyNameParam);
    }
  }, [companyNameParam]);

  useEffect(() => {
    if (locationNameParam) {
      setResolvedLocationName(locationNameParam);
    }
  }, [locationNameParam]);

  // Auto-resolve company and location names for breadcrumb navigation if missing from URL
  useEffect(() => {
    if (!companyId) {
      setResolvedCompanyName('');
      setResolvedLocationName('');
      return;
    }
    let isMounted = true;
    const resolveNames = async () => {
      try {
        if (!resolvedCompanyName) {
          const compRes = await signatoryLayerApi.fetchCompanies({ page_size: 100 });
          if (!isMounted) return;
          const comps = extractList(compRes);
          const matchedComp = comps.find((c) => String(c.id) === String(companyId));
          if (matchedComp?.name) {
            setResolvedCompanyName(matchedComp.name);
          }
        }
        if (locationId && !resolvedLocationName) {
          const locRes = await signatoryLayerApi.fetchLocations({ company_id: companyId, page_size: 100 });
          if (!isMounted) return;
          const locs = extractList(locRes);
          const matchedLoc = locs.find((l) => String(l.id) === String(locationId));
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
  }, [companyId, locationId, resolvedCompanyName, resolvedLocationName]);

  // Determine active step (1: Company, 2: Location, 3: Signatory Layers by Leave Types)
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

  // 3. Table data & loading states
  const [dataList, setDataList] = useState([]);
  const [pagination, setPagination] = useState(EMPTY_PAGINATION);
  const [tableLoading, setTableLoading] = useState(false);
  const [navigatingRowId, setNavigatingRowId] = useState(null);
  const [apiError, setApiError] = useState(null);

  // Step 3 specific states: Leave Types & Grouped Layers
  const [leaveTypesList, setLeaveTypesList] = useState([]);
  const [layersByPolicy, setLayersByPolicy] = useState({});
  const [policyLoadingMap, setPolicyLoadingMap] = useState({});
  const [preselectedPolicyForModal, setPreselectedPolicyForModal] = useState('');

  // Fetch layers for a specific policy on demand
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
          search: searchText,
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
    [companyId, locationId, departmentId, searchText]
  );

  const activeScopeKey = `${currentStep}|${companyId}|${locationId}|${searchText}|${pageNo}|${pageSize}`;
  const activeScopeRef = useRef(activeScopeKey);
  activeScopeRef.current = activeScopeKey;
  const stepRequestIdRef = useRef(0);

  // Fetch active step data
  const fetchActiveStepData = useCallback(async () => {
    const requestScope = activeScopeKey;
    if (activeScopeRef.current !== requestScope) return;
    const requestId = ++stepRequestIdRef.current;
    const isCurrentRequest = () =>
      stepRequestIdRef.current === requestId && activeScopeRef.current === requestScope;

    setTableLoading(true);
    setApiError(null);
    try {
      if (currentStep === 1) {
        const res = await signatoryLayerApi.fetchCompanies({
          page: pageNo,
          page_size: pageSize,
          search: searchText,
        });
        if (!isCurrentRequest()) return;
        if (res) {
          setDataList(extractList(res));
          setPagination(extractPagination(res, pageNo));
        }
      } else if (currentStep === 2) {
        const res = await signatoryLayerApi.fetchLocations({
          company_id: companyId,
          page: pageNo,
          page_size: pageSize,
          search: searchText,
        });
        if (!isCurrentRequest()) return;
        if (res) {
          setDataList(extractList(res));
          setPagination(extractPagination(res, pageNo));
        }
      } else if (currentStep === 3) {
        const typesRes = await signatoryLayerApi.fetchLeaveTypes({
          company_id: companyId,
          location_id: locationId,
          page: pageNo,
          page_size: pageSize,
          search: searchText,
        });
        if (!isCurrentRequest()) return;
        const rawTypes = extractList(typesRes);
        setLeaveTypesList(rawTypes);
        setPagination(extractPagination(typesRes, pageNo));
      }
    } catch (err) {
      if (!isCurrentRequest()) return;
      console.error('Failed to load active step data:', err);
      setApiError(err);
      showToast(err?.detail || err?.message || 'Failed to fetch records.', 'danger');
    } finally {
      if (isCurrentRequest()) {
        setTableLoading(false);
        setNavigatingRowId(null);
      }
    }
  }, [activeScopeKey, currentStep, companyId, locationId, searchText, pageNo, pageSize]);

  useEffect(() => {
    fetchActiveStepData();
    return () => {
      stepRequestIdRef.current += 1;
    };
  }, [fetchActiveStepData]);

  // 4. Step Navigation Handlers
  const handleSelectCompany = (selectedId, selectedName = '') => {
    setNavigatingRowId(String(selectedId));
    if (selectedName) setResolvedCompanyName(selectedName);
    patchUrl(
      {
        tab: 'location',
        company_id: String(selectedId),
        ...(selectedName ? { company_name: selectedName } : {}),
        search: '',
        page: '1',
      },
      ['location_id', 'location_name', 'department_id'],
      { push: true }
    );
  };

  const handleSelectLocation = (selectedId, selectedName = '') => {
    setNavigatingRowId(String(selectedId));
    if (selectedName) setResolvedLocationName(selectedName);
    patchUrl(
      {
        tab: 'signatory_layers',
        location_id: String(selectedId),
        ...(selectedName ? { location_name: selectedName } : {}),
        search: '',
        page: '1',
      },
      ['department_id'],
      { push: true }
    );
  };

  const handleStepSelect = (targetStep) => {
    setNavigatingRowId(null);
    if (targetStep === 1) {
      setResolvedCompanyName('');
      setResolvedLocationName('');
      patchUrl(
        { tab: 'company' },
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
          ...(resolvedCompanyName ? { company_name: resolvedCompanyName } : {}),
          search: '',
          page: '1',
        },
        ['location_id', 'location_name', 'department_id'],
        { push: true }
      );
    } else if (targetStep === 3) {
      patchUrl(
        {
          tab: 'signatory_layers',
          company_id: companyId,
          location_id: locationId,
          ...(resolvedCompanyName ? { company_name: resolvedCompanyName } : {}),
          ...(resolvedLocationName ? { location_name: resolvedLocationName } : {}),
          search: '',
          page: '1',
        },
        ['department_id'],
        { push: true }
      );
    }
  };

  const handleBack = () => {
    setNavigatingRowId(null);
    if (currentStep === 3) {
      handleStepSelect(2);
    } else if (currentStep === 2) {
      handleStepSelect(1);
    }
  };

  // 5. Search & Pagination Handlers
  const handleSearchChange = (query) => {
    patchUrl({ search: query, page: '1' });
  };

  const handlePageChange = (newPage) => {
    patchUrl({ page: String(newPage) });
  };

  const handlePageSizeChange = (newSize) => {
    patchUrl({ page_size: String(newSize), page: '1' });
  };

  // 6. CRUD Operations & Modals
  const [editingRecord, setEditingRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const createModal = useModal();
  const editModal = useModal();
  const bulkCreateModal = useModal();

  const recordActions = useRecordActions({
    modelName: SIGNATORY_LAYERS_CONFIG.modelName,
    basePath: '/leave-management/signatory-layers',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: signatoryLayerApi.delete,
    historyApiFn: signatoryLayerApi.getHistory,
    modelHistoryApiFn: () => signatoryLayerApi.getHistory(null),
    recordLabel: SIGNATORY_LAYERS_CONFIG.recordLabel,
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
              next[key] = (list || []).filter((l) => String(l.id) !== String(deletedRow.id));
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
      showToast(err?.detail || err?.message || 'Failed to create signatory layer.', 'danger');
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
      showToast(err?.detail || err?.message || 'Failed to update signatory layer.', 'danger');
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
      showToast(err?.detail || err?.message || 'Failed to bulk create signatory layers.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  // Signatories preview modal state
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

  // Shortcut to create layer for a specific policy
  const handleCreateLayerForPolicy = (policyId) => {
    setPreselectedPolicyForModal(String(policyId));
    createModal.show();
  };

  // 7. Table configurations for Step 1 and Step 2
  const { columns: companyColumns } = useCompanyTableConfig();
  const { columns: locationColumns } = useLocationTableConfig();

  const companyActions = useMemo(
    () => [
      {
        key: 'select',
        label: 'View Locations',
        icon: 'solar:arrow-right-broken',
        variant: 'soft-primary',
        onClick: (row) => handleSelectCompany(row.id, row.name),
      },
    ],
    []
  );

  const locationActions = useMemo(
    () => [
      {
        key: 'select',
        label: 'View Leave Policies',
        icon: 'solar:arrow-right-broken',
        variant: 'soft-primary',
        onClick: (row) => handleSelectLocation(row.id, row.name),
      },
    ],
    []
  );

  return (
    <PageAccessGuard featureName={SIGNATORY_LAYERS_CONFIG.featureName} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading}
        subName="Leave Management"
        title="Signatory Layers"
      >
        <PageTitle title="Signatory Layers" />

        {/* 3-Step Stepper & Progressive Breadcrumb */}
        <SignatoryBreadcrumbNav
          currentStep={currentStep}
          companyName={resolvedCompanyName || ''}
          locationName={resolvedLocationName || ''}
          onStepSelect={handleStepSelect}
          onBack={handleBack}
        />

        {/* Main Content Area */}
        <Row>
          <Col xl={12}>
            {currentStep === 1 && (
              <SmartTableSection
                key="step-1-companies"
                guideId="leave-signatory-layers.list"
                title="Companies"
                titleIcon="solar:buildings-3-broken"
                data={dataList}
                columns={companyColumns}
                actions={companyActions}
                searchPlaceholder="Search companies..."
                pagination={pagination}
                tableLoading={tableLoading}
                searchText={searchText}
                onSearchChange={handleSearchChange}
                pageSize={pageSize}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                onRowClick={(row) => handleSelectCompany(row.id, row.name)}
                emptyText="No companies found."
                showSerial={true}
                asDropdown={false}
                isNavigation={false}
                rowLoading={(record) => String(record?.id) === String(navigatingRowId)}
              />
            )}

            {currentStep === 2 && (
              <SmartTableSection
                key="step-2-locations"
                guideId="leave-signatory-layers.list"
                title={resolvedCompanyName ? `Locations — ${resolvedCompanyName}` : 'Locations'}
                titleIcon="solar:point-on-map-broken"
                data={dataList}
                columns={locationColumns}
                actions={locationActions}
                searchPlaceholder="Search locations..."
                pagination={pagination}
                tableLoading={tableLoading}
                searchText={searchText}
                onSearchChange={handleSearchChange}
                pageSize={pageSize}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                onRowClick={(row) => handleSelectLocation(row.id, row.name)}
                emptyText="No locations found for this company."
                showSerial={true}
                asDropdown={false}
                isNavigation={false}
                rowLoading={(record) => String(record?.id) === String(navigatingRowId)}
              />
            )}

            {currentStep === 3 && (
              <div {...guideAnchor('leave-signatory-layers.layers')}>
                <PolicyLayersAccordion
                  leaveTypes={leaveTypesList}
                  layersByPolicy={layersByPolicy}
                  policyLoadingMap={policyLoadingMap}
                  loading={tableLoading}
                  can={can}
                  pagination={pagination}
                  pageSize={pageSize}
                  onPageChange={handlePageChange}
                  onPageSizeChange={handlePageSizeChange}
                  onViewLayer={(row) =>
                    router.push(
                      `/leave-management/signatory-layers/${row.id}?tab=signatory_layers&company_id=${companyId}&location_id=${locationId}`
                    )
                  }
                  onEditLayer={handleOpenEdit}
                  onDeleteLayer={recordActions.openDelete}
                  onHistoryLayer={recordActions.openHistory}
                  onOpenSignatoriesModal={handleOpenSignatoriesModal}
                  onCreateLayerForPolicy={handleCreateLayerForPolicy}
                  onFetchPolicyLayers={fetchPolicyLayers}
                  onBulkCreateClick={bulkCreateModal.show}
                  onOpenHistory={recordActions.modelHistoryModal.show}
                  navigatingRowId={navigatingRowId}
                  searchText={searchText}
                  departmentId={departmentId}
                />
              </div>
            )}
          </Col>
        </Row>

        {/* Create Modal */}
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

        {/* Edit Modal */}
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

        {/* Bulk Create Modal */}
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
}
