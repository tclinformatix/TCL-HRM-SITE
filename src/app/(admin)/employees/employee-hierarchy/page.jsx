'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CardTabs,
  CrudFilterPanel,
  CrudHeaderActions,
  CrudWorkbenchPage,
  ModuleActionModals,
  SmartTableSection,
  applyServerErrors,
  guideAnchor,
  showToast,
  useCrudList,
  useModal,
  useUrlFilter,
} from '@/core';

import { EMPLOYEE_HIERARCHY_CONFIG } from './config/module.config';
import { hierarchyApi } from './utils/hierarchyApi';
import { useHierarchyTableConfig } from './hooks/useHierarchyTableConfig';
import { useHierarchyGraph } from './hooks/useHierarchyGraph';
import HierarchyGraphPanel from './components/HierarchyGraphPanel';
import HierarchyAnalyticsCards from './components/HierarchyAnalyticsCards';
import HierarchyIntegrityPanel from './components/HierarchyIntegrityPanel';
import HierarchyLineModal from './modals/HierarchyLineModal';
import BulkAssignManagerModal from './modals/BulkAssignManagerModal';
import ReassignManagerModal from './modals/ReassignManagerModal';
import EmployeeGraphModal from './modals/EmployeeGraphModal';

const extractCleanError = (err, fallback) => {
  const raw = err?.message || '';
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      const nonField = Array.isArray(parsed.non_field_errors)
        ? parsed.non_field_errors[0]
        : parsed.non_field_errors;
      const candidate = nonField || parsed.error || parsed.detail || Object.values(parsed)[0];
      if (Array.isArray(candidate)) return String(candidate[0]);
      if (candidate) return String(candidate);
    } catch (_) {}
  }
  return raw || fallback;
};

const tryApplyStructuredErrors = (err, form) => {
  if (!form?.setError || !err) return false;
  if (applyServerErrors(err, form.setError)) return true;
  const raw = err?.message || '';
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      return applyServerErrors({ data: parsed }, form.setError);
    } catch (_) {}
  }
  return false;
};

/**
 * Employee Hierarchy Page
 *
 * Enterprise `@/core` list & visualization workspace with:
 * - Org Chart interactive graph view
 * - Reporting Lines CRUD table view
 * - Analytics & Integrity diagnostics view
 */
function EmployeeHierarchyWorkbench() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const queryClient = useQueryClient();

  const crud = useCrudList(EMPLOYEE_HIERARCHY_CONFIG, hierarchyApi);
  const { columns } = useHierarchyTableConfig();

  const [activeTab, setActiveTab] = useState('graph');
  const [direction, setDirection] = useState('both');
  const [depth, setDepth] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);

  const [integrityPages, setIntegrityPages] = useState({});
  const [sectionLoading, setSectionLoading] = useState(null);
  const [issuePageSize, setIssuePageSize] = useState(20);

  const lineModal = useModal();
  const [editingRecord, setEditingRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState(null);

  const bulkAssignModal = useModal();
  const reassignModal = useModal();
  const [presetReassignManager, setPresetReassignManager] = useState('');
  const [graphModalEmployee, setGraphModalEmployee] = useState(null);

  // Backward-compatible deep link support: `/employees/employee-hierarchy?company_id=...&employee=...`
  useEffect(() => {
    const legacyEmployee = searchParams?.get('employee');
    if (legacyEmployee && !searchParams?.get('employee_id')) {
      patchUrl({ employee_id: legacyEmployee }, ['employee']);
    }
  }, [searchParams, patchUrl]);

  // Reset integrity sub-pages when company switches
  useEffect(() => {
    setIntegrityPages({});
  }, [crud.company]);

  const locationFilter = crud.filterValues?.location_id || '';
  const departmentFilter = crud.filterValues?.department_id || '';
  const focusEmployeeId =
    crud.filterValues?.employee_id || searchParams?.get('employee') || '';

  const invalidateAllHierarchyData = useCallback(() => {
    crud.refetch();
    queryClient.invalidateQueries({ queryKey: ['employee-hierarchy-graph'] });
    queryClient.invalidateQueries({ queryKey: ['employee-hierarchy-analytics'] });
    queryClient.invalidateQueries({ queryKey: ['employee-hierarchy-integrity'] });
  }, [crud, queryClient]);

  const {
    nodes: graphNodes,
    edges: graphEdges,
    stats: graphStats,
    loading: graphLoading,
    error: graphError,
    reload: reloadGraph,
  } = useHierarchyGraph({
    company: crud.company,
    departmentId: focusEmployeeId ? '' : departmentFilter,
    locationId: focusEmployeeId ? '' : locationFilter,
    employeeId: focusEmployeeId,
    direction,
    depth,
    includeInactive,
    enabled: Boolean(crud.company) && activeTab === 'graph',
  });

  const canAnalyze = Boolean(crud.can?.analysis);
  const analyticsEnabled = Boolean(crud.company && canAnalyze && activeTab === 'analytics');

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ['employee-hierarchy-analytics', crud.company || ''],
    queryFn: () => hierarchyApi.getAnalytics({ company_id: crud.company }),
    enabled: analyticsEnabled,
  });

  const {
    data: integrityData,
    isLoading: integrityLoading,
    isFetching: integrityFetching,
    refetch: refetchIntegrity,
  } = useQuery({
    queryKey: [
      'employee-hierarchy-integrity',
      crud.company || '',
      issuePageSize,
      integrityPages,
    ],
    queryFn: () =>
      hierarchyApi.getIntegrity({
        company_id: crud.company,
        issue_page_size: issuePageSize,
        ...Object.fromEntries(
          Object.entries(integrityPages).map(([k, page]) => [`${k}_page`, page])
        ),
      }),
    enabled: analyticsEnabled,
  });

  useEffect(() => {
    if (!integrityFetching) {
      setSectionLoading(null);
    }
  }, [integrityFetching]);

  const handleIntegritySectionPage = useCallback((sectionKey, page) => {
    setSectionLoading(sectionKey);
    setIntegrityPages((prev) => ({ ...prev, [sectionKey]: page }));
  }, []);

  const handleIssuePageSizeChange = useCallback((size) => {
    setIssuePageSize(size);
    setIntegrityPages({});
  }, []);

  const handleFocusEmployee = useCallback(
    (id) => {
      crud.handleFilterChange('employee_id', id || '');
    },
    [crud]
  );

  const handleClearFocus = useCallback(() => {
    patchUrl({ employee_id: undefined, employee: undefined });
  }, [patchUrl]);

  const handleViewEmployee = useCallback(
    (row) => {
      const targetId = row?.employee || row?.employee_id;
      if (!targetId) return;
      router.push(`/employees/${targetId}?tab=reporting`);
    },
    [router]
  );

  const handleOpenCreate = useCallback(() => {
    if (!crud.company) {
      showToast('Select a company first.', 'warning');
      return;
    }
    setEditingRecord(null);
    setModalError(null);
    lineModal.show();
  }, [crud.company, lineModal]);

  const handleOpenEdit = useCallback(
    (row) => {
      setEditingRecord(row);
      setModalError(null);
      lineModal.show();
    },
    [lineModal]
  );

  const handleSaveLine = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      setModalError(null);
      try {
        if (editingRecord) {
          await hierarchyApi.update(editingRecord.id, payload);
          showToast('Reporting line updated.', 'success');
        } else {
          await hierarchyApi.create(payload);
          showToast('Reporting line created.', 'success');
        }
        lineModal.hide();
        setEditingRecord(null);
        invalidateAllHierarchyData();
      } catch (err) {
        const msg = extractCleanError(err, 'Failed to save reporting line.');
        setModalError(msg);
        tryApplyStructuredErrors(err, form);
        showToast(msg, 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [editingRecord, lineModal, invalidateAllHierarchyData]
  );

  const handleDeactivate = useCallback(
    async (row) => {
      try {
        const result = await hierarchyApi.deactivate(row.id);
        showToast(result?.success || 'Reporting line deactivated.', 'success');
        invalidateAllHierarchyData();
      } catch (err) {
        showToast(extractCleanError(err, 'Failed to deactivate reporting line.'), 'danger');
      }
    },
    [invalidateAllHierarchyData]
  );

  const handleBulkAssign = useCallback(
    async (assignments, form) => {
      setSubmitting(true);
      setModalError(null);
      try {
        const result = await hierarchyApi.bulkAssign(assignments);
        showToast(result?.success || 'Reporting lines assigned.', 'success');
        bulkAssignModal.hide();
        invalidateAllHierarchyData();
      } catch (err) {
        const msg = extractCleanError(err, 'Bulk assign failed.');
        setModalError(msg);
        tryApplyStructuredErrors(err, form);
        showToast(msg, 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [bulkAssignModal, invalidateAllHierarchyData]
  );

  const handleReassignManager = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      setModalError(null);
      try {
        const result = await hierarchyApi.reassignManager(payload);
        showToast(result?.success || 'Direct reports reassigned.', 'success');
        reassignModal.hide();
        setPresetReassignManager('');
        invalidateAllHierarchyData();
      } catch (err) {
        const msg = extractCleanError(err, 'Reassignment failed.');
        setModalError(msg);
        tryApplyStructuredErrors(err, form);
        showToast(msg, 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [reassignModal, invalidateAllHierarchyData]
  );

  const tabs = useMemo(
    () => [
      {
        eventKey: 'graph',
        label: 'Org Chart',
        icon: 'solar:users-group-rounded-broken',
      },
      {
        eventKey: 'records',
        label: 'Reporting Lines',
        icon: 'solar:list-broken',
        badge: crud.pagination?.count || undefined,
      },
      ...(canAnalyze
        ? [
            {
              eventKey: 'analytics',
              label: 'Analytics & Integrity',
              icon: 'solar:chart-square-broken',
              badge: integrityData?.issue_count || undefined,
            },
          ]
        : []),
    ],
    [crud.pagination?.count, canAnalyze, integrityData?.issue_count]
  );

  const extraDrawerActions = crud.can?.update ? (
    <>
      <AppButton
        variant="outline-primary"
        size="sm"
        icon="solar:users-group-two-rounded-broken"
        onClick={() => {
          setModalError(null);
          bulkAssignModal.show();
        }}
        disabled={!crud.company}
        {...guideAnchor('employee-hierarchy.bulk-assign-button')}
      >
        Bulk Assign
      </AppButton>
      <AppButton
        variant="outline-primary"
        size="sm"
        icon="solar:transfer-horizontal-broken"
        onClick={() => {
          setModalError(null);
          setPresetReassignManager('');
          reassignModal.show();
        }}
        disabled={!crud.company}
        {...guideAnchor('employee-hierarchy.reassign-button')}
      >
        Reassign Manager
      </AppButton>
    </>
  ) : null;

  return (
    <>
      <div className="crud-page-viewport">
        {crud.apiError && (
          <Alert variant="danger" className="mb-3">
            {crud.apiError?.message || 'Failed to load employee hierarchy.'}
          </Alert>
        )}

        <div className="crud-mobile-sticky-controls">
          <CrudFilterPanel
            {...crud.filterProps}
            totalFilterCount={crud.totalFilterCount}
            guideId="employee-hierarchy.filters"
            guideFilterAliases={EMPLOYEE_HIERARCHY_CONFIG.guideFilterAliases}
            defaultCollapsed={Boolean(EMPLOYEE_HIERARCHY_CONFIG.defaultCollapsedFilters)}
          />

          <Row className="g-0 mb-1 mb-md-2 crud-action-row">
            <Col xs={12}>
              <CrudHeaderActions
                config={EMPLOYEE_HIERARCHY_CONFIG}
                guideId="employee-hierarchy.filters"
                hasFilters={crud.totalFilterCount > 0}
                activeFilterCount={crud.activeFilterCount}
                onResetFilters={crud.handleResetFilters}
                canCreate={Boolean(crud.can?.create)}
                onCreateClick={handleOpenCreate}
                createLabel={EMPLOYEE_HIERARCHY_CONFIG.createLabel}
                canAuditViewModel={Boolean(crud.can?.auditViewModel)}
                onOpenHistory={crud.recordActions?.modelHistoryModal?.show}
                extraActions={extraDrawerActions}
              />
            </Col>
          </Row>
        </div>

        <Card className="border-0 shadow-sm mt-2">
          <CardHeader className="p-0 bg-transparent border-0" {...guideAnchor('employee-hierarchy.tabs')}>
            <CardTabs
              tabs={tabs}
              activeKey={activeTab}
              onSelect={setActiveTab}
            />
          </CardHeader>

          <CardBody className="p-2 p-sm-3">
            {activeTab === 'graph' && (
              <div {...guideAnchor('employee-hierarchy.graph')}>
                <HierarchyGraphPanel
                  nodes={graphNodes}
                  edges={graphEdges}
                  stats={graphStats}
                  loading={graphLoading}
                  error={graphError}
                  focusEmployeeId={focusEmployeeId}
                  onFocusEmployee={handleFocusEmployee}
                  onOpenProfile={(id) => router.push(`/employees/${id}?tab=reporting`)}
                  onClearFocus={handleClearFocus}
                  direction={direction}
                  onDirectionChange={setDirection}
                  depth={depth}
                  onDepthChange={setDepth}
                  includeInactive={includeInactive}
                  onIncludeInactiveChange={setIncludeInactive}
                  company={crud.company}
                  onRefresh={reloadGraph}
                />
              </div>
            )}

            {activeTab === 'records' && (
              <SmartTableSection
                title="Reporting Lines"
                titleIcon="solar:list-broken"
                columns={columns}
                actions={EMPLOYEE_HIERARCHY_CONFIG.listActions}
                can={crud.can}
                guideId="employee-hierarchy.list"
                {...crud.tableProps}
                getRowUrl={(row) =>
                  row?.employee ? `/employees/${row.employee}?tab=reporting` : null
                }
                onRowClick={handleViewEmployee}
                onView={handleViewEmployee}
                onEdit={handleOpenEdit}
                onDelete={crud.recordActions.openDelete}
                onHistory={crud.recordActions.openHistory}
                actionHandlers={{
                  graph: (row) =>
                    setGraphModalEmployee({
                      id: row?.employee,
                      name: row?.employee_full_name,
                    }),
                  deactivate: handleDeactivate,
                }}
                rowClassName="entity-list-row cursor-pointer"
                emptyText={EMPLOYEE_HIERARCHY_CONFIG.emptyText}
                selectCompanyText="Select a company to view reporting lines."
              />
            )}

            {activeTab === 'analytics' && canAnalyze && (
              <>
                <div {...guideAnchor('employee-hierarchy.analytics')}>
                  <HierarchyAnalyticsCards
                    analytics={analyticsData}
                    loading={analyticsLoading}
                  />
                </div>
                <div className="mt-4" {...guideAnchor('employee-hierarchy.integrity')}>
                  <HierarchyIntegrityPanel
                    integrity={integrityData}
                    loading={integrityLoading && !sectionLoading}
                    sectionLoading={sectionLoading}
                    onRefresh={() => refetchIntegrity()}
                    canUpdate={Boolean(crud.can?.update)}
                    pages={integrityPages}
                    onSectionPageChange={handleIntegritySectionPage}
                    issuePageSize={issuePageSize}
                    onIssuePageSizeChange={handleIssuePageSizeChange}
                    onFixManager={(managerId) => {
                      setPresetReassignManager(managerId || '');
                      setModalError(null);
                      reassignModal.show();
                    }}
                  />
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </div>

      <HierarchyLineModal
        show={lineModal.open}
        onHide={() => {
          lineModal.hide();
          setEditingRecord(null);
          setModalError(null);
        }}
        onSubmit={handleSaveLine}
        company={crud.company}
        record={editingRecord}
        submitting={submitting}
        error={modalError}
      />

      <BulkAssignManagerModal
        show={bulkAssignModal.open}
        onHide={() => {
          bulkAssignModal.hide();
          setModalError(null);
        }}
        onSubmit={handleBulkAssign}
        company={crud.company}
        submitting={submitting}
        error={modalError}
      />

      <ReassignManagerModal
        show={reassignModal.open}
        onHide={() => {
          reassignModal.hide();
          setPresetReassignManager('');
          setModalError(null);
        }}
        onSubmit={handleReassignManager}
        company={crud.company}
        presetFromManagerId={presetReassignManager}
        submitting={submitting}
        error={modalError}
      />

      <EmployeeGraphModal
        show={Boolean(graphModalEmployee)}
        onHide={() => setGraphModalEmployee(null)}
        company={crud.company}
        employeeId={graphModalEmployee?.id}
        employeeName={graphModalEmployee?.name}
      />

      <ModuleActionModals recordActions={crud.recordActions} />
    </>
  );
}

export default function EmployeeHierarchyPage() {
  return (
    <CrudWorkbenchPage
      config={EMPLOYEE_HIERARCHY_CONFIG}
      companyScope={false}
      filterContainer={false}
    >
      <EmployeeHierarchyWorkbench />
    </CrudWorkbenchPage>
  );
}
