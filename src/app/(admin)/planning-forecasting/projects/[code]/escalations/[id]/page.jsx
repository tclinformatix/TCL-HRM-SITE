'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  CrudDetailsPage,
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import StatusBadge from '@/components/planning/StatusBadge';
import useOpt from '@/hooks/useOpt';
import formatDate from '@/utils/formatDate';
import { escalationApi } from '../../_features/stakeholder/utils/stakeholderApi';
import EscalationModal from '../../_features/stakeholder/components/modals/EscalationModal';

export default function EscalationDetailPage() {
  const params = useParams();
  const router = useRouter();

  const projectCode = decodeURIComponent(params.code || '');
  const id = params.id;

  const [escalationUtils, setEscalationUtils] = useState(null);
  const [linkedMeetingId, setLinkedMeetingId] = useState(null);

  useEffect(() => {
    if (!projectCode) return;
    escalationApi
      .utils(projectCode)
      .then((res) => {
        setEscalationUtils(res);
      })
      .catch(() => {});
  }, [projectCode]);

  useEffect(() => {
    if (!projectCode || !linkedMeetingId) return;
    escalationApi
      .utils(projectCode, linkedMeetingId)
      .then((meetingRes) => {
        if (meetingRes?.decision_logs) {
          setEscalationUtils((prev) => ({
            ...prev,
            decision_logs: meetingRes.decision_logs,
          }));
        }
      })
      .catch(() => {});
  }, [projectCode, linkedMeetingId]);

  const backUrl = `/planning-forecasting/projects/${encodeURIComponent(projectCode)}?tab=stakeholders&sub_tab=escalations`;

  const config = useMemo(
    () =>
      defineModuleConfig(FEATURE_KEYS.STAKEHOLDER_MANAGEMENT, {
        title: 'Escalation Details',
        subName: 'Planning & Forecasting',
        modelName: 'Escalation',
        queryKey: `planning-escalation-${projectCode}`,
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
      ...escalationApi,
      getById: async (recordId) => {
        const res = await escalationApi.get(recordId);
        const detail = res?.data || res;
        if (detail?.linked_meeting) {
          setLinkedMeetingId(detail.linked_meeting);
        }
        return detail;
      },
      delete: (recordId) => escalationApi.remove(recordId),
      getHistory: (recordId) => escalationApi.getHistory(recordId),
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
  const levelOptions = useOpt(escalationUtils?.risk_level);
  const severityOptions = useOpt(escalationUtils?.escalation_severity_choice);
  const employeeOptions = useOpt(
    escalationUtils?.employee,
    'employee_id',
    (e) => `${e.employee_full_name} (${e.employee_id})`
  );
  const meetingOptions = useOpt(escalationUtils?.meeting, 'id', 'title');
  const portfolioOptions = useOpt(
    escalationUtils?.portfolio,
    'id',
    (p) => `${p.name} (${p.code})`
  );
  const programOptions = useOpt(
    escalationUtils?.program,
    'id',
    (p) => `${p.name} (${p.code})`
  );

  const sections = useMemo(
    () => (detail) => {
      if (!detail) return [];

      const findEmp = (empId, explicitName) => {
        if (explicitName) return explicitName;
        if (!empId || !escalationUtils?.employee) return empId || '—';
        const emp = escalationUtils.employee.find(
          (e) => String(e.employee_id) === String(empId)
        );
        return emp ? `${emp.employee_full_name} (${emp.employee_id})` : empId;
      };

      const raisedByName = findEmp(detail.raised_by, detail.raised_by_name);
      const escalatedToName = findEmp(detail.escalated_to, detail.escalated_to_name);

      const port = escalationUtils?.portfolio?.find(
        (p) => String(p.id) === String(detail.portfolio)
      );
      const portfolioName =
        detail.portfolio_name ||
        (detail.portfolio
          ? port
            ? `${port.name} (${port.code})`
            : detail.portfolio
          : '—');

      const prog = escalationUtils?.program?.find(
        (p) => String(p.id) === String(detail.program)
      );
      const programName =
        detail.program_name ||
        (detail.program
          ? prog
            ? `${prog.name} (${prog.code})`
            : detail.program
          : '—');

      const mt = escalationUtils?.meeting?.find(
        (m) => String(m.id) === String(detail.linked_meeting)
      );
      const meetingName =
        detail.linked_meeting_title ||
        (detail.linked_meeting
          ? mt
            ? mt.title
            : detail.linked_meeting
          : '—');

      const dec = escalationUtils?.decision_logs?.find(
        (d) => String(d.id) === String(detail.linked_decision)
      );
      const decisionName =
        detail.linked_decision_title ||
        (detail.linked_decision
          ? dec
            ? dec.title
            : detail.linked_decision
          : '—');

      let targetLabel = '—';
      if (detail.level === 'portfolio') targetLabel = portfolioName;
      else if (detail.level === 'program') targetLabel = programName;
      else if (detail.level === 'project')
        targetLabel = detail.project_name || detail.project || '—';
      else if (detail.level === 'task')
        targetLabel = detail.task_name || detail.task || '—';

      const refCode = `ESC-${String(detail.id || '').substring(0, 4)}`;

      return [
        {
          key: 'info',
          title: 'Escalation Information',
          icon: 'solar:danger-triangle-broken',
          fields: [
            {
              key: 'ref',
              label: 'Ref',
              value: refCode,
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
              key: 'target_scope',
              label: 'Target Scope',
              value: targetLabel,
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
              key: 'severity',
              label: 'Severity',
              value: detail.severity,
              className: 'text-capitalize',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'raised_by',
              label: 'Raised By',
              value: raisedByName,
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'escalated_to',
              label: 'Escalated To',
              value: escalatedToName,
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
              key: 'linked_meeting',
              label: 'Linked Meeting',
              value: meetingName,
              xl: 6,
              lg: 6,
              md: 6,
            },
            {
              key: 'linked_decision',
              label: 'Linked Decision',
              value: decisionName,
              xl: 6,
              lg: 6,
              md: 6,
            },
          ],
        },
        {
          key: 'reason_resolution',
          title: 'Reason & Resolution',
          icon: 'solar:notes-broken',
          fields: [
            {
              key: 'reason',
              label: 'Reason',
              value: detail.reason,
              type: 'textBlock',
              col: 12,
            },
            {
              key: 'resolution',
              label: 'Resolution',
              value: detail.resolution,
              type: 'textBlock',
              col: 12,
              hidden: detail.status !== 'resolved',
            },
            {
              key: 'resolved_at',
              label: 'Resolved At',
              value: detail.resolved_at ? formatDate(detail.resolved_at) : '—',
              col: 12,
              hidden: detail.status !== 'resolved',
            },
          ],
        },
      ];
    },
    [escalationUtils]
  );

  return (
    <CrudDetailsPage
      config={config}
      api={api}
      recordId={id}
      actions={actions}
      title={(doc) =>
        doc
          ? `Escalation · ESC-${String(doc.id || '').substring(0, 4)}`
          : 'Escalation Details'
      }
      subtitle={projectCode ? `Project ${projectCode}` : 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      sections={sections}
      onDeleteSuccess={() => router.push(backUrl)}
      extraModals={({ record, editModal, reload }) => (
        <EscalationModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={record}
          onSuccess={reload}
          levelOptions={levelOptions}
          severityOptions={severityOptions}
          employeeOptions={employeeOptions}
          meetingOptions={meetingOptions}
          portfolioOptions={portfolioOptions}
          programOptions={programOptions}
        />
      )}
    />
  );
}
