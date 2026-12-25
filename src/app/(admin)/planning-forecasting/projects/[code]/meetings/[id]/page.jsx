'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, Spinner } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  HistoryViewModal,
  ModelHistoryButton,
  PERMISSIONS,
  RecordHistoryModal,
  TableView,
  defineModuleConfig,
  showToast,
  useActionConfirm,
  useModal,
  formatDate,
} from '@/core';
import StatusBadge from '@/components/planning/StatusBadge';
import useOpt from '@/hooks/useOpt';
import { safeHref } from '@/utils/safeNavigation';
import {
  actionItemApi,
  meetingApi,
  stakeholderApi,
} from '../../_features/stakeholder/utils/stakeholderApi';
import MeetingModal from '../../_features/stakeholder/components/modals/MeetingModal';
import ActionItemsModal from '../../_features/stakeholder/components/modals/ActionItemsModal';
import ActionItemDetailModal from '../../_features/stakeholder/components/modals/ActionItemDetailModal';
import useActionItemTableConfig from '../../_features/stakeholder/hooks/useActionItemTableConfig';
import { issueApi, riskApi } from '../../_features/risk/utils/riskApi';

function MeetingActionItemsSection({
  meeting,
  meetingId,
  projectCode,
  can,
  stakeholderUtils,
  risks,
  issues,
}) {
  const [selectedActionItem, setSelectedActionItem] = useState(null);
  const [selectedActionItemId, setSelectedActionItemId] = useState(null);
  const [historyFetchData, setHistoryFetchData] = useState(null);
  const [historyModelName, setHistoryModelName] = useState('');

  const actionItemModal = useModal();
  const actionItemDetailModal = useModal();
  const modelHistoryModal = useModal();
  const recordHistoryModal = useModal();
  const { triggerConfirm, confirmModalProps } = useActionConfirm();

  const openHistory = useCallback(
    (fetchData, modelName, isModel = false) => {
      setHistoryFetchData(() => fetchData);
      setHistoryModelName(modelName);
      if (isModel) {
        modelHistoryModal.show();
      } else {
        recordHistoryModal.show();
      }
    },
    [modelHistoryModal, recordHistoryModal]
  );

  const {
    data: actionItems = [],
    isLoading: actionItemsLoading,
    error: actionItemsError,
    refetch: loadActionItems,
  } = useQuery({
    queryKey: ['meeting-action-items', meetingId],
    queryFn: async () => {
      const res = await actionItemApi.list(meetingId);
      return res?.results || res || [];
    },
    enabled: Boolean(meetingId),
  });

  useEffect(() => {
    if (actionItemsError) {
      showToast(actionItemsError?.message || 'Failed to load action items.', 'danger');
    }
  }, [actionItemsError]);

  const { columns: actionItemColumns, actions: actionItemActions } =
    useActionItemTableConfig({
      can,
      stakeholderUtils,
      risks,
      issues,
      onView: (r) => {
        setSelectedActionItemId(r.id);
        actionItemDetailModal.show();
      },
      onEdit: (r) => {
        setSelectedActionItem(r);
        actionItemModal.show();
      },
      onDelete: (r) => {
        triggerConfirm({
          actionName: 'Delete',
          message:
            'Are you sure you want to permanently delete this action item?',
          variant: 'danger',
          onConfirm: async () => {
            try {
              await actionItemApi.remove(r.id);
              showToast('Action item removed.', 'success');
              loadActionItems();
            } catch (err) {
              showToast(
                err?.message || 'Failed to remove action item.',
                'danger'
              );
            }
          },
        });
      },
      onHistory: (r) => {
        openHistory(
          () => actionItemApi.getHistory(r.id),
          `Action Item: ${r.description}`,
          false
        );
      },
    });

  return (
    <>
      <Card className="border shadow-sm mb-3">
        <Card.Header className="bg-light-subtle d-flex align-items-center justify-content-between py-2 border-bottom">
          <h6 className="mb-0 fw-semibold text-primary">
            Action Items ({actionItems.length})
          </h6>
          <div className="d-flex align-items-center gap-2">
            {can?.create && (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={() => {
                  setSelectedActionItem(null);
                  actionItemModal.show();
                }}
              >
                Add Action Item
              </AppButton>
            )}
            <ModelHistoryButton
              show={can?.auditViewModel}
              onClick={() => {
                openHistory(
                  () => actionItemApi.getModelHistory(projectCode),
                  'Action Item Model History',
                  true
                );
              }}
            />
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          {actionItemsLoading ? (
            <div className="text-muted small p-3">
              <Spinner size="sm" animation="border" className="me-2" />
              Loading action items…
            </div>
          ) : actionItems.length === 0 ? (
            <div className="text-muted small p-3 text-center bg-light-subtle">
              No action items registered for this meeting.
            </div>
          ) : (
            <TableView
              data={actionItems}
              columns={actionItemColumns}
              actions={actionItemActions}
              can={can}
              emptyText="No action items registered for this meeting."
              bordered
              showSerial={false}
            />
          )}
        </Card.Body>
      </Card>

      <ActionItemsModal
        show={actionItemModal.open}
        onHide={actionItemModal.hide}
        meeting={meeting}
        projectCode={projectCode}
        record={selectedActionItem}
        onSuccess={loadActionItems}
      />

      <ActionItemDetailModal
        show={actionItemDetailModal.open}
        onHide={actionItemDetailModal.hide}
        actionItemId={selectedActionItemId}
        stakeholderUtils={stakeholderUtils}
        risks={risks}
        issues={issues}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={historyFetchData}
        modelName={historyModelName}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={recordHistoryModal.hide}
        fetchData={historyFetchData}
        modelName={historyModelName}
      />

      <ActionConfirmModal {...confirmModalProps} />
    </>
  );
}

export default function MeetingDetailPage() {
  const params = useParams();
  const router = useRouter();

  const projectCode = decodeURIComponent(params.code || '');
  const id = params.id;

  const { data: meetingBundle } = useQuery({
    queryKey: ['meeting-detail-lookups', projectCode],
    queryFn: async () => {
      const [meetRes, sthRes, riskRes, issueRes] = await Promise.all([
        meetingApi.utils(projectCode),
        stakeholderApi.utils(projectCode),
        riskApi.list(projectCode).catch(() => []),
        issueApi.list(projectCode).catch(() => []),
      ]);
      return {
        meetingUtils: meetRes,
        stakeholderUtils: sthRes,
        risks: riskRes?.results || riskRes || [],
        issues: issueRes?.results || issueRes || [],
      };
    },
    enabled: Boolean(projectCode),
  });

  const meetingUtils = meetingBundle?.meetingUtils ?? null;
  const stakeholderUtils = meetingBundle?.stakeholderUtils ?? null;
  const risks = meetingBundle?.risks || [];
  const issues = meetingBundle?.issues || [];

  const backUrl = `/planning-forecasting/projects/${encodeURIComponent(projectCode)}?tab=stakeholders&sub_tab=meetings`;

  const config = useMemo(
    () =>
      defineModuleConfig(FEATURE_KEYS.STAKEHOLDER_MANAGEMENT, {
        title: 'Meeting Details',
        subName: 'Planning & Forecasting',
        modelName: 'Meeting',
        queryKey: `planning-meeting-${projectCode}`,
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
      ...meetingApi,
      getById: async (recordId) => {
        const res = await meetingApi.get(recordId);
        return res?.data || res;
      },
      delete: (recordId) => meetingApi.remove(recordId),
      getHistory: (recordId) => meetingApi.getHistory(recordId),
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
  const meetingTypeOptions = useOpt(meetingUtils?.meeting_type);
  const meetingStatusOptions = useOpt(meetingUtils?.meeting_status);
  const levelOptions = useOpt(meetingUtils?.risk_level);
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

      const meetingTypeLabel = detail.meeting_type
        ? meetingUtils?.meeting_type?.[detail.meeting_type] ||
          detail.meeting_type
        : '—';

      const port = meetingUtils?.portfolio?.find(
        (p) => String(p.id) === String(detail.portfolio)
      );
      const portfolioLabel = detail.portfolio
        ? port
          ? `${port.name} (${port.code})`
          : detail.portfolio
        : '—';

      const prog = meetingUtils?.program?.find(
        (p) => String(p.id) === String(detail.program)
      );
      const programLabel = detail.program
        ? prog
          ? `${prog.name} (${prog.code})`
          : detail.program
        : '—';

      const emp = stakeholderUtils?.employee?.find(
        (e) => String(e.employee_id) === String(detail.organizer)
      );
      const organizerLabel = detail.organizer
        ? emp
          ? `${emp.employee_full_name} (${emp.employee_id})`
          : detail.organizer
        : '—';

      return [
        {
          key: 'info',
          title: 'Meeting Information',
          icon: 'solar:calendar-mark-broken',
          fields: [
            { key: 'title', label: 'Title', value: detail.title, xl: 4, lg: 4, md: 6 },
            {
              key: 'level',
              label: 'Level',
              value: detail.level,
              className: 'text-capitalize',
              xl: 4,
              lg: 4,
              md: 6,
            },
            {
              key: 'meeting_type',
              label: 'Type',
              value: meetingTypeLabel,
              xl: 4,
              lg: 4,
              md: 6,
            },
            {
              key: 'portfolio',
              label: 'Portfolio',
              value: portfolioLabel,
              hidden: detail.level !== 'portfolio',
              xl: 4,
              lg: 4,
              md: 6,
            },
            {
              key: 'program',
              label: 'Program',
              value: programLabel,
              hidden: detail.level !== 'program',
              xl: 4,
              lg: 4,
              md: 6,
            },
            {
              key: 'project',
              label: 'Project',
              value: detail.project_name || detail.project,
              xl: 4,
              lg: 4,
              md: 6,
            },
            {
              key: 'organizer',
              label: 'Organizer',
              value: organizerLabel,
              xl: 4,
              lg: 4,
              md: 6,
            },
            {
              key: 'duration_min',
              label: 'Duration',
              value: detail.duration_min
                ? `${detail.duration_min} minutes`
                : '—',
              xl: 4,
              lg: 4,
              md: 6,
            },
            {
              key: 'scheduled_at',
              label: 'Scheduled at',
              value: detail.scheduled_at ? formatDate(detail.scheduled_at) : '—',
              xl: 4,
              lg: 4,
              md: 6,
            },
            {
              key: 'location',
              label: 'Location',
              value: detail.location,
              xl: 4,
              lg: 4,
              md: 6,
            },
            {
              key: 'status',
              label: 'Status',
              value: detail.status,
              xl: 4,
              lg: 4,
              md: 6,
              render: (v) => <StatusBadge value={v} />,
            },
            {
              key: 'link',
              label: 'Link',
              value: detail.link,
              xl: 8,
              lg: 8,
              md: 12,
              render: (href) =>
                href ? (
                  <a
                    href={safeHref(href)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-decoration-underline text-primary fs-13"
                  >
                    {href}
                  </a>
                ) : (
                  '—'
                ),
            },
          ],
        },
        {
          key: 'agenda_minutes',
          title: 'Agenda & Minutes',
          icon: 'solar:notes-broken',
          fields: [
            {
              key: 'agenda',
              label: 'Agenda',
              value: detail.agenda,
              type: 'textBlock',
              col: 12,
            },
            {
              key: 'minutes',
              label: 'Minutes',
              value: detail.minutes,
              type: 'textBlock',
              col: 12,
            },
          ],
        },
      ];
    },
    [meetingUtils, stakeholderUtils]
  );

  return (
    <CrudDetailsPage
      config={config}
      api={api}
      recordId={id}
      actions={actions}
      title={(doc) => (doc ? `Meeting · ${doc.title}` : 'Meeting Details')}
      subtitle={projectCode ? `Project ${projectCode}` : 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      sections={sections}
      onDeleteSuccess={() => router.push(backUrl)}
      afterSections={({ record, can }) =>
        record ? (
          <MeetingActionItemsSection
            meeting={record}
            meetingId={id}
            projectCode={projectCode}
            can={can}
            stakeholderUtils={stakeholderUtils}
            risks={risks}
            issues={issues}
          />
        ) : null
      }
      extraModals={({ record, editModal, reload }) => (
        <MeetingModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={record}
          onSuccess={reload}
          meetingTypeOptions={meetingTypeOptions}
          meetingStatusOptions={meetingStatusOptions}
          levelOptions={levelOptions}
          portfolioOptions={portfolioOptions}
          programOptions={programOptions}
          employeeOptions={employeeOptions}
        />
      )}
    />
  );
}
