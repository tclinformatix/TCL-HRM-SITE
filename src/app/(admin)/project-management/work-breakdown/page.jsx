'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Card, CardBody, CardHeader, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import {
  AnalyticsButton,
  AppButton,
  BulkJobHistoryModal,
  BulkUploadModal,
  CrudFilterPanel,
  CrudHeaderActions,
  guideAnchor,
  IconifyIcon,
  ModuleActionModals,
  ModuleGuard,
  PageTitle,
  showToast,
  useCrudList,
  useModal,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ExportButtons from '@/components/ui/ExportButtons';
import TreeTableView from '@/components/table/TreeTableView';
import { projectReportApi } from '../utils/projectReportApi';
import { workBreakdownApi, workBreakdownBulkApi } from './utils/workBreakdownApi';
import { WORK_BREAKDOWN_CONFIG } from './config/module.config';
import { useWorkBreakdownTableConfig } from './hooks/useWorkBreakdownTableConfig';
import WorkBreakdownStatsStrip from './components/WorkBreakdownStatsStrip';
import WorkBreakdownModal from './modals/WorkBreakdownModal';

function WorkBreakdownContent() {
  const [showStats, setShowStats] = useState(false);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);

  const crud = useCrudList(WORK_BREAKDOWN_CONFIG, workBreakdownApi, {
    onDeleteSuccess: () => {
      crud.refetch?.();
      setStatsRefreshKey((prev) => prev + 1);
    },
  });

  const { columns } = useWorkBreakdownTableConfig();

  // Tree state for lazy parent-child expansion
  const [items, setItems] = useState([]);
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [loadingIds, setLoadingIds] = useState(() => new Set());

  useEffect(() => {
    setItems((crud.records || []).map((wb) => ({ ...wb, level: 0 })));
    setExpandedIds(new Set());
    setLoadingIds(new Set());
  }, [crud.records]);

  const expandNode = useCallback(
    async (id, level) => {
      setLoadingIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      try {
        const res = await workBreakdownApi.get({
          company_id: crud.company,
          parent_id: id,
        });
        const children = Array.isArray(res) ? res : res?.results || [];
        const mappedChildren = children.map((c) => ({ ...c, level: level + 1 }));

        setItems((prev) => {
          const idx = prev.findIndex((item) => item.id === id);
          if (idx === -1) return prev;
          const updated = [...prev];
          updated.splice(idx + 1, 0, ...mappedChildren);
          return updated;
        });

        setExpandedIds((prev) => {
          const next = new Set(prev);
          next.add(id);
          return next;
        });
      } catch (err) {
        showToast(err?.message || 'Failed to load child breakdowns.', 'danger');
      } finally {
        setLoadingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    },
    [crud.company]
  );

  const collapseNode = useCallback((id, level) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });

    setItems((prev) => {
      const idx = prev.findIndex((item) => item.id === id);
      if (idx === -1) return prev;

      let count = 0;
      for (let i = idx + 1; i < prev.length; i++) {
        if (prev[i].level > level) {
          count++;
        } else {
          break;
        }
      }
      if (count === 0) return prev;
      const updated = [...prev];
      updated.splice(idx + 1, count);
      return updated;
    });
  }, []);

  // Modals
  const createModal = useModal();
  const editModal = useModal();
  const bulkUploadModal = useModal();
  const bulkHistoryModal = useModal();

  const [submitting, setSubmitting] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [preselect, setPreselect] = useState({
    project: '',
    projectLabel: '',
    workType: '',
    workTypeLabel: '',
    parent: '',
    parentLabel: '',
  });

  const handleOpenCreateRoot = useCallback(() => {
    setPreselect({
      project: crud.filterValues?.project_code || '',
      projectLabel: '',
      workType: crud.filterValues?.work_type_id || '',
      workTypeLabel: '',
      parent: '',
      parentLabel: '',
    });
    createModal.show();
  }, [createModal, crud.filterValues]);

  const handleOpenCreateChild = useCallback(
    async (row) => {
      try {
        const detail = await workBreakdownApi.getById(row.id);
        const projectCode = detail?.project?.project_code || '';
        const projectLabel = detail?.project?.project_name
          ? `${detail.project.project_name} (${projectCode})`
          : projectCode;
        setPreselect({
          project: projectCode,
          projectLabel,
          workType: String(detail?.work_type?.id || ''),
          workTypeLabel: detail?.work_type?.work_type || '',
          parent: String(row.id),
          parentLabel: detail?.code ? `${detail.name} (${detail.code})` : detail?.name || '',
        });
        createModal.show();
      } catch (err) {
        showToast(err?.message || 'Failed to load parent breakdown details.', 'danger');
      }
    },
    [createModal]
  );

  const handleOpenEdit = useCallback(
    async (row) => {
      try {
        const detail = await workBreakdownApi.getById(row.id);
        setEditRecord(detail);
        editModal.show();
      } catch (err) {
        showToast(err?.message || 'Failed to load breakdown details.', 'danger');
      }
    },
    [editModal]
  );

  const handleCreateSubmit = useCallback(
    async (payload) => {
      setSubmitting(true);
      try {
        await workBreakdownApi.create(payload);
        showToast('Work Breakdown created successfully.', 'success');
        createModal.hide();
        setStatsRefreshKey((prev) => prev + 1);
        crud.refetch?.();
      } catch (err) {
        showToast(err?.message || 'Failed to create work breakdown.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [createModal, crud]
  );

  const handleEditSubmit = useCallback(
    async (payload) => {
      if (!editRecord?.id) return;
      setSubmitting(true);
      try {
        await workBreakdownApi.update(editRecord.id, payload);
        showToast('Work Breakdown updated successfully.', 'success');
        editModal.hide();
        setEditRecord(null);
        crud.refetch?.();
      } catch (err) {
        showToast(err?.message || 'Failed to update work breakdown.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [crud, editModal, editRecord]
  );

  const handleRowClick = useCallback(
    (row, e) => {
      if (
        e?.target?.closest('button') ||
        e?.target?.closest('a') ||
        e?.target?.closest('.btn') ||
        e?.target?.closest('.RichActionDropdown') ||
        e?.target?.closest('.copy-btn')
      ) {
        return;
      }
      crud.recordActions?.handleView?.(row);
    },
    [crud.recordActions]
  );

  const tableActions = useMemo(
    () => [
      {
        key: 'create_child',
        title: 'Create Child Breakdown',
        icon: 'solar:add-folder-bold',
        variant: 'soft-success',
        visible: () => Boolean(crud.can?.create),
        onClick: handleOpenCreateChild,
      },
      {
        key: 'view',
        title: 'View Details',
        onClick: (row) => crud.recordActions?.handleView?.(row),
      },
      {
        key: 'edit',
        title: 'Edit Work Breakdown',
        visible: () => Boolean(crud.can?.update),
        onClick: handleOpenEdit,
      },
      {
        key: 'delete',
        title: 'Delete Work Breakdown',
        visible: (row) => Boolean(crud.can?.delete) && !row?.has_children,
        onClick: (row) => crud.recordActions?.deleteConfirmModal?.show(row),
      },
      {
        key: 'history',
        title: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => Boolean(crud.can?.auditView || crud.can?.auditViewModel),
        onClick: (row) => crud.recordActions?.recordHistoryModal?.show(row),
      },
    ],
    [crud.can, crud.recordActions, handleOpenCreateChild, handleOpenEdit]
  );

  const canBulk = Boolean(
    crud.can?.bulkUploadExcel || crud.can?.bulkUploadCsv || crud.can?.bulkUploadJson
  );

  const projectCode = crud.filterValues?.project_code || '';
  const workTypeId = crud.filterValues?.work_type_id || '';

  return (
    <ModuleGuard
      feature={WORK_BREAKDOWN_CONFIG.featureKey}
      loading={crud.initLoading}
      apiError={crud.apiError}
      onClearError={() => crud.setApiError?.(null)}
      subName={WORK_BREAKDOWN_CONFIG.subName}
      title={WORK_BREAKDOWN_CONFIG.title}
    >
      <PageTitle
        title={WORK_BREAKDOWN_CONFIG.title}
        subName={WORK_BREAKDOWN_CONFIG.subName}
        actions={
          <CrudHeaderActions
            config={WORK_BREAKDOWN_CONFIG}
            hasFilters={true}
            activeFilterCount={crud.activeFilterCount}
            onResetFilters={crud.handleResetFilters}
            canCreate={Boolean(crud.can?.create)}
            onCreateClick={handleOpenCreateRoot}
            createLabel="Create Breakdown"
            canAuditViewModel={Boolean(crud.can?.auditViewModel)}
            onOpenHistory={crud.recordActions?.modelHistoryModal?.show}
            canBulkUpload={canBulk}
            onBulkUpload={bulkUploadModal.show}
            onBulkHistory={bulkHistoryModal.show}
            bulkCan={crud.can}
            bulkDisabled={!crud.company}
            preActions={
              <AnalyticsButton show={showStats} onClick={() => setShowStats((prev) => !prev)} />
            }
            extraActions={
              <ExportButtons
                slug="work-breakdowns"
                companyId={crud.company}
                reportApi={projectReportApi}
                filters={{
                  project_code: projectCode || undefined,
                  work_type_id: workTypeId || undefined,
                  search: crud.searchText || undefined,
                }}
                canExport={crud.can?.export}
                disabled={!crud.company}
              />
            }
          />
        }
      />

      <Row>
        <Col xl={12}>
          <CrudFilterPanel
            {...crud.filterProps}
            guideId="work-breakdown.filters"
          />

          {crud.company && (
            <WorkBreakdownStatsStrip
              companyId={crud.company}
              projectCode={projectCode}
              isOpen={showStats}
              onClose={() => setShowStats(false)}
              refreshTrigger={statsRefreshKey}
            />
          )}

          <Card className="border shadow-sm mb-3" {...guideAnchor('work-breakdown.list')}>
            <CardHeader className="py-2 border-bottom bg-transparent">
              <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                <span className="fw-medium d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:folder-open-broken" className="fs-16 text-primary" />
                  Work Breakdown Tree
                  {crud.company && items.length > 0 && (
                    <Badge bg="soft-primary" text="primary" className="px-2 py-1">
                      {items.length} records
                    </Badge>
                  )}
                </span>

                <div style={{ maxWidth: 320, width: '100%' }}>
                  <InputGroup size="sm">
                    <InputGroup.Text className="bg-light border-end-0">
                      <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                    </InputGroup.Text>
                    <Form.Control
                      className="border-start-0 bg-light"
                      placeholder={WORK_BREAKDOWN_CONFIG.searchPlaceholder}
                      value={crud.searchText}
                      onChange={(e) => crud.setSearchText?.(e.target.value)}
                    />
                    {crud.searchText && (
                      <AppButton
                        variant="outline-secondary"
                        size="sm"
                        onClick={() => crud.setSearchText?.('')}
                      >
                        <IconifyIcon icon="solar:close-circle-broken" />
                      </AppButton>
                    )}
                  </InputGroup>
                </div>
              </div>
            </CardHeader>

            <CardBody className="p-0">
              {!crud.company ? (
                <div className="text-center py-5 text-muted">
                  <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                  <h5>No Company Selected</h5>
                  <p>Select a company to load work breakdowns.</p>
                </div>
              ) : crud.tableLoading ? (
                <div className="text-center py-5">
                  <Spinner animation="border" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </Spinner>
                  <p className="mt-2 text-muted">Loading work breakdowns...</p>
                </div>
              ) : items.length > 0 ? (
                <TreeTableView
                  data={items}
                  columns={columns}
                  actions={tableActions}
                  expandedIds={expandedIds}
                  loadingIds={loadingIds}
                  onToggleExpand={(row) => {
                    if (expandedIds.has(row.id)) {
                      collapseNode(row.id, row.level);
                    } else {
                      expandNode(row.id, row.level);
                    }
                  }}
                  onRowClick={handleRowClick}
                />
              ) : (
                <div className="text-center py-5 text-muted">
                  <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                  <h5>No Work Breakdowns Found</h5>
                  <p>
                    {projectCode
                      ? 'This project has no work breakdowns yet.'
                      : 'Create the first work breakdown to get started.'}
                  </p>
                  {crud.can?.create && (
                    <AppButton variant="primary" size="sm" onClick={handleOpenCreateRoot}>
                      <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                      Create Work Breakdown
                    </AppButton>
                  )}
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <WorkBreakdownModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={crud.company}
        preselectedProject={preselect.project}
        preselectedProjectLabel={preselect.projectLabel}
        preselectedWorkType={preselect.workType}
        preselectedWorkTypeLabel={preselect.workTypeLabel}
        preselectedParent={preselect.parent}
        preselectedParentLabel={preselect.parentLabel}
        onSubmit={handleCreateSubmit}
        submitting={submitting}
        guideId="work-breakdown.create"
      />

      <WorkBreakdownModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setEditRecord(null);
        }}
        record={editRecord}
        companyId={crud.company}
        onSubmit={handleEditSubmit}
        submitting={submitting}
        guideId="work-breakdown.edit"
      />

      {canBulk && (
        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          api={workBreakdownBulkApi}
          company={crud.company}
          can={crud.can}
          title="Bulk Upload Work Breakdowns"
          onCompleted={() => {
            setStatsRefreshKey((prev) => prev + 1);
            crud.refetch?.();
          }}
        />
      )}

      <BulkJobHistoryModal
        show={bulkHistoryModal.open}
        onHide={bulkHistoryModal.hide}
        api={workBreakdownBulkApi}
        company={crud.company}
        title="Work Breakdown Bulk Upload History"
      />

      <ModuleActionModals recordActions={crud.recordActions} />
    </ModuleGuard>
  );
}

export default function WorkBreakdownPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Work Breakdowns"
          message="Loading work breakdowns..."
        />
      }
    >
      <WorkBreakdownContent />
    </Suspense>
  );
}
