'use client';

import { useCallback, useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  CrudDetailsPage,
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
  showToast,
} from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import formatDate from '@/utils/formatDate';
import KpiStrip from '@/components/planning/KpiStrip';
import { scopeApi } from '../../_features/scope/utils/scopeApi';
import BaselineModal from '../../_features/scope/components/BaselineModal';
import ScopeAndDeliverables from './components/ScopeAndDeliverables';

export default function BaselineDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const projectCode = decodeURIComponent(params.code || '');
  const id = params.id;

  const {
    deliverables: deliverablesLookup = {},
    scope_item_inclusions: inclusionLookup = {},
  } = useModuleUtils(
    scopeApi.getUtils,
    {
      deliverables: { default: {}, deps: [projectCode] },
      scope_item_inclusions: { default: {}, deps: [projectCode] },
    },
    { skipMount: true }
  );

  const deliverableTypeOptions = useOpt(deliverablesLookup);
  const inclusionOptions = useOpt(inclusionLookup);

  const backUrl = `/planning-forecasting/projects/${encodeURIComponent(projectCode)}?tab=scope`;
  const queryKey = `planning-baseline-${projectCode}`;

  const config = useMemo(
    () =>
      defineModuleConfig(FEATURE_KEYS.PLANNING_SCOPE, {
        title: 'Scope Baseline Details',
        subName: 'Planning & Forecasting',
        modelName: 'ScopeBaseline',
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
          PERMISSIONS.AUDIT_VIEW,
          PERMISSIONS.AUDIT_VIEW_MODEL,
        ],
      }),
    [queryKey, backUrl]
  );

  const api = useMemo(
    () => ({
      ...scopeApi,
      getById: async (recordId) => {
        const res = await scopeApi.getBaseline(recordId);
        return res?.data || res;
      },
      submit: (recordId) => scopeApi.submitBaseline(recordId),
      delete: (recordId) => scopeApi.removeBaseline(recordId),
      getHistory: (recordId) => scopeApi.baselineHistory(recordId),
    }),
    []
  );

  const handleFreeze = useCallback(async () => {
    try {
      await scopeApi.freezeBaseline(id);
      showToast('Baseline frozen successfully.', 'success');
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    } catch (err) {
      showToast(err?.message || 'Failed to freeze baseline.', 'danger');
      throw err;
    }
  }, [id, queryClient, queryKey]);

  const handleSetCurrent = useCallback(async () => {
    try {
      await scopeApi.setCurrent(id);
      showToast('Baseline set as current active version.', 'success');
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    } catch (err) {
      showToast(err?.message || 'Failed to set current baseline.', 'danger');
      throw err;
    }
  }, [id, queryClient, queryKey]);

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
          title: 'Freeze Baseline',
          actionName: 'Freeze',
          variant: 'success',
          icon: 'solar:lock-broken',
          message:
            'Are you sure you want to freeze this scope baseline? Edits will be locked and changes must be done via CR.',
          irreversible: true,
        },
        handler: handleFreeze,
      },
      {
        key: 'set_current',
        label: 'Set Current',
        icon: 'solar:check-circle-broken',
        variant: 'soft-info',
        placement: 'primary',
        permission: PERMISSIONS.UPDATE,
        visible: (r) => Boolean(r?.can_set_current),
        confirm: {
          title: 'Set Current Baseline',
          actionName: 'Set Current',
          variant: 'info',
          icon: 'solar:check-circle-broken',
          message:
            'Are you sure you want to set this baseline as the current active version?',
          irreversible: false,
        },
        handler: handleSetCurrent,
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
    [handleFreeze, handleSetCurrent]
  );

  const sections = useMemo(
    () => (detail) => {
      if (!detail) return [];
      return [
        {
          key: 'baseline',
          title: 'Baseline Details',
          icon: 'solar:layers-broken',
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
              key: 'title',
              label: 'Baseline Title',
              value: detail.title,
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'is_current',
              label: 'Active Status',
              value: detail.is_current,
              xl: 3,
              lg: 3,
              md: 6,
              render: (v) =>
                v ? (
                  <Badge
                    bg="success-subtle"
                    className="text-success border border-success-subtle py-1.5 px-2"
                  >
                    Active
                  </Badge>
                ) : (
                  <Badge
                    bg="secondary-subtle"
                    className="text-secondary border border-secondary-subtle py-1.5 px-2"
                  >
                    Inactive
                  </Badge>
                ),
            },
            {
              key: 'status',
              label: 'Approval Status',
              value: detail.status,
              xl: 3,
              lg: 3,
              md: 6,
              render: (v) => (
                <Badge
                  bg="light"
                  className="text-capitalize border text-dark fs-12"
                >
                  {v || '—'}
                </Badge>
              ),
            },
            {
              key: 'created_at',
              label: 'Created At',
              value: detail.created_at ? formatDate(detail.created_at) : '—',
              xl: 3,
              lg: 3,
              md: 6,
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
        doc ? `v${doc.version_no} · ${doc.title}` : 'Scope Baseline Details'
      }
      subtitle={(doc) =>
        doc ? (
          <div className="d-flex align-items-center gap-2 mt-1">
            {doc.is_current && (
              <Badge bg="warning" className="text-dark fs-12 px-2 py-1">
                Current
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
      beforeSections={({ record: detail }) => {
        if (!detail) return null;
        const items = detail.scope_items || [];
        const inclusion = (kind) =>
          items.filter((i) => (i.inclusion || '').toLowerCase() === kind).length;
        const effort = items.reduce(
          (sum, i) => sum + (Number(i.estimated_effort_hours) || 0),
          0
        );
        const summary = [
          {
            key: 'deliverables',
            label: 'Deliverables',
            value: (detail.deliverables || []).length,
            sub: 'Committed outputs',
            icon: 'solar:box-broken',
            variant: 'primary',
          },
          {
            key: 'in',
            label: 'In scope',
            value: inclusion('in_scope') || inclusion('in scope'),
            sub: 'Work that is included',
            icon: 'solar:check-circle-broken',
            variant: 'success',
          },
          {
            key: 'out',
            label: 'Out of scope',
            value: inclusion('out_of_scope') || inclusion('out of scope'),
            sub: 'Explicitly excluded',
            icon: 'solar:close-circle-broken',
            variant: 'danger',
          },
          {
            key: 'assumption',
            label: 'Assumptions',
            value: inclusion('assumption'),
            sub: 'Hold true or scope moves',
            icon: 'solar:question-circle-broken',
            variant: 'warning',
          },
          {
            key: 'effort',
            label: 'Estimated effort',
            value: effort ? `${effort.toLocaleString()} h` : '—',
            sub: 'Across all scope items',
            icon: 'solar:clock-circle-broken',
            variant: 'info',
          },
        ];
        return (
          <div className="mb-3">
            <KpiStrip items={summary} />
          </div>
        );
      }}
      afterSections={({ record: detail, can, reload }) =>
        detail ? (
          <div className="d-flex flex-column gap-3 mb-3">
            <ScopeAndDeliverables
              detail={detail}
              can={can}
              loadDetail={reload}
              deliverableTypeOptions={deliverableTypeOptions}
              inclusionOptions={inclusionOptions}
            />
          </div>
        ) : null
      }
      extraModals={({ record, editModal, reload }) => (
        <BaselineModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={record}
          onSuccess={reload}
        />
      )}
    />
  );
}
