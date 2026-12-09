'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import {
  CrudDetailsPage,
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
  useModal,
} from '@/core';
import EntityLink from '@/components/planning/EntityLink';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import { scopeApi } from '../../_features/scope/utils/scopeApi';
import AddLineModal from './components/AddLineModal';
import EditCRModal from './components/EditCRModal';
import ChangeLinesTable from './components/ChangeLinesTable';

export default function ChangeRequestDetailsPage() {
  const params = useParams();
  const projectCode = decodeURIComponent(params.code || '');
  const crId = params.id;

  const lineModal = useModal();

  const {
    scope_change_requests = {},
    scope_change_line_actions = {},
    scope_items = {},
    scopeItemsList = [],
  } = useModuleUtils(
    scopeApi.getUtils,
    {
      scope_change_requests: { default: {}, deps: [projectCode] },
      scope_change_line_actions: { default: {}, deps: [projectCode] },
      scope_items: { default: {}, deps: [projectCode] },
      scopeItemsList: {
        default: [],
        key: 'scope_items',
        deps: [projectCode],
      },
    },
    { skipMount: true }
  );

  const changeTypeOptions = useOpt(scope_change_requests);
  const lineActionOptions = useOpt(scope_change_line_actions);
  const inclusionOptions = useOpt(scope_items);

  const backUrl = `/planning-forecasting/projects/${encodeURIComponent(projectCode)}?tab=scope&sub_tab=crs`;

  const config = useMemo(
    () =>
      defineModuleConfig(FEATURE_KEYS.PLANNING_SCOPE, {
        title: 'Change Request Details',
        subName: 'Planning & Forecasting',
        modelName: 'ScopeChangeRequest',
        queryKey: `planning-cr-${projectCode}`,
        basePath: backUrl,
        detailsFallbackUrl: backUrl,
        isHrm: false,
        detailsPermissions: [
          PERMISSIONS.VIEW,
          PERMISSIONS.CREATE,
          PERMISSIONS.UPDATE,
          PERMISSIONS.DELETE,
          PERMISSIONS.AUDIT_VIEW,
        ],
      }),
    [projectCode, backUrl]
  );

  const api = useMemo(
    () => ({
      ...scopeApi,
      getById: async (recordId) => {
        const res = await scopeApi.getCR(recordId);
        return res?.data || res;
      },
      submit: (recordId) => scopeApi.submitCR(recordId),
      getHistory: (recordId) => scopeApi.crHistory(recordId),
    }),
    []
  );

  const actions = useMemo(
    () => [
      { key: DETAILS_ACTIONS.SUBMIT, permission: PERMISSIONS.UPDATE },
      {
        key: DETAILS_ACTIONS.EDIT,
        visible: (r) => r?.status?.toLowerCase() === 'draft',
      },
      DETAILS_ACTIONS.HISTORY,
    ],
    []
  );

  const sections = useMemo(
    () => (detail) => {
      if (!detail) return [];
      return [
        {
          key: 'specs',
          title: 'Specifications',
          icon: 'solar:document-add-broken',
          fields: [
            { key: 'title', label: 'Title', value: detail.title, xl: 3, lg: 3, md: 6 },
            {
              key: 'change_type',
              label: 'Change Type',
              value: detail.change_type,
              className: 'text-capitalize',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'impact_schedule_days',
              label: 'Impact Schedule',
              value:
                detail.impact_schedule_days != null
                  ? `${detail.impact_schedule_days} days`
                  : '—',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'impact_cost',
              label: 'Impact Cost',
              value: detail.impact_cost
                ? Number(detail.impact_cost).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })
                : '—',
              fontMonospace: true,
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'project_code',
              label: 'Project Code',
              value: projectCode,
              type: 'code',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'resulting_baseline',
              label: 'Resulting Baseline',
              value: detail.resulting_baseline,
              xl: 3,
              lg: 3,
              md: 6,
              render: (v) =>
                v ? (
                  <EntityLink
                    type="scope_baseline"
                    id={v}
                    projectCode={projectCode}
                    label="View Baseline"
                  />
                ) : (
                  '—'
                ),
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
            {
              key: 'justification',
              label: 'Justification',
              value: detail.justification,
              type: 'textBlock',
              col: 12,
            },
          ],
        },
      ];
    },
    [projectCode]
  );

  return (
    <CrudDetailsPage
      config={config}
      api={api}
      recordId={crId}
      actions={actions}
      title={(doc) =>
        doc ? doc.cr_number || 'Change Request' : 'Change Request Details'
      }
      subtitle={(doc) =>
        doc?.title || (projectCode ? `Project ${projectCode}` : 'Planning & Forecasting')
      }
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      sections={sections}
      afterSections={({ record: detail, can }) =>
        detail ? (
          <div className="mb-3">
            <ChangeLinesTable
              data={detail.lines || []}
              isDraft={detail.status?.toLowerCase() === 'draft'}
              can={can}
              onAddLineClick={lineModal.show}
            />
          </div>
        ) : null
      }
      extraModals={({ record, editModal, reload }) => (
        <>
          <EditCRModal
            show={editModal.open}
            onHide={editModal.hide}
            crId={crId}
            record={record}
            changeTypeOptions={changeTypeOptions}
            onSuccess={reload}
          />
          <AddLineModal
            show={lineModal.open}
            onHide={lineModal.hide}
            crId={crId}
            inclusionOptions={inclusionOptions}
            lineActionOptions={lineActionOptions}
            scopeItemsList={scopeItemsList}
            onSuccess={reload}
          />
        </>
      )}
    />
  );
}
