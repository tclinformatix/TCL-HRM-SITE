'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Card, Spinner } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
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
  useModal,
} from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import formatDate from '@/utils/formatDate';
import { formatMoney } from '@/utils/numberFormatter';
import { riskApi, riskResponseApi } from '../../_features/risk/utils/riskApi';
import { useResponsesTableConfig } from '../../_features/risk/hooks/useResponsesTableConfig';
import ResponsesModal from '../../_features/risk/components/modals/ResponsesModal';
import RiskModal from '../../_features/risk/components/modals/RiskModal';

const scoreVariant = (s) =>
  s >= 15 ? 'danger' : s >= 8 ? 'warning' : s > 0 ? 'success' : 'secondary';

function RiskResponsesSection({
  risk,
  riskId,
  projectCode,
  can,
  employeeOptions,
}) {
  const router = useRouter();
  const [responses, setResponses] = useState([]);
  const [responsesLoading, setResponsesLoading] = useState(false);
  const [responseUtils, setResponseUtils] = useState({
    response_kinds: {},
    effectiveness: {},
    status: {},
    companies: [],
    employee: [],
  });
  const [historyFetchData, setHistoryFetchData] = useState(null);
  const [historyModelName, setHistoryModelName] = useState('');

  const respModal = useModal();
  const modelHistoryModal = useModal();
  const recordHistoryModal = useModal();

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

  const loadResponses = useCallback(async () => {
    if (!riskId) return;
    setResponsesLoading(true);
    try {
      const res = await riskResponseApi.list(riskId);
      setResponses(res?.results || res || []);
    } catch (err) {
      showToast(err?.message || 'Failed to load risk responses.', 'danger');
    } finally {
      setResponsesLoading(false);
    }
  }, [riskId]);

  useEffect(() => {
    loadResponses();
  }, [loadResponses]);

  useEffect(() => {
    if (!projectCode) return;
    riskResponseApi
      .utils(projectCode)
      .then((res) => {
        if (res) setResponseUtils(res);
      })
      .catch(() => {});
  }, [projectCode]);

  const getOwnerLabel = useCallback(
    (ownerId) => {
      if (!ownerId) return '—';
      return (
        employeeOptions.find((o) => String(o.value) === String(ownerId))
          ?.label || ownerId
      );
    },
    [employeeOptions]
  );

  const handleRemoveResponse = useCallback(
    async (r) => {
      try {
        await riskResponseApi.remove(r.id);
        showToast('Response removed.', 'success');
        loadResponses();
      } catch (err) {
        showToast(err?.message || 'Failed to remove response.', 'danger');
      }
    },
    [loadResponses]
  );

  const handleViewResponse = useCallback(
    (row) => {
      router.push(
        `/planning-forecasting/projects/${encodeURIComponent(projectCode)}/risks/${riskId}/responses/${row.id}`
      );
    },
    [router, projectCode, riskId]
  );

  const { columns: responseColumns, actions: responseActions } =
    useResponsesTableConfig({
      can,
      utilsData: responseUtils,
      getOwnerLabel,
      onView: handleViewResponse,
      onDelete: handleRemoveResponse,
      onHistory: (r) => {
        openHistory(
          () => riskResponseApi.getHistory(r.id),
          `Risk Response: ${r.action_description}`,
          false
        );
      },
    });

  return (
    <>
      <Card className="border shadow-sm mb-3">
        <Card.Header className="bg-light-subtle d-flex align-items-center justify-content-between py-2 border-bottom">
          <h6 className="mb-0 fw-semibold text-primary">
            Planned Responses ({responses.length})
          </h6>
          <div className="d-flex align-items-center gap-2">
            {can?.create && (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={respModal.show}
              >
                Add Response
              </AppButton>
            )}
            <ModelHistoryButton
              show={can?.auditViewModel}
              onClick={() => {
                openHistory(
                  () => riskResponseApi.getModelHistory(),
                  'Risk Response Model History',
                  true
                );
              }}
            />
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          {responsesLoading ? (
            <div className="text-muted small p-3">
              <Spinner size="sm" animation="border" className="me-2" />
              Loading responses…
            </div>
          ) : responses.length === 0 ? (
            <div className="text-muted small p-3 text-center bg-light-subtle">
              No responses registered for this risk.
            </div>
          ) : (
            <TableView
              data={responses}
              columns={responseColumns}
              actions={responseActions}
              can={can}
              emptyText="No responses registered for this risk."
              bordered
              showSerial={false}
            />
          )}
        </Card.Body>
      </Card>

      <ResponsesModal
        show={respModal.open}
        onHide={respModal.hide}
        risk={risk}
        can={can}
        projectCode={projectCode}
        onSuccess={loadResponses}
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
    </>
  );
}

export default function RiskDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const projectCode = decodeURIComponent(params.code || '');
  const id = params.id;

  const [scheduleId, setScheduleId] = useState('');

  const {
    threat_type = {},
    response_strategy = {},
    risk_status = {},
    probability_levels = {},
    impact_levels = {},
    risk_categories = [],
    employee = [],
    project_schedules = [],
    schedule_task = [],
  } = useModuleUtils(
    riskApi.utils,
    {
      threat_type: { default: {}, deps: [projectCode] },
      response_strategy: { default: {}, deps: [projectCode] },
      risk_status: { default: {}, deps: [projectCode] },
      probability_levels: { default: {}, deps: [projectCode] },
      impact_levels: { default: {}, deps: [projectCode] },
      risk_categories: { default: [], deps: [projectCode] },
      employee: { default: [], deps: [projectCode] },
      project_schedules: { default: [], deps: [projectCode] },
      schedule_task: {
        default: [],
        deps: scheduleId ? [projectCode, scheduleId] : [],
      },
    },
    { skipMount: true }
  );

  const threatTypeOptions = useOpt(threat_type);
  const responseStrategyOptions = useOpt(response_strategy);
  const riskStatusOptions = useOpt(risk_status);
  const probabilityLevelOptions = useOpt(probability_levels);
  const impactLevelOptions = useOpt(impact_levels);
  const riskCategoryOptions = useOpt(
    risk_categories,
    'id',
    (c) => `${c.name} (${c.code})`
  );
  const employeeOptions = useOpt(
    employee,
    'employee_id',
    (e) => `${e.employee_full_name} (${e.employee_id})`
  );
  const projectScheduleOptions = useOpt(project_schedules, 'id', 'title');
  const scheduleTaskOptions = useOpt(schedule_task, 'id', 'task_name');

  const backUrl = `/planning-forecasting/projects/${encodeURIComponent(projectCode)}?tab=risk`;
  const queryKey = `planning-risk-${projectCode}`;

  const config = useMemo(
    () =>
      defineModuleConfig(FEATURE_KEYS.RISK_MANAGEMENT, {
        title: 'Risk Details',
        subName: 'Planning & Forecasting',
        modelName: 'Risk',
        queryKey,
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
          PERMISSIONS.AUDIT_VIEW_MODEL,
        ],
      }),
    [queryKey, backUrl]
  );

  const api = useMemo(
    () => ({
      ...riskApi,
      getById: async (recordId) => {
        const res = await riskApi.get(recordId);
        const detail = res?.data || res;
        if (detail?.project_schedule) {
          setScheduleId(String(detail.project_schedule));
        }
        return detail;
      },
      submit: (recordId) => riskApi.submit(recordId),
      delete: (recordId) => riskApi.remove(recordId),
      getHistory: (recordId) => riskApi.getHistory(recordId),
    }),
    []
  );

  const handleAssess = useCallback(async () => {
    try {
      await riskApi.assess(id);
      showToast('Risk assessed successfully.', 'success');
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    } catch (err) {
      showToast(err?.message || 'Failed to assess.', 'danger');
      throw err;
    }
  }, [id, queryClient, queryKey]);

  const actions = useMemo(
    () => [
      { key: DETAILS_ACTIONS.SUBMIT, permission: PERMISSIONS.APPROVE },
      {
        key: 'assess',
        label: 'Assess',
        icon: 'solar:tuning-square-broken',
        variant: 'soft-info',
        placement: 'primary',
        permission: PERMISSIONS.UPDATE,
        visible: (r) => r?.status === 'identified',
        confirm: {
          title: 'Assess Risk',
          actionName: 'Assess',
          variant: 'info',
          icon: 'solar:tuning-square-broken',
          message: 'Are you sure you want to assess this risk?',
          irreversible: false,
        },
        handler: handleAssess,
      },
      { key: DETAILS_ACTIONS.EDIT, visible: () => true },
      { key: DETAILS_ACTIONS.DELETE, visible: () => true },
      DETAILS_ACTIONS.HISTORY,
    ],
    [handleAssess]
  );

  const sections = useMemo(
    () => (detail) => {
      if (!detail) return [];

      const findOpt = (opts, val) =>
        val
          ? opts.find((o) => String(o.value) === String(val))?.label || '—'
          : '—';

      const categoryLabel = findOpt(riskCategoryOptions, detail.category);
      const ownerLabel = findOpt(employeeOptions, detail.owner);
      const identifiedByLabel = findOpt(employeeOptions, detail.identified_by);
      const scheduleLabel = findOpt(
        projectScheduleOptions,
        detail.project_schedule
      );
      const taskLabel = findOpt(scheduleTaskOptions, detail.schedule_task);
      const statusLabel = detail.status
        ? riskStatusOptions.find((o) => String(o.value) === String(detail.status))
            ?.label || detail.status
        : '—';
      const strategyLabel = detail.response_strategy
        ? responseStrategyOptions.find(
            (o) => String(o.value) === String(detail.response_strategy)
          )?.label || detail.response_strategy
        : '—';

      return [
        {
          key: 'general',
          title: 'General Information',
          icon: 'solar:shield-warning-broken',
          fields: [
            {
              key: 'level',
              label: 'Level',
              value: detail.level,
              className: 'text-capitalize',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'category',
              label: 'Category',
              value: categoryLabel,
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'risk_type',
              label: 'Risk Type',
              value: detail.risk_type,
              xl: 3,
              lg: 4,
              sm: 6,
              render: (v) => (
                <Badge
                  bg={v === 'opportunity' ? 'success' : 'danger'}
                  className="text-capitalize"
                >
                  {v || '—'}
                </Badge>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              value: statusLabel,
              className: 'text-capitalize',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            { key: 'owner', label: 'Owner', value: ownerLabel, xl: 3, lg: 4, sm: 6 },
            {
              key: 'identified_by',
              label: 'Identified By',
              value: identifiedByLabel,
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'identified_date',
              label: 'Identified Date',
              value: detail.identified_date
                ? formatDate(detail.identified_date)
                : '—',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'review_date',
              label: 'Review Date',
              value: detail.review_date ? formatDate(detail.review_date) : '—',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'next_review_date',
              label: 'Next Review Date',
              value: detail.next_review_date
                ? formatDate(detail.next_review_date)
                : '—',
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
            {
              key: 'closure_reason',
              label: 'Closure Reason',
              value: detail.closure_reason,
              hidden: detail.status !== 'closed',
              xl: 6,
              lg: 4,
              sm: 12,
            },
          ],
        },
        {
          key: 'assessment',
          title: 'Risk Assessment',
          icon: 'solar:chart-square-broken',
          fields: [
            {
              key: 'probability_level',
              label: 'Inherent Probability',
              value:
                detail.probability_level != null
                  ? `${detail.probability_level}/5`
                  : '—',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'impact_level',
              label: 'Inherent Impact',
              value:
                detail.impact_level != null ? `${detail.impact_level}/5` : '—',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'inherent_score',
              label: 'Inherent Score',
              value: detail.inherent_score,
              xl: 3,
              lg: 4,
              sm: 6,
              render: (v) =>
                v != null ? (
                  <div className="d-flex align-items-center gap-2">
                    <Badge bg={scoreVariant(Number(v))} className="fs-13">
                      {Number(v).toFixed(3)}
                    </Badge>
                    <span className="text-muted small">
                      ({detail.probability_level} × {detail.impact_level})
                    </span>
                  </div>
                ) : (
                  '—'
                ),
            },
            {
              key: 'priority',
              label: 'Priority',
              value: detail.priority,
              xl: 3,
              lg: 4,
              sm: 6,
              render: (v) =>
                v ? (
                  <Badge
                    bg={
                      v === 'high'
                        ? 'danger'
                        : v === 'medium'
                          ? 'warning'
                          : 'info'
                    }
                    className="text-capitalize fs-13"
                  >
                    {v}
                  </Badge>
                ) : (
                  '—'
                ),
            },
            {
              key: 'residual_probability_level',
              label: 'Residual Probability',
              value:
                detail.residual_probability_level != null
                  ? `${detail.residual_probability_level}/5`
                  : '—',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'residual_impact_level',
              label: 'Residual Impact',
              value:
                detail.residual_impact_level != null
                  ? `${detail.residual_impact_level}/5`
                  : '—',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'residual_score',
              label: 'Residual Score',
              value: detail.residual_score,
              xl: 3,
              lg: 4,
              sm: 6,
              render: (v) =>
                v != null ? (
                  <div className="d-flex align-items-center gap-2">
                    <Badge bg={scoreVariant(Number(v))} className="fs-13">
                      {Number(v).toFixed(3)}
                    </Badge>
                    {detail.residual_probability_level != null &&
                      detail.residual_impact_level != null && (
                        <span className="text-muted small">
                          ({detail.residual_probability_level} ×{' '}
                          {detail.residual_impact_level})
                        </span>
                      )}
                  </div>
                ) : (
                  '—'
                ),
            },
          ],
        },
        {
          key: 'impact',
          title: 'Impact & Response Details',
          icon: 'solar:bolt-circle-broken',
          fields: [
            {
              key: 'response_strategy',
              label: 'Response Strategy',
              value: strategyLabel,
              className: 'text-capitalize',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'schedule_impact_days',
              label: 'Schedule Impact',
              value:
                detail.schedule_impact_days != null
                  ? `${detail.schedule_impact_days} Days`
                  : '—',
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'cost_impact_amount',
              label: 'Cost Impact',
              value:
                detail.cost_impact_amount != null
                  ? formatMoney(detail.cost_impact_amount)
                  : '—',
              fontMonospace: true,
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'project_schedule',
              label: 'Project Schedule',
              value: scheduleLabel,
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'schedule_task',
              label: 'Associated Task',
              value: taskLabel,
              xl: 3,
              lg: 4,
              sm: 6,
            },
            {
              key: 'description',
              label: 'Description',
              value: detail.description,
              type: 'textBlock',
              col: 12,
            },
            {
              key: 'cause',
              label: 'Cause',
              value: detail.cause,
              type: 'textBlock',
              col: 12,
            },
            {
              key: 'effect',
              label: 'Effect',
              value: detail.effect,
              type: 'textBlock',
              col: 12,
            },
            {
              key: 'acceptance_justification',
              label: 'Acceptance Justification',
              value: detail.acceptance_justification,
              type: 'textBlock',
              col: 12,
              hidden: detail.status !== 'accepted',
            },
          ],
        },
      ];
    },
    [
      riskCategoryOptions,
      employeeOptions,
      projectScheduleOptions,
      scheduleTaskOptions,
      riskStatusOptions,
      responseStrategyOptions,
    ]
  );

  return (
    <CrudDetailsPage
      config={config}
      api={api}
      recordId={id}
      actions={actions}
      title={(doc) =>
        doc ? `${doc.risk_ref} · ${doc.title}` : 'Risk Details'
      }
      subtitle={(doc) =>
        doc ? (
          <div className="d-flex align-items-center gap-2 mt-1">
            {doc.priority && (
              <Badge
                bg="light"
                className="text-capitalize border text-dark fs-12 px-2 py-1"
              >
                {doc.priority} Priority
              </Badge>
            )}
            <span className="text-muted">Project {projectCode}</span>
          </div>
        ) : (
          'Planning & Forecasting'
        )
      }
      status={(doc) => doc?.status}
      status_display={(doc) =>
        doc?.status
          ? riskStatusOptions.find((o) => String(o.value) === String(doc.status))
              ?.label || doc.status_display
          : undefined
      }
      sections={sections}
      onDeleteSuccess={() => router.push(backUrl)}
      afterSections={({ record: detail, can }) =>
        detail ? (
          <RiskResponsesSection
            risk={detail}
            riskId={id}
            projectCode={projectCode}
            can={can}
            employeeOptions={employeeOptions}
          />
        ) : null
      }
      extraModals={({ record, editModal, reload }) => (
        <RiskModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={record}
          onSuccess={reload}
          threatTypeOptions={threatTypeOptions}
          responseStrategyOptions={responseStrategyOptions}
          riskStatusOptions={riskStatusOptions}
          probabilityLevelOptions={probabilityLevelOptions}
          impactLevelOptions={impactLevelOptions}
          riskCategoryOptions={riskCategoryOptions}
          employeeOptions={employeeOptions}
          projectScheduleOptions={projectScheduleOptions}
          scheduleTaskOptions={scheduleTaskOptions}
          setScheduleId={setScheduleId}
        />
      )}
    />
  );
}
