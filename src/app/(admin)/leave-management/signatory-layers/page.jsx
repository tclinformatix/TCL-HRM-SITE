'use client';

import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { EMPTY_PAGINATION } from '@/utils/pagination';
import {
  CrudWorkbenchPage,
  SmartTableSection,
  showToast,
  applyServerErrors,
  useModal,
  useRecordActions,
  ModuleActionModals,
  useUrlFilter,
  useWorkbenchScope,
  guideAnchor,
} from '@/core';

// Feature Configurations & Hooks
import { SIGNATORY_LAYERS_CONFIG } from './config/module.config';
import { signatoryLayerApi } from './utils/signatoryLayerApi';
import { useCompanyTableConfig } from './hooks/useCompanyTableConfig';
import { useLocationTableConfig } from './hooks/useLocationTableConfig';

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
function SignatoryLayersWorkbench() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const queryClient = useQueryClient();

  // 1. Unified RBAC Permissions (List scope) via Workbench Scope
  const { can } = useWorkbenchScope();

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

  const [navigatingRowId, setNavigatingRowId] = useState(null);

  // Clear row spinner whenever step/company/location settles
  useEffect(() => {
    setNavigatingRowId(null);
  }, [currentStep, companyId, locationId]);

  // Resolve breadcrumb names via TanStack Query only when missing from URL
  const { data: companyNameLookup } = useQuery({
    queryKey: [SIGNATORY_LAYERS_CONFIG.queryKey, 'company-name', companyId],
    queryFn: async () => {
      const compRes = await signatoryLayerApi.fetchCompanies({ page_size: 100 });
      const matched = extractList(compRes).find((c) => String(c.id) === String(companyId));
      return matched?.name || '';
    },
    enabled: Boolean(can?.view && companyId && !companyNameParam),
    staleTime: 5 * 60 * 1000,
  });

  const { data: locationNameLookup } = useQuery({
    queryKey: [SIGNATORY_LAYERS_CONFIG.queryKey, 'location-name', companyId, locationId],
    queryFn: async () => {
      const locRes = await signatoryLayerApi.fetchLocations({ company_id: companyId, page_size: 100 });
      const matched = extractList(locRes).find((l) => String(l.id) === String(locationId));
      return matched?.name || '';
    },
    enabled: Boolean(can?.view && companyId && locationId && !locationNameParam),
    staleTime: 5 * 60 * 1000,
  });

  const resolvedCompanyName = companyId ? companyNameParam || companyNameLookup || '' : '';
  const resolvedLocationName = locationId ? locationNameParam || locationNameLookup || '' : '';

  // 3. TanStack Query for Active Step Data (Companies / Locations / Leave Types)
  const {
    data: stepResponse,
    isLoading: tableLoading,
    error: apiError,
    refetch: refetchStepData,
  } = useQuery({
    queryKey: [
      SIGNATORY_LAYERS_CONFIG.queryKey,
      'step',
      currentStep,
      companyId,
      locationId,
      searchText,
      pageNo,
      pageSize,
    ],
    queryFn: () => {
      if (currentStep === 1) {
        return signatoryLayerApi.fetchCompanies({
          page: pageNo,
          page_size: pageSize,
          search: searchText,
        });
      }
      if (currentStep === 2) {
        return signatoryLayerApi.fetchLocations({
          company_id: companyId,
          page: pageNo,
          page_size: pageSize,
          search: searchText,
        });
      }
      return signatoryLayerApi.fetchLeaveTypes({
        company_id: companyId,
        location_id: locationId,
        page: pageNo,
        page_size: pageSize,
        search: searchText,
      });
    },
    enabled: Boolean(can?.view),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });

  const dataList = useMemo(
    () => (currentStep === 1 || currentStep === 2 ? extractList(stepResponse) : []),
    [currentStep, stepResponse]
  );
  const leaveTypesList = useMemo(
    () => (currentStep === 3 ? extractList(stepResponse) : []),
    [currentStep, stepResponse]
  );
  const pagination = useMemo(
    () => extractPagination(stepResponse, pageNo),
    [stepResponse, pageNo]
  );

  // Step 3 specific states: Grouped Layers by Policy
  const [layersByPolicy, setLayersByPolicy] = useState({});
  const [policyLoadingMap, setPolicyLoadingMap] = useState({});
  const [preselectedPolicyForModal, setPreselectedPolicyForModal] = useState('');
  const policyScopeKey = `${companyId}|${locationId}|${departmentId}|${searchText}`;
  const policyScopeRef = useRef(policyScopeKey);
  policyScopeRef.current = policyScopeKey;

  // Clear cached layers whenever company, location, department, or search changes
  useEffect(() => {
    setLayersByPolicy({});
    setPolicyLoadingMap({});
  }, [policyScopeKey]);

  // Fetch layers for a specific policy on demand
  const fetchPolicyLayers = useCallback(
    async (policyId) => {
      if (!companyId || !locationId || !policyId) return;
      const pIdStr = String(policyId);
      const scopeAtStart = policyScopeRef.current;
      setPolicyLoadingMap((prev) => ({ ...prev, [pIdStr]: true }));
      try {
        const res = await signatoryLayerApi.fetchSignatories({
          company_id: companyId,
          location_id: locationId,
          policy_id: policyId,
          department_id: departmentId,
          search: searchText,
        });
        if (policyScopeRef.current !== scopeAtStart) return;
        const layers = extractList(res);
        setLayersByPolicy((prev) => ({
          ...prev,
          [pIdStr]: layers,
        }));
      } catch (err) {
        if (policyScopeRef.current !== scopeAtStart) return;
        console.error(`Failed to load layers for policy ${policyId}:`, err);
        showToast(err?.detail || err?.message || 'Failed to load signatory layers.', 'danger');
      } finally {
        if (policyScopeRef.current === scopeAtStart) {
          setPolicyLoadingMap((prev) => ({ ...prev, [pIdStr]: false }));
        }
      }
    },
    [companyId, locationId, departmentId, searchText]
  );

  // 4. Step Navigation Handlers
  const handleSelectCompany = useCallback(
    (selectedId, selectedName = '') => {
      setNavigatingRowId(String(selectedId));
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
    },
    [patchUrl]
  );

  const handleSelectLocation = useCallback(
    (selectedId, selectedName = '') => {
      setNavigatingRowId(String(selectedId));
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
    },
    [patchUrl]
  );

  const handleStepSelect = useCallback(
    (targetStep) => {
      setNavigatingRowId(null);
      if (targetStep === 1) {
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
    },
    [patchUrl, companyId, locationId, resolvedCompanyName, resolvedLocationName]
  );

  const handleBack = useCallback(() => {
    setNavigatingRowId(null);
    if (currentStep === 3) {
      handleStepSelect(2);
    } else if (currentStep === 2) {
      handleStepSelect(1);
    }
  }, [currentStep, handleStepSelect]);

  // 5. Search, Filter & Pagination Handlers
  const handleSearchChange = useCallback(
    (query) => {
      patchUrl({ search: query || undefined, page: '1' });
    },
    [patchUrl]
  );

  const handleDepartmentChange = useCallback(
    (deptId) => {
      patchUrl({ department_id: deptId || undefined, page: '1' });
    },
    [patchUrl]
  );

  const handlePageChange = useCallback(
    (newPage) => {
      patchUrl({ page: String(newPage) });
    },
    [patchUrl]
  );

  const handlePageSizeChange = useCallback(
    (newSize) => {
      patchUrl({ page_size: String(newSize), page: '1' });
    },
    [patchUrl]
  );

  // 6. CRUD Operations & Modals
  const [editingRecord, setEditingRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const createModal = useModal();
  const editModal = useModal();
  const bulkCreateModal = useModal();
  const signatoryListModal = useModal();
  const [signatoryModalData, setSignatoryModalData] = useState(null);

  const recordActions = useRecordActions({
    modelName: SIGNATORY_LAYERS_CONFIG.modelName,
    basePath: SIGNATORY_LAYERS_CONFIG.basePath,
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: signatoryLayerApi.delete,
    historyApiFn: signatoryLayerApi.getHistory,
    modelHistoryApiFn: signatoryLayerApi.getModelHistory,
    recordLabel: SIGNATORY_LAYERS_CONFIG.recordLabel,
    onDeleteSuccess: (deletedRow) => {
      queryClient.invalidateQueries({ queryKey: [SIGNATORY_LAYERS_CONFIG.queryKey] });
      refetchStepData();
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

  const handleCreate = async (payload, form) => {
    setSubmitting(true);
    try {
      const res = await signatoryLayerApi.create(payload);
      showToast(
        res?.message || res?.detail || 'Signatory layer created successfully.',
        'success'
      );
      createModal.hide();
      setPreselectedPolicyForModal('');
      queryClient.invalidateQueries({ queryKey: [SIGNATORY_LAYERS_CONFIG.queryKey] });
      const newId = res?.id || res?.data?.id || res?.pk;
      if (newId) {
        const targetCompany = payload?.company || companyId;
        const targetLocation = payload?.signatory_location || locationId;
        router.push(
          `${SIGNATORY_LAYERS_CONFIG.basePath}/${newId}?tab=signatory_layers&company_id=${targetCompany}&location_id=${targetLocation}`
        );
      } else {
        refetchStepData();
        if (payload?.company_leave_policy) {
          fetchPolicyLayers(payload.company_leave_policy);
        }
      }
    } catch (err) {
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(err?.detail || err?.message || 'Failed to create signatory layer.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = useCallback(
    (layer) => {
      setEditingRecord(layer);
      editModal.show();
    },
    [editModal]
  );

  const handleUpdate = async (payload, form) => {
    if (!editingRecord?.id) return;
    setSubmitting(true);
    try {
      const res = await signatoryLayerApi.update(editingRecord.id, payload);
      showToast(
        res?.message || res?.detail || 'Signatory layer updated successfully.',
        'success'
      );
      const pId =
        editingRecord?.company_leave_policy?.id ||
        editingRecord?.company_leave_policy ||
        editingRecord?.policy_id;
      editModal.hide();
      setEditingRecord(null);
      queryClient.invalidateQueries({ queryKey: [SIGNATORY_LAYERS_CONFIG.queryKey] });
      refetchStepData();
      if (pId) {
        fetchPolicyLayers(pId);
      }
    } catch (err) {
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(err?.detail || err?.message || 'Failed to update signatory layer.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkCreate = async (payload, form) => {
    setSubmitting(true);
    try {
      const res = await signatoryLayerApi.bulkCreate(payload);
      showToast(
        res?.message || res?.detail || 'Signatory layers created successfully in bulk.',
        'success'
      );
      bulkCreateModal.hide();
      queryClient.invalidateQueries({ queryKey: [SIGNATORY_LAYERS_CONFIG.queryKey] });
      refetchStepData();
      (payload?.leave_policies || []).forEach((pId) => {
        fetchPolicyLayers(pId);
      });
    } catch (err) {
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(err?.detail || err?.message || 'Failed to bulk create signatory layers.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenSignatoriesModal = useCallback(
    (row) => {
      setSignatoryModalData(row);
      signatoryListModal.show();
    },
    [signatoryListModal]
  );

  const handleCloseSignatoriesModal = useCallback(() => {
    signatoryListModal.hide();
    setSignatoryModalData(null);
  }, [signatoryListModal]);

  const handleCreateLayerForPolicy = useCallback(
    (policyId) => {
      setPreselectedPolicyForModal(String(policyId));
      createModal.show();
    },
    [createModal]
  );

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
    [handleSelectCompany]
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
    [handleSelectLocation]
  );

  return (
    <>
      {apiError && (
        <Alert variant="danger" className="mb-3">
          {apiError?.message || 'Failed to load signatory layers.'}
        </Alert>
      )}

      {/* 3-Step Stepper & Progressive Breadcrumb */}
      <SignatoryBreadcrumbNav
        currentStep={currentStep}
        companyName={resolvedCompanyName}
        locationName={resolvedLocationName}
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
                companyId={companyId}
                locationId={locationId}
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                onSearchChange={handleSearchChange}
                onDepartmentChange={handleDepartmentChange}
                onViewLayer={(row) =>
                  router.push(
                    `${SIGNATORY_LAYERS_CONFIG.basePath}/${row.id}?tab=signatory_layers&company_id=${companyId}&location_id=${locationId}`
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
        show={signatoryListModal.open}
        onHide={handleCloseSignatoriesModal}
        layerData={signatoryModalData}
      />

      {/* Standard Record Actions Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  );
}

const SIGNATORY_LIST_ACTIONS =
  SIGNATORY_LAYERS_CONFIG.listPermissions || SIGNATORY_LAYERS_CONFIG.actions;

const SIGNATORY_FEATURES = {
  [SIGNATORY_LAYERS_CONFIG.featureName]: SIGNATORY_LIST_ACTIONS,
};

export default function SignatoryLayersPage() {
  return (
    <CrudWorkbenchPage
      config={SIGNATORY_LAYERS_CONFIG}
      features={SIGNATORY_FEATURES}
      companyScope={false}
      filterContainer={false}
    >
      <SignatoryLayersWorkbench />
    </CrudWorkbenchPage>
  );
}
