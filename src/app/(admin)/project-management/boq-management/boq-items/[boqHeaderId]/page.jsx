'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { CrudDetailsPage, AppButton, IconifyIcon } from '@/core';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { projectApi } from '@/app/(admin)/project-management/project/utils/projectApi';
import { BOQ_MANAGEMENT_CONFIG } from '../../config/module.config';
import { BOQ_MANAGEMENT_DETAIL_CONFIG } from '../../config/detail.config';
import { boqApi } from '../../utils/boqApi';
import BoqModal from '../../modals/BoqModal';
import BoqItemsSection from './components/BoqItemsSection';

function CompanyResolver({ record, companyId, onResolved }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (companyId && companyId !== 'null') {
      onResolved(companyId);
      return;
    }
    const projectCode = record?.project?.project_code || record?.project_code;
    if (!projectCode) return;

    let cancelled = false;
    projectApi
      .getById(projectCode)
      .then((projData) => {
        if (cancelled) return;
        const fetchedCompId = projData?.project_type?.company?.id;
        if (fetchedCompId) {
          const compStr = String(fetchedCompId);
          onResolved(compStr);
          const params = new URLSearchParams(searchParams.toString());
          params.set('company_id', compStr);
          router.replace(`${window.location.pathname}?${params.toString()}`);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [record, companyId, searchParams, router, onResolved]);

  return null;
}

export default function BoqHeaderDetailPage() {
  const { boqHeaderId } = useParams();
  const searchParams = useSearchParams();
  const rawCompanyId = searchParams.get('company_id');
  const [resolvedCompanyId, setResolvedCompanyId] = useState(
    rawCompanyId && rawCompanyId !== 'null' ? rawCompanyId : ''
  );

  useEffect(() => {
    if (rawCompanyId && rawCompanyId !== 'null') {
      setResolvedCompanyId(rawCompanyId);
    }
  }, [rawCompanyId]);

  const handleExportBoqPdf = useCallback(() => {
    openPdfPreview({
      path: '/api/project-management/reports/boq-receipt/pdf/',
      query: { boq_header_id: boqHeaderId },
    });
  }, [boqHeaderId]);

  const detailConfig = useMemo(
    () => ({
      ...BOQ_MANAGEMENT_DETAIL_CONFIG,
      fallbackUrl: resolvedCompanyId
        ? `/project-management/boq-management?company_id=${resolvedCompanyId}`
        : '/project-management/boq-management',
    }),
    [resolvedCompanyId]
  );

  return (
    <CrudDetailsPage
      config={BOQ_MANAGEMENT_CONFIG}
      detailConfig={detailConfig}
      api={boqApi}
      recordId={boqHeaderId}
      EditModal={BoqModal}
      headerExtra={({ can }) =>
        can?.export ? (
          <AppButton
            variant="soft-info"
            size="sm"
            onClick={handleExportBoqPdf}
            title="Preview & download BOQ Receipt PDF"
          >
            <IconifyIcon icon="solar:document-text-broken" className="me-1" />
            BOQ PDF
          </AppButton>
        ) : null
      }
      afterSections={({ record }) => (
        <>
          <CompanyResolver
            record={record}
            companyId={rawCompanyId}
            onResolved={setResolvedCompanyId}
          />
          {record && (
            <BoqItemsSection
              boqHeaderId={boqHeaderId}
              boqHeaderCode={record.code}
              companyId={resolvedCompanyId}
              project={record.project}
              projectWork={record.project_work}
            />
          )}
        </>
      )}
    />
  );
}
