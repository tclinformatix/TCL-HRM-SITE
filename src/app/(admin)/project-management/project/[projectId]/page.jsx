'use client';

import { Suspense, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  AppButton,
  BulkJobHistoryModal,
  BulkUploadModal,
  CrudDetailsPage,
  FEATURE_KEYS,
  IconifyIcon,
  useFeaturePermissions,
  useModal,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { projectApi, projectMasterBulkApi } from '../utils/projectApi';
import { PROJECT_CONFIG } from '../config/module.config';
import { PROJECT_DETAIL_CONFIG } from '../config/detail.config';
import ProjectModal from '../modals/ProjectModal';
import { PROJECT_WORKS_CONFIG } from '../../project-works/config/module.config';
import WorksSection from './components/WorksSection';
import StatisticsSection from './components/StatisticsSection';

function ProjectDetailContent() {
  const { projectId } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const { can: signatoryCan } = useFeaturePermissions(FEATURE_KEYS.PROJECT_SIGNATORY, ['view']);
  const { can: worksCan } = useFeaturePermissions(PROJECT_WORKS_CONFIG);

  const masterBulkUploadModal = useModal();
  const masterBulkHistoryModal = useModal();
  const [worksRefreshKey, setWorksRefreshKey] = useState(0);

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company');
    return {
      ...PROJECT_DETAIL_CONFIG,
      fallbackUrl: company
        ? `/project-management/project?company=${encodeURIComponent(company)}`
        : '/project-management/project',
    };
  }, [searchParams]);

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={PROJECT_CONFIG}
      detailConfig={detailConfig}
      api={projectApi}
      recordId={projectId}
      actions={actions}
      EditModal={ProjectModal}
      headerExtra={({ record, can }) => {
        const companyId = record?.project_type?.company?.id || record?.company?.id || '';
        const canMasterBulk = Boolean(
          can?.bulkUploadExcel || can?.bulkUploadCsv || can?.bulkUploadJson
        );
        return (
          <>
            {signatoryCan?.view && record?.project_code && (
              <AppButton
                variant="soft-info"
                size="sm"
                className="d-inline-flex align-items-center text-nowrap gap-1"
                onClick={() =>
                  router.push(
                    `/project-management/project-signatory?company=${encodeURIComponent(companyId)}&project_pk=${encodeURIComponent(record.project_code)}`
                  )
                }
              >
                <IconifyIcon icon="solar:user-speak-broken" />
                <span>Project Signatory</span>
              </AppButton>
            )}
            {canMasterBulk && (
              <>
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={masterBulkUploadModal.show}
                >
                  <IconifyIcon icon="solar:cloud-upload-broken" />
                  <span>Bulk Upload Works + BOQ + Budget</span>
                </AppButton>
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  title="Bulk Upload History"
                  onClick={masterBulkHistoryModal.show}
                >
                  <IconifyIcon icon="solar:clock-circle-broken" />
                  <span>Bulk Upload History</span>
                </AppButton>
              </>
            )}
          </>
        );
      }}
      afterSections={({ record, reload }) => {
        if (!record) return null;
        const companyId = record?.project_type?.company?.id || record?.company?.id || '';
        const breakdown = record?.statistics?.status_breakdown ?? {};
        const total = record?.statistics?.total_works ?? 0;
        const done = (breakdown.completed ?? 0) + (breakdown.closed ?? 0);
        const progress = total > 0 ? Math.round((done / total) * 100) : 0;

        return (
          <>
            {worksCan?.view && (
              <WorksSection
                projectCode={record.project_code}
                projectName={record.project_name}
                companyId={companyId}
                refreshTrigger={worksRefreshKey}
                onWorksMutated={reload}
              />
            )}
            <StatisticsSection
              breakdown={breakdown}
              total={total}
              done={done}
              progress={progress}
            />
          </>
        );
      }}
      extraModals={({ record, can, reload }) => {
        const companyId = record?.project_type?.company?.id || record?.company?.id || '';
        return (
          <>
            <BulkUploadModal
              show={masterBulkUploadModal.open}
              onHide={masterBulkUploadModal.hide}
              api={projectMasterBulkApi}
              company={companyId}
              can={can}
              title="Bulk Upload — Works, BOQ & Budget"
              templateParams={{ project_code: record?.project_code }}
              onCompleted={() => {
                setWorksRefreshKey((k) => k + 1);
                reload?.();
              }}
            />

            <BulkJobHistoryModal
              show={masterBulkHistoryModal.open}
              onHide={masterBulkHistoryModal.hide}
              api={projectMasterBulkApi}
              company={companyId}
              title="Master Bulk Upload History"
            />
          </>
        );
      }}
    />
  );
}

export default function ProjectDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Project Details"
          message="Loading project details..."
        />
      }
    >
      <ProjectDetailContent />
    </Suspense>
  );
}
