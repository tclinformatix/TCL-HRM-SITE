'use client';

import { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  CrudDetailsPage,
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import StatusBadge from '@/components/planning/StatusBadge';
import useModuleUtils from '@/hooks/useModuleUtils';
import formatDate from '@/utils/formatDate';
import { formatCeil3Decimals } from '@/utils/numberFormatter';
import { riskResponseApi } from '../../../../_features/risk/utils/riskApi';
import ResponsesModal from '../../../../_features/risk/components/modals/ResponsesModal';

const kindBadgeClass = (kind) =>
  kind === 'mitigation'
    ? 'bg-soft-success text-success'
    : kind === 'contingency'
      ? 'bg-soft-warning text-warning'
      : 'bg-soft-info text-info';

export default function RiskResponseDetailPage() {
  const params = useParams();
  const router = useRouter();

  const projectCode = decodeURIComponent(params.code || '');
  const riskId = params.id;
  const responseId = params.responseId;

  const {
    response_kinds = {},
    effectiveness = {},
    employee = [],
  } = useModuleUtils(
    riskResponseApi.utils,
    {
      response_kinds: { default: {}, deps: [projectCode] },
      effectiveness: { default: {}, deps: [projectCode] },
      employee: { default: [], deps: [projectCode] },
    },
    { skipMount: true }
  );

  const backUrl = `/planning-forecasting/projects/${encodeURIComponent(projectCode)}/risks/${riskId}`;

  const config = useMemo(
    () =>
      defineModuleConfig(FEATURE_KEYS.RISK_MANAGEMENT, {
        title: 'Risk Response Details',
        subName: 'Planning & Forecasting',
        modelName: 'RiskResponse',
        queryKey: `planning-risk-response-${projectCode}-${riskId}`,
        basePath: backUrl,
        detailsFallbackUrl: backUrl,
        isHrm: false,
        detailsPermissions: [
          PERMISSIONS.VIEW,
          PERMISSIONS.CREATE,
          PERMISSIONS.UPDATE,
          PERMISSIONS.DELETE,
          PERMISSIONS.APPROVE,
          PERMISSIONS.AUDIT_VIEW,
        ],
      }),
    [projectCode, riskId, backUrl]
  );

  const api = useMemo(
    () => ({
      ...riskResponseApi,
      getById: async (recordId) => {
        const res = await riskResponseApi.get(recordId);
        return res?.data || res;
      },
      submit: (recordId) => riskResponseApi.submit(recordId),
      delete: (recordId) => riskResponseApi.remove(recordId),
      getHistory: (recordId) => riskResponseApi.getHistory(recordId),
    }),
    []
  );

  const isEditable = (r) =>
    ['not_submitted', 'rework'].includes(r?.approval_status);

  const actions = useMemo(
    () => [
      { key: DETAILS_ACTIONS.SUBMIT, permission: PERMISSIONS.APPROVE },
      { key: DETAILS_ACTIONS.EDIT, visible: isEditable },
      { key: DETAILS_ACTIONS.DELETE, visible: isEditable },
      DETAILS_ACTIONS.HISTORY,
    ],
    []
  );

  const sections = useMemo(
    () => (detail) => {
      if (!detail) return [];

      const emp = (employee || []).find(
        (e) => String(e.employee_id) === String(detail.owner)
      );
      const ownerLabel = detail.owner
        ? emp
          ? `${emp.employee_full_name} (${emp.employee_id})`
          : detail.owner
        : '—';

      const kindLabel = detail.response_kind
        ? response_kinds[detail.response_kind] || detail.response_kind
        : '—';

      const effectivenessLabel = detail.effectiveness
        ? effectiveness[detail.effectiveness] || detail.effectiveness
        : '—';

      return [
        {
          key: 'specs',
          title: 'Response Specifications',
          icon: 'solar:shield-check-broken',
          fields: [
            {
              key: 'response_kind',
              label: 'Kind',
              value: detail.response_kind,
              xl: 3,
              lg: 3,
              md: 6,
              render: (v) => (
                <span
                  className={`badge ${kindBadgeClass(v)} border text-capitalize px-2 py-1`}
                >
                  {kindLabel}
                </span>
              ),
            },
            { key: 'owner', label: 'Owner', value: ownerLabel, xl: 3, lg: 3, md: 6 },
            {
              key: 'due_date',
              label: 'Due Date',
              value: detail.due_date ? formatDate(detail.due_date) : '—',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'status',
              label: 'Status',
              value: detail.status,
              xl: 3,
              lg: 3,
              md: 6,
              render: (v) => <StatusBadge value={v} />,
            },
            {
              key: 'cost_estimate',
              label: 'Cost Estimate',
              value:
                detail.cost_estimate != null
                  ? formatCeil3Decimals(detail.cost_estimate)
                  : '—',
              fontMonospace: true,
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'effectiveness',
              label: 'Effectiveness',
              value: effectivenessLabel,
              className: 'text-capitalize',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'approval_status',
              label: 'Approval Status',
              value: detail.approval_status,
              xl: 3,
              lg: 3,
              md: 6,
              render: (v) => <StatusBadge value={v} />,
            },
            {
              key: 'approved_at',
              label: 'Approved At',
              value: detail.approved_at ? formatDate(detail.approved_at) : '—',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'created_by',
              label: 'Created By',
              value: detail.created_by || '—',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'created_at',
              label: 'Created At',
              value: detail.created_at ? formatDate(detail.created_at) : '—',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'updated_at',
              label: 'Last Updated',
              value: detail.updated_at ? formatDate(detail.updated_at) : '—',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'trigger_condition',
              label: 'Trigger Condition',
              value: detail.trigger_condition,
              type: 'textBlock',
              col: 12,
              hidden: !detail.trigger_condition,
            },
            {
              key: 'action_description',
              label: 'Action Description',
              value: detail.action_description,
              type: 'textBlock',
              col: 12,
            },
          ],
        },
      ];
    },
    [employee, response_kinds, effectiveness]
  );

  return (
    <CrudDetailsPage
      config={config}
      api={api}
      recordId={responseId}
      actions={actions}
      title="Response Details"
      subtitle={(doc) => {
        if (!doc) return 'Planning & Forecasting';
        const kindLabel = doc.response_kind
          ? response_kinds[doc.response_kind] || doc.response_kind
          : '—';
        return (
          <span className="d-flex flex-wrap align-items-center gap-2 mt-1">
            {doc.risk_ref && (
              <span className="text-muted fw-semibold">
                Risk: {doc.risk_ref}
              </span>
            )}
            <span
              className={`badge ${kindBadgeClass(doc.response_kind)} border text-capitalize px-2 py-1`}
            >
              {kindLabel}
            </span>
            <StatusBadge value={doc.approval_status} />
          </span>
        );
      }}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      sections={sections}
      onDeleteSuccess={() => router.push(backUrl)}
      extraModals={({ record, can, editModal, reload }) => (
        <ResponsesModal
          show={editModal.open}
          onHide={editModal.hide}
          riskId={riskId}
          record={record}
          can={can}
          projectCode={projectCode}
          onSuccess={reload}
        />
      )}
    />
  );
}
