'use client';

import { useEffect, useMemo, useState } from 'react';
import { Badge } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import {
  CrudDetailsPage,
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { lessonApi } from '../../_features/risk/utils/riskApi';
import LessonModal from '../../_features/risk/components/modals/LessonModal';

export default function LessonDetailPage() {
  const params = useParams();
  const router = useRouter();

  const projectCode = decodeURIComponent(params.code || '');
  const id = params.id;

  const [utilsData, setUtilsData] = useState(null);

  useEffect(() => {
    if (!projectCode) return;
    lessonApi
      .utils(projectCode)
      .then((res) => setUtilsData(res))
      .catch(() => {});
  }, [projectCode]);

  const backUrl = `/planning-forecasting/projects/${encodeURIComponent(projectCode)}?tab=risk&sub_tab=lessons`;

  const config = useMemo(
    () =>
      defineModuleConfig(FEATURE_KEYS.RISK_MANAGEMENT, {
        title: 'Lesson Details',
        subName: 'Planning & Forecasting',
        modelName: 'Lesson',
        queryKey: `planning-lesson-${projectCode}`,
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
      ...lessonApi,
      getById: async (recordId) => {
        const res = await lessonApi.get(recordId);
        return res?.data || res;
      },
      delete: (recordId) => lessonApi.remove(recordId),
      getHistory: (recordId) => lessonApi.getHistory(recordId),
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

  const sections = useMemo(
    () => (detail) => {
      if (!detail) return [];

      const cat = utilsData?.risk_categories?.find(
        (c) => String(c.id) === String(detail.category)
      );
      const categoryLabel = detail.category
        ? cat
          ? `${cat.name} (${cat.code})`
          : detail.category
        : '—';

      const sourceTypeLabel = detail.source_type
        ? utilsData?.source_type?.[detail.source_type] || detail.source_type
        : '—';

      const visibilityLabel = detail.visibility
        ? utilsData?.visibility?.[detail.visibility] || detail.visibility
        : '—';

      return [
        {
          key: 'metadata',
          title: 'Metadata',
          icon: 'solar:book-2-broken',
          fields: [
            { key: 'title', label: 'Title', value: detail.title, xl: 3, lg: 3, md: 6 },
            {
              key: 'source_type',
              label: 'Source Type',
              value: sourceTypeLabel,
              className: 'text-capitalize',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'source_ref',
              label: 'Source Ref',
              value: detail.source_ref,
              type: 'code',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'category',
              label: 'Category',
              value: categoryLabel,
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'visibility',
              label: 'Visibility',
              value: visibilityLabel,
              className: 'text-capitalize',
              xl: 3,
              lg: 3,
              md: 6,
            },
            {
              key: 'tags',
              label: 'Tags',
              value: detail.tags,
              xl: 9,
              lg: 9,
              md: 6,
              render: (tags) =>
                Array.isArray(tags) && tags.length > 0 ? (
                  <div className="d-flex flex-wrap gap-1">
                    {tags.map((tag, idx) => (
                      <Badge
                        key={idx}
                        bg="light"
                        className="text-secondary border text-dark fs-12 px-2 py-1"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  '—'
                ),
            },
          ],
        },
        {
          key: 'analysis',
          title: 'Analysis & Experience',
          icon: 'solar:lightbulb-bolt-broken',
          fields: [
            {
              key: 'what_happened',
              label: 'What happened',
              value: detail.what_happened,
              type: 'textBlock',
              col: 12,
            },
            {
              key: 'what_went_well',
              label: 'What went well',
              value: detail.what_went_well,
              type: 'textBlock',
              col: 12,
            },
            {
              key: 'what_to_improve',
              label: 'What to improve',
              value: detail.what_to_improve,
              type: 'textBlock',
              col: 12,
            },
          ],
        },
        {
          key: 'recommendation',
          title: 'Actionable Recommendation',
          icon: 'solar:checklist-minimalistic-broken',
          fields: [
            {
              key: 'recommendation',
              label: 'Recommendation',
              value: detail.recommendation,
              type: 'textBlock',
              col: 12,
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
      title={(doc) => (doc ? `Lesson · ${doc.title}` : 'Lesson Details')}
      subtitle={(doc) => {
        if (!doc) return 'Planning & Forecasting';
        const vis = doc.visibility
          ? utilsData?.visibility?.[doc.visibility] || doc.visibility
          : null;
        const src = doc.source_type
          ? utilsData?.source_type?.[doc.source_type] || doc.source_type
          : null;
        return (
          <div className="d-flex align-items-center gap-2 mt-1">
            {vis && (
              <Badge
                bg="light"
                className="text-capitalize border text-dark fs-12 px-2 py-1"
              >
                {vis} Visibility
              </Badge>
            )}
            {src && (
              <Badge
                bg="light"
                className="text-capitalize border text-dark fs-12 px-2 py-1"
              >
                Source: {src}
              </Badge>
            )}
          </div>
        );
      }}
      sections={sections}
      onDeleteSuccess={() => router.push(backUrl)}
      extraModals={({ record, editModal, reload }) => (
        <LessonModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={record}
          onSuccess={reload}
          utilsData={utilsData}
        />
      )}
    />
  );
}
