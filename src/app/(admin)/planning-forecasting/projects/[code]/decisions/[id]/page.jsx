'use client';

import { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  CrudDetailsPage,
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
  formatDate,
} from '@/core';
import StatusBadge from '@/components/planning/StatusBadge';
import useOpt from '@/hooks/useOpt';
import {
  decisionApi,
  meetingApi,
  stakeholderApi,
} from '../../_features/stakeholder/utils/stakeholderApi';
import DecisionModal from '../../_features/stakeholder/components/modals/DecisionModal';

export default function DecisionDetailPage() {
  const params = useParams();
  const router = useRouter();

  const projectCode = decodeURIComponent(params.code || '');
  const id = params.id;

  const { data: utilsBundle } = useQuery({
    queryKey: ['planning-decision-detail-utils', projectCode],
    queryFn: async () => {
      const [decRes, meetRes, sthRes] = await Promise.all([
        decisionApi.utils(projectCode),
        meetingApi.utils(projectCode),
        stakeholderApi.utils(projectCode),
      ]);
      return {
        decisionUtils: decRes,
        meetingUtils: meetRes,
        stakeholderUtils: sthRes,
      };
    },
    enabled: Boolean(projectCode),
  });

  const decisionUtils = utilsBundle?.decisionUtils ?? null;
  const meetingUtils = utilsBundle?.meetingUtils ?? null;
  const stakeholderUtils = utilsBundle?.stakeholderUtils ?? null;

  const backUrl = `/planning-forecasting/projects/${encodeURIComponent(projectCode)}?tab=stakeholders&sub_tab=decisions`;

  const config = useMemo(
    () =>
      defineModuleConfig(FEATURE_KEYS.STAKEHOLDER_MANAGEMENT, {
        title: 'Decision Details',
        subName: 'Planning & Forecasting',
        modelName: 'Decision',
        queryKey: `planning-decision-${projectCode}`,
        basePath: backUrl,
        detailsFallbackUrl: backUrl,
        isHrm: false,
        detailsPermissions: [
          PERMISSIONS.VIEW,
          PERMISSIONS.CREATE,
          PERMISSIONS.UPDATE,
          PERMISSIONS.DELETE,
          PERMISSIONS.AUDIT_VIEW,
          PERMISSIONS.AUDIT_VIEW_MODEL,
        ],
      }),
    [projectCode, backUrl]
  );

  const api = useMemo(
    () => ({
      ...decisionApi,
      getById: async (recordId) => {
        const res = await decisionApi.get(recordId);
        return res?.data || res;
      },
      delete: (recordId) => decisionApi.remove(recordId),
      getHistory: (recordId) => decisionApi.getHistory(recordId),
    }),
    []
  );

  const actions = useMemo(
    () => [
      { key: DETAILS_ACTIONS.EDIT, visible: () => true },
      { key: DETAILS_ACTIONS.DELETE, visible: () => true },
      DETAILS_ACTIONS.HISTORY,
    ],
    []
  );

  // Options for editing modal
  const decisionTypeOptions = useOpt(decisionUtils?.decision_type_choice);
  const decisionStatusOptions = useOpt(decisionUtils?.decision_status_choice);
  const levelOptions = useOpt(decisionUtils?.risk_level);
  const meetingsOptions = useOpt(decisionUtils?.meetings, 'id', 'title');
  const portfolioOptions = useOpt(
    meetingUtils?.portfolio,
    'id',
    (p) => `${p.name} (${p.code})`
  );
  const programOptions = useOpt(
    meetingUtils?.program,
    'id',
    (p) => `${p.name} (${p.code})`
  );
  const employeeOptions = useOpt(
    stakeholderUtils?.employee,
    'employee_id',
    (e) => `${e.employee_full_name} (${e.employee_id})`
  );

  const sections = useMemo(
    () => (detail) => {
      if (!detail) return [];

      const decidedByEmp = stakeholderUtils?.employee?.find(
        (e) => String(e.employee_id) === String(detail.decided_by)
      );
      const decidedByName = detail.decided_by
        ? decidedByEmp
          ? `${decidedByEmp.employee_full_name} (${decidedByEmp.employee_id})`
          : detail.decided_by
        : '—';

      const port = meetingUtils?.portfolio?.find(
        (p) => String(p.id) === String(detail.portfolio)
      );
      const portfolioName = detail.portfolio
        ? port
          ? `${port.name} (${port.code})`
          : detail.portfolio
        : '—';

      const prog = meetingUtils?.program?.find(
        (p) => String(p.id) === String(detail.program)
      );
      const programName = detail.program
        ? prog
          ? `${prog.name} (${prog.code})`
          : detail.program
        : '—';

      const mt = decisionUtils?.meetings?.find(
        (m) => String(m.id) === String(detail.linked_meeting)
      );
      const meetingName = detail.linked_meeting
        ? mt
          ? mt.title
          : detail.linked_meeting
        : '—';

      const decisionTypeLabel = detail.decision_type
        ? decisionUtils?.decision_type_choice?.[detail.decision_type] ||
          detail.decision_type
        : '—';

      return [
        {
          key: 'info',
          title: 'Decision Information',
          icon: 'solar:document-text-broken',
          fields: [
            {
              key: 'decision_ref',
              label: 'Ref',
              value: detail.decision_ref,
              type: 'code',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'level',
              label: 'Level',
              value: detail.level,
              className: 'text-capitalize',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'decision_type',
              label: 'Type',
              value: decisionTypeLabel,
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
              key: 'portfolio',
              label: 'Portfolio',
              value: portfolioName,
              hidden: detail.level !== 'portfolio',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'program',
              label: 'Program',
              value: programName,
              hidden: detail.level !== 'program',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'project',
              label: 'Project',
              value: detail.project_name || detail.project,
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'decided_by',
              label: 'Decided By',
              value: decidedByName,
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'decision_date',
              label: 'Decision Date',
              value: detail.decision_date ? formatDate(detail.decision_date) : '—',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'linked_meeting',
              label: 'Linked Meeting',
              value: meetingName,
              xl: 3,
              lg: 3,
              md: 6,
            },
          ],
        },
        {
          key: 'specs',
          title: 'Specifications',
          icon: 'solar:notes-broken',
          fields: [
            {
              key: 'description',
              label: 'Description',
              value: detail.description,
              type: 'textBlock',
              col: 12,
            },
            {
              key: 'rationale',
              label: 'Rationale',
              value: detail.rationale,
              type: 'textBlock',
              col: 12,
            },
            {
              key: 'impact',
              label: 'Impact',
              value: detail.impact,
              type: 'textBlock',
              col: 12,
            },
          ],
        },
      ];
    },
    [decisionUtils, meetingUtils, stakeholderUtils]
  );

  return (
    <CrudDetailsPage
      config={config}
      api={api}
      recordId={id}
      actions={actions}
      title={(doc) => (doc ? `Decision · ${doc.title}` : 'Decision Details')}
      subtitle={projectCode ? `Project ${projectCode}` : 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      sections={sections}
      onDeleteSuccess={() => router.push(backUrl)}
      extraModals={({ record, editModal, reload }) => (
        <DecisionModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={record}
          onSuccess={reload}
          levelOptions={levelOptions}
          portfolioOptions={portfolioOptions}
          programOptions={programOptions}
          employeeOptions={employeeOptions}
          meetingsOptions={meetingsOptions}
          decisionTypeOptions={decisionTypeOptions}
          decisionStatusOptions={decisionStatusOptions}
        />
      )}
    />
  );
}
