'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
  useModal,
} from '@/core';
import StatusBadge from '@/components/planning/StatusBadge';
import formatDate from '@/utils/formatDate';
import { formatMoney } from '@/utils/numberFormatter';
import { ncrApi } from '../../_features/quality/qualityApi';
import DispositionModal from '../../_features/quality/components/modals/DispositionModal';
import NcrModal from '../../_features/quality/components/modals/NcrModal';

const sevColor = (s) => {
  const low = s?.toLowerCase();
  if (['critical', 'blocker', 'high'].includes(low)) return 'danger';
  if (['major', 'medium'].includes(low)) return 'warning';
  if (['minor', 'cosmetic'].includes(low)) return 'primary';
  return 'secondary';
};

export default function NcrDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const projectCode = decodeURIComponent(params.code || '');
  const id = params.id;

  const [utilsData, setUtilsData] = useState(null);
  const [utilsLoading, setUtilsLoading] = useState(true);
  const dispoModal = useModal();

  useEffect(() => {
    if (!projectCode) return;
    setUtilsLoading(true);
    ncrApi
      .utils(projectCode)
      .then((res) => {
        if (res) setUtilsData(res);
      })
      .catch(() => {
        showToast('Failed to load quality standards and options.', 'danger');
      })
      .finally(() => setUtilsLoading(false));
  }, [projectCode]);

  const backUrl = `/planning-forecasting/projects/${encodeURIComponent(projectCode)}?tab=quality&sub_tab=ncrs`;
  const queryKey = `planning-ncr-${projectCode}`;

  const config = useMemo(
    () =>
      defineModuleConfig(FEATURE_KEYS.QUALITY_PLANNING, {
        title: 'NCR Details',
        subName: 'Quality Management',
        modelName: 'NCR',
        queryKey,
        basePath: backUrl,
        detailsFallbackUrl: backUrl,
        isHrm: false,
        detailsPermissions: [
          PERMISSIONS.VIEW,
          PERMISSIONS.CREATE,
          PERMISSIONS.UPDATE,
          PERMISSIONS.DELETE,
          PERMISSIONS.AUDIT_VIEW,
          PERMISSIONS.SUBMIT,
          PERMISSIONS.CLOSE,
        ],
      }),
    [queryKey, backUrl]
  );

  const api = useMemo(
    () => ({
      ...ncrApi,
      getById: async (recordId) => {
        const res = await ncrApi.get(recordId);
        return res?.data || res;
      },
      delete: (recordId) => ncrApi.remove(recordId),
      getHistory: (recordId) => ncrApi.history(recordId),
    }),
    []
  );

  const handleCloseNcr = useCallback(async () => {
    if (!id) return;
    try {
      await ncrApi.close(id);
      showToast('NCR closed successfully.', 'success');
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    } catch (err) {
      showToast(err?.message || 'Failed to close NCR.', 'danger');
      throw err;
    }
  }, [id, queryClient, queryKey]);

  const actions = useMemo(
    () => [
      {
        key: 'disposition',
        label: 'Disposition',
        icon: 'solar:clipboard-check-broken',
        variant: 'soft-info',
        placement: 'primary',
        permission: PERMISSIONS.SUBMIT,
        visible: (r) => Boolean(r?.can_submit && r?.status !== 'closed'),
        onClick: () => dispoModal.show(),
      },
      {
        key: 'close',
        label: 'Close',
        icon: 'solar:check-circle-broken',
        variant: 'soft-success',
        placement: 'primary',
        permission: PERMISSIONS.CLOSE,
        visible: (r) => Boolean(r && r.status !== 'closed'),
        confirm: {
          title: 'Close NCR',
          actionName: 'Close',
          variant: 'danger',
          icon: 'solar:close-circle-broken',
          message:
            'Are you sure you want to close this non-conformance report? This action cannot be undone.',
          irreversible: true,
        },
        handler: handleCloseNcr,
      },
      { key: DETAILS_ACTIONS.EDIT, visible: (r) => Boolean(r?.can_edit) },
      { key: DETAILS_ACTIONS.DELETE, visible: () => true },
      DETAILS_ACTIONS.HISTORY,
    ],
    [dispoModal, handleCloseNcr]
  );

  const sections = useMemo(
    () => (detail) => {
      if (!detail) return [];

      const severityLabel = detail.severity
        ? utilsData?.severity?.[detail.severity] || detail.severity
        : '—';

      const std = utilsData?.quality_standard?.find(
        (q) => String(q.id) === String(detail.standard)
      );
      const standardLabel = detail.standard
        ? std
          ? std.code
            ? `${std.code} · ${std.name}`
            : std.name
          : '—'
        : '—';

      const rcaLabel = detail.rca
        ? utilsData?.rca?.find((r) => String(r.id) === String(detail.rca))
            ?.root_cause || '—'
        : '—';

      const defectLabel = detail.linked_defect
        ? utilsData?.defects?.find(
            (d) => String(d.id) === String(detail.linked_defect)
          )?.title || '—'
        : '—';

      const entityLabel = detail.object_id
        ? utilsData?.contents?.find(
            (c) => String(c.id) === String(detail.object_id)
          )?.display_name || detail.object_id
        : '—';

      const dispositionLabel = detail.disposition
        ? utilsData?.disposition_choice?.[detail.disposition] ||
          (detail.disposition || '').replace(/_/g, ' ') ||
          '—'
        : '—';

      return [
        {
          key: 'general',
          title: 'General Information',
          icon: 'solar:shield-warning-broken',
          fields: [
            {
              key: 'ncr_ref',
              label: 'NCR Reference',
              value: detail.ncr_ref,
              type: 'code',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'severity',
              label: 'Severity',
              value: detail.severity,
              xl: 3,
              lg: 4,
              sm: 6,
              render: (v) =>
                v ? (
                  <Badge bg={sevColor(v)} className="text-capitalize">
                    {severityLabel}
                  </Badge>
                ) : (
                  '—'
                ),
            },
            {
              key: 'standard',
              label: 'Quality Standard',
              value: standardLabel,
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'status',
              label: 'Status',
              value: detail.status,
              xl: 3,
              lg: 4,
              sm: 6,
              render: (v) => <StatusBadge value={v} />,
            },
            {
              key: 'entity_type',
              label: 'Entity Type',
              value: detail.entity_type,
              className: 'text-capitalize',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'object_id',
              label: 'Associated Entity',
              value: entityLabel,
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'raised_by',
              label: 'Raised By',
              value: detail.raised_by_name
                ? `${detail.raised_by_name} (${detail.raised_by})`
                : detail.raised_by,
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'cost_of_nonconformance',
              label: 'Cost of Nonconformance',
              value:
                detail.cost_of_nonconformance != null
                  ? formatMoney(detail.cost_of_nonconformance)
                  : '—',
              fontMonospace: true,
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'created_at',
              label: 'Created At',
              value: detail.created_at ? formatDate(detail.created_at) : '—',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'updated_at',
              label: 'Updated At',
              value: detail.updated_at ? formatDate(detail.updated_at) : '—',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'closed_by',
              label: 'Closed By',
              value: detail.closed_by,
              hidden: detail.status !== 'closed',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'closed_at',
              label: 'Closed At',
              value: detail.closed_at ? formatDate(detail.closed_at) : '—',
              hidden: detail.status !== 'closed',
              xl: 3,
              lg: 4,
              sm: 6,
            },
          ],
        },
        {
          key: 'investigation',
          title: 'Investigation & Root Cause',
          icon: 'solar:magnifer-bug-broken',
          fields: [
            {
              key: 'description',
              label: 'Description',
              value: detail.description,
              type: 'textBlock',
              xl: 6,
              lg: 6,
              sm: 12,
            },
            {
              key: 'nonconformity_detail',
              label: 'Non-conformity Detail',
              value: detail.nonconformity_detail,
              type: 'textBlock',
              xl: 6,
              lg: 6,
              sm: 12,
            },
            {
              key: 'rca',
              label: 'Root Cause Analysis (RCA)',
              value: rcaLabel,
              xl: 4,
              lg: 4,
              sm: 6,
            },
            {
              key: 'linked_defect',
              label: 'Linked Defect',
              value: defectLabel,
              xl: 4,
              lg: 4,
              sm: 6,
            },
            {
              key: 'disposition',
              label: 'Disposition',
              value: dispositionLabel,
              xl: 4,
              lg: 4,
              sm: 6,
            },
          ],
        },
      ];
    },
    [utilsData]
  );

  return (
    <CrudDetailsPage
      config={config}
      api={api}
      recordId={id}
      actions={actions}
      title={(doc) =>
        doc ? `${doc.ncr_ref} · ${doc.description}` : 'NCR Details'
      }
      subtitle={(doc) => {
        if (!doc?.severity) return projectCode ? `Project ${projectCode}` : 'Quality Management';
        const sevLabel = utilsData?.severity?.[doc.severity] || doc.severity;
        return (
          <div className="d-flex align-items-center gap-2 mt-1">
            <Badge
              bg={sevColor(doc.severity)}
              className="text-capitalize fs-12 px-2 py-1"
            >
              {sevLabel}
            </Badge>
            {projectCode && <span className="text-muted">Project {projectCode}</span>}
          </div>
        );
      }}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      sections={sections}
      onDeleteSuccess={() => router.push(backUrl)}
      extraModals={({ record, editModal, reload }) => (
        <>
          <DispositionModal
            show={dispoModal.open}
            onHide={dispoModal.hide}
            ncr={record}
            projectCode={projectCode}
            utilsData={utilsData}
            utilsLoading={utilsLoading}
            onSuccess={reload}
          />

          <NcrModal
            show={editModal.open}
            onHide={editModal.hide}
            projectCode={projectCode}
            utilsData={utilsData}
            utilsLoading={utilsLoading}
            onSuccess={reload}
            ncr={record}
          />
        </>
      )}
    />
  );
}
