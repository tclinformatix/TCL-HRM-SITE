'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Card } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
  showToast,
  useModal,
} from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import { formatMoney } from '@/utils/numberFormatter';
import {
  budgetApi,
  lineApi,
  versionApi,
} from '../../_features/budget/utils/budgetApi';
import LineModal from '../../_features/budget/components/modals/LineModal';
import VersionModal from '../../_features/budget/components/modals/VersionModal';
import SyncActualsModal from '../../_features/budget/components/modals/SyncActualsModal';
import BudgetLinesTable from '../../_features/budget/components/tables/BudgetLinesTable';

function BudgetVersionLinesSection({
  versionId,
  projectCode,
  detail,
  can,
  reloadVersion,
  reloadTick,
}) {
  const [lines, setLines] = useState({ results: [], count: 0 });
  const [linesLoading, setLinesLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [editingLine, setEditingLine] = useState(null);
  const [budget, setBudget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const lineModal = useModal();
  const isDraft = detail?.status?.toLowerCase() === 'draft';

  const loadLines = useCallback(async () => {
    if (!versionId) return;
    setLinesLoading(true);
    try {
      const data = await lineApi.list(versionId, { page, page_size: pageSize });
      setLines(data || { results: [], count: 0 });
    } catch (err) {
      showToast(err?.message || 'Failed to load lines.', 'danger');
    } finally {
      setLinesLoading(false);
    }
  }, [versionId, page, pageSize]);

  useEffect(() => {
    loadLines();
  }, [loadLines, reloadTick]);

  useEffect(() => {
    if (!detail?.budget) return;
    budgetApi
      .get(detail.budget)
      .then((res) => setBudget(res?.data || res))
      .catch(() => {});
  }, [detail?.budget]);

  const handleConfirmDeleteLine = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await lineApi.remove(deleteTarget.id);
      showToast('Line removed.', 'success');
      setDeleteTarget(null);
      await Promise.all([loadLines(), reloadVersion?.()]);
    } catch (err) {
      showToast(err?.message || 'Failed to remove line.', 'danger');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Card className="border shadow-sm mb-3">
        <Card.Header className="bg-light-subtle d-flex align-items-center justify-content-between py-2 border-bottom">
          <h6 className="mb-0 fw-semibold text-primary">
            Budget Lines ({lines?.count ?? 0})
          </h6>
          {isDraft && can?.update && (
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={() => {
                setEditingLine(null);
                lineModal.show();
              }}
            >
              Add Line
            </AppButton>
          )}
        </Card.Header>
        <Card.Body className="p-0">
          <BudgetLinesTable
            lines={lines}
            linesLoading={linesLoading}
            isDraft={isDraft}
            can={can}
            onEdit={(row) => {
              setEditingLine(row);
              lineModal.show();
            }}
            onDelete={(row) => setDeleteTarget(row)}
            onPageChange={(p) => setPage(p)}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPage(1);
            }}
          />
        </Card.Body>
      </Card>

      {lineModal.open && (
        <LineModal
          show={lineModal.open}
          onHide={lineModal.hide}
          versionId={versionId}
          record={editingLine}
          projectCode={projectCode}
          defaultScheduleId={budget?.linked_schedule}
          onSuccess={() => {
            loadLines();
            reloadVersion?.();
          }}
        />
      )}

      <ActionConfirmModal
        show={Boolean(deleteTarget)}
        onHide={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteLine}
        actionName="Delete Budget Line"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message={`Are you sure you want to delete the budget line "${deleteTarget?.description || ''}"?`}
        submitting={deleting}
      />
    </>
  );
}

export default function BudgetVersionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const projectCode = decodeURIComponent(params.code || '');
  const id = params.id;

  const [linesReloadTick, setLinesReloadTick] = useState(0);
  const [syncingActuals, setSyncingActuals] = useState(false);
  const syncActualsModal = useModal();

  const { version_type = {} } = useModuleUtils(
    versionApi.utils,
    { version_type: { default: {}, deps: [projectCode] } },
    { skipMount: true }
  );

  const versionTypeOptions = useOpt(version_type);

  const backUrl = `/planning-forecasting/projects/${encodeURIComponent(projectCode)}?tab=budget`;
  const queryKey = `planning-budget-version-${projectCode}`;

  const config = useMemo(
    () =>
      defineModuleConfig(FEATURE_KEYS.BUDGET_PLANNING, {
        title: 'Budget Version Details',
        subName: 'Planning & Forecasting',
        modelName: 'budgetversion',
        queryKey,
        basePath: backUrl,
        detailsFallbackUrl: backUrl,
        isHrm: false,
        detailsPermissions: [
          PERMISSIONS.VIEW,
          PERMISSIONS.CREATE,
          PERMISSIONS.UPDATE,
          PERMISSIONS.DELETE,
          'freeze',
          PERMISSIONS.REVISE,
          'sync-actuals',
          PERMISSIONS.AUDIT_VIEW,
          PERMISSIONS.AUDIT_VIEW_MODEL,
        ],
      }),
    [queryKey, backUrl]
  );

  const api = useMemo(
    () => ({
      ...versionApi,
      getById: async (recordId) => {
        const res = await versionApi.get(recordId);
        return res?.data || res;
      },
      submit: (recordId) => versionApi.submit(recordId),
      delete: (recordId) => versionApi.remove(recordId),
      getHistory: (recordId) => versionApi.history(recordId),
    }),
    []
  );

  const handleFreeze = useCallback(async () => {
    try {
      await versionApi.freeze(id);
      showToast('Version frozen successfully.', 'success');
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      setLinesReloadTick((t) => t + 1);
    } catch (err) {
      showToast(err?.message || 'Failed to freeze version.', 'danger');
      throw err;
    }
  }, [id, queryClient, queryKey]);

  const handleRevise = useCallback(async () => {
    try {
      const r = await versionApi.createRevision(id);
      showToast('Revision created successfully.', 'success');
      const nid = (r?.data || r)?.id;
      if (nid) {
        router.push(
          `/planning-forecasting/projects/${encodeURIComponent(projectCode)}/budget-versions/${nid}`
        );
      } else {
        queryClient.invalidateQueries({ queryKey: [queryKey] });
      }
    } catch (err) {
      showToast(err?.message || 'Failed to create revision.', 'danger');
      throw err;
    }
  }, [id, projectCode, router, queryClient, queryKey]);

  const actions = useMemo(
    () => [
      { key: DETAILS_ACTIONS.SUBMIT, permission: PERMISSIONS.UPDATE },
      {
        key: 'freeze',
        label: 'Freeze',
        icon: 'solar:lock-broken',
        variant: 'soft-success',
        placement: 'primary',
        permission: 'freeze',
        visible: (r) => Boolean(r?.can_freeze),
        confirm: {
          title: 'Freeze Version',
          actionName: 'Freeze',
          variant: 'success',
          icon: 'solar:lock-broken',
          message:
            'Are you sure you want to freeze this budget version? Edits will be locked.',
          irreversible: true,
        },
        handler: handleFreeze,
      },
      {
        key: 'sync_actuals',
        label: 'Sync Actuals',
        icon: 'solar:refresh-broken',
        variant: 'soft-secondary',
        placement: 'primary',
        permission: 'sync-actuals',
        visible: (r) =>
          ['frozen', 'approved'].includes(r?.status?.toLowerCase()),
        onClick: () => syncActualsModal.show(),
      },
      {
        key: 'revise_version',
        label: 'Revise',
        icon: 'solar:copy-broken',
        variant: 'soft-warning',
        placement: 'primary',
        permission: PERMISSIONS.REVISE,
        visible: (r) => Boolean(r?.is_baseline),
        confirm: {
          title: 'Create Revision',
          actionName: 'Revise',
          variant: 'warning',
          icon: 'solar:copy-broken',
          message:
            'Are you sure you want to create a new draft revision from this version?',
          irreversible: false,
        },
        handler: handleRevise,
      },
      {
        key: DETAILS_ACTIONS.EDIT,
        visible: (r) => r?.status?.toLowerCase() === 'draft',
      },
      {
        key: DETAILS_ACTIONS.DELETE,
        visible: (r) => r?.status?.toLowerCase() === 'draft',
      },
      DETAILS_ACTIONS.HISTORY,
    ],
    [handleFreeze, handleRevise, syncActualsModal]
  );

  const sections = useMemo(
    () => (detail) => {
      if (!detail) return [];
      return [
        {
          key: 'specs',
          title: 'Version Specifications',
          icon: 'solar:wallet-money-broken',
          fields: [
            {
              key: 'version_no',
              label: 'Version Number',
              value: `v${detail.version_no}`,
              type: 'code',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'version_type',
              label: 'Version Type',
              value: detail.version_type,
              className: 'text-capitalize',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'total_planned_cost',
              label: 'Total Planned Cost',
              value: detail.total_planned_cost
                ? formatMoney(detail.total_planned_cost)
                : '—',
              fontMonospace: true,
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'contingency_amount',
              label: 'Contingency Amount',
              value: detail.contingency_amount
                ? formatMoney(detail.contingency_amount)
                : '—',
              fontMonospace: true,
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'is_baseline',
              label: 'Is Baseline',
              value: detail.is_baseline ? 'Yes' : 'No',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'is_current',
              label: 'Is Current',
              value: detail.is_current ? 'Yes' : 'No',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'created_at',
              label: 'Created At',
              value: detail.created_at
                ? new Date(detail.created_at).toLocaleString()
                : '—',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'updated_at',
              label: 'Last Updated',
              value: detail.updated_at
                ? new Date(detail.updated_at).toLocaleString()
                : '—',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'description',
              label: 'Description',
              value: detail.description,
              type: 'textBlock',
              col: 12,
            },
          ],
        },
      ];
    },
    []
  );

  return (
    <CrudDetailsPage
      config={config}
      api={api}
      recordId={id}
      actions={actions}
      title={(doc) =>
        doc
          ? `v${doc.version_no} · ${doc.budget_title || 'Budget Version'}`
          : 'Budget Version Details'
      }
      subtitle={(doc) =>
        doc ? (
          <div className="d-flex align-items-center gap-2 mt-1">
            {doc.is_current && (
              <Badge bg="warning" className="text-dark fs-12 px-2 py-1">
                Current
              </Badge>
            )}
            {doc.is_baseline && (
              <Badge bg="info" className="text-white fs-12 px-2 py-1">
                Baseline
              </Badge>
            )}
            <span className="text-muted">Project {projectCode}</span>
          </div>
        ) : (
          'Planning & Forecasting'
        )
      }
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      sections={sections}
      onDeleteSuccess={() => router.push(backUrl)}
      afterSections={({ record: detail, can, reload }) =>
        detail ? (
          <BudgetVersionLinesSection
            versionId={id}
            projectCode={projectCode}
            detail={detail}
            can={can}
            reloadVersion={reload}
            reloadTick={linesReloadTick}
          />
        ) : null
      }
      extraModals={({ record, editModal, reload }) => (
        <>
          <VersionModal
            show={editModal.open}
            onHide={editModal.hide}
            budgetId={record?.budget}
            record={record}
            versionTypeOptions={versionTypeOptions}
            onSuccess={reload}
          />

          {syncActualsModal.open && (
            <SyncActualsModal
              show={syncActualsModal.open}
              onHide={syncActualsModal.hide}
              loading={syncingActuals}
              onConfirm={async (payload) => {
                syncActualsModal.hide();
                setSyncingActuals(true);
                try {
                  await versionApi.syncActuals(id, payload);
                  showToast('Actuals synchronized successfully.', 'success');
                  await reload();
                  setLinesReloadTick((t) => t + 1);
                } catch (err) {
                  showToast(
                    err?.message || 'Failed to synchronize actuals.',
                    'danger'
                  );
                } finally {
                  setSyncingActuals(false);
                }
              }}
            />
          )}
        </>
      )}
    />
  );
}
