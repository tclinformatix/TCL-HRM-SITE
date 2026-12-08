'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import {
  CrudDetailsPage,
  AppButton,
  IconifyIcon,
  DETAILS_ACTIONS,
  openPdfPreview,
  roundMoney,
  subMoney,
} from '@/core';
import { projectApi } from '@/app/(admin)/project-management/project/utils/projectApi';
import { BUDGET_MANAGEMENT_CONFIG } from '../../config/module.config';
import { BUDGET_MANAGEMENT_DETAIL_CONFIG } from '../../config/detail.config';
import { budgetApi } from '../../utils/budgetApi';
import BudgetingModal from '../../modals/BudgetingModal';
import BudgetVersionsAnalysisCard from './components/BudgetVersionsAnalysisCard';
import BudgetSummarySection from './components/BudgetSummarySection';
import BudgetItemsSection from './components/BudgetItemsSection';

function BudgetCompanyAndVersionSync({
  record,
  rawCompanyId,
  onCompanyResolved,
  onVersionInit,
}) {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (record?.boq_budget_latest_version_pk != null) {
      onVersionInit(String(record.boq_budget_latest_version_pk));
    }
  }, [record?.boq_budget_latest_version_pk, onVersionInit]);

  useEffect(() => {
    if (rawCompanyId && rawCompanyId !== 'null') {
      onCompanyResolved(rawCompanyId);
      return;
    }
    const projectCode = record?.boq_header_project_code;
    if (!projectCode) return;

    let cancelled = false;
    projectApi
      .getById(projectCode)
      .then((projData) => {
        if (cancelled) return;
        const fetchedCompId = projData?.project_type?.company?.id;
        if (fetchedCompId) {
          const compStr = String(fetchedCompId);
          onCompanyResolved(compStr);
          const params = new URLSearchParams(searchParams.toString());
          params.set('company_id', compStr);
          router.replace(`${window.location.pathname}?${params.toString()}`);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [record, rawCompanyId, searchParams, router, onCompanyResolved]);

  return null;
}

const BUDGET_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.EDIT,
    statusFallback: (s) => String(s || '').toUpperCase() !== 'DELETED',
  },
  {
    key: DETAILS_ACTIONS.SUBMIT,
    label: 'Submit for Approval',
    permission: 'submit',
    apiMethod: 'submit',
    recordKey: 'can_submit',
    statusFallback: (s) => !s || String(s).toUpperCase() === 'DRAFT',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    confirm: {
      title: 'Submit Budget for Approval',
      message: 'Are you sure you want to submit this budget for approval?',
      confirmLabel: 'Submit',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.RESUBMIT,
    label: 'Resubmit',
    permission: 'resubmit',
    apiMethod: 'resubmit',
    recordKey: 'can_resubmit',
    statusFallback: (s) => String(s).toUpperCase() === 'REJECTED',
    placement: 'primary',
    variant: 'warning',
    icon: 'solar:restart-broken',
    confirm: {
      title: 'Resubmit Budget',
      message: 'Are you sure you want to resubmit this rejected budget for approval?',
      confirmLabel: 'Resubmit',
      variant: 'warning',
      icon: 'solar:restart-broken',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.REVISE,
    label: 'Revise Budget',
    permission: 'submit',
    apiMethod: 'revise',
    recordKey: 'can_resubmit_after_approved',
    statusFallback: (s) => String(s).toUpperCase() === 'APPROVED',
    requiresReason: false,
    placement: 'primary',
    variant: 'warning',
    icon: 'solar:document-add-broken',
    confirm: {
      title: 'Create Budget Revision',
      message: 'Create a new draft version from this approved budget for revision?',
      confirmLabel: 'Create Revision',
      variant: 'warning',
      icon: 'solar:document-add-broken',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    statusFallback: (s) => String(s || '').toUpperCase() !== 'DELETED',
  },
  DETAILS_ACTIONS.HISTORY,
];

export default function BudgetHeaderDetailPage() {
  const { budgetHeaderId } = useParams();
  const searchParams = useSearchParams();
  const rawCompanyId = searchParams.get('company_id');
  const fromParam = searchParams.get('from');
  const boqHeaderIdParam = searchParams.get('boq_header_id');

  const [resolvedCompanyId, setResolvedCompanyId] = useState(
    rawCompanyId && rawCompanyId !== 'null' ? rawCompanyId : ''
  );
  const [selectedVersionId, setSelectedVersionId] = useState('');
  const [grandTotal, setGrandTotal] = useState({
    total_cost: 0,
    total_quantity: 0,
    grand_total_before_vat_addition: 0,
    grand_total_after_vat_addition: 0,
  });

  useEffect(() => {
    if (rawCompanyId && rawCompanyId !== 'null') {
      setResolvedCompanyId(rawCompanyId);
    }
  }, [rawCompanyId]);

  const fallbackUrl = useMemo(() => {
    if (fromParam === 'boq-items') {
      if (boqHeaderIdParam) {
        return `/project-management/boq-management/boq-items/${boqHeaderIdParam}?company_id=${resolvedCompanyId}`;
      }
      return `/project-management/boq-management/boq-items?company_id=${resolvedCompanyId}`;
    }
    return resolvedCompanyId
      ? `/project-management/budget-management?company_id=${resolvedCompanyId}`
      : '/project-management/budget-management';
  }, [fromParam, boqHeaderIdParam, resolvedCompanyId]);

  const detailConfig = useMemo(
    () => ({
      ...BUDGET_MANAGEMENT_DETAIL_CONFIG,
      fallbackUrl,
    }),
    [fallbackUrl]
  );

  const handleExportBudgetPdf = useCallback(
    (record) => {
      const version = (record?.boq_budget_versions || []).find(
        (v) => String(v.id) === String(selectedVersionId)
      );
      openPdfPreview({
        path: '/api/project-management/reports/budget-receipt/pdf/',
        query: {
          budget_header_id: budgetHeaderId,
          ...(version?.version_no != null ? { version: version.version_no } : {}),
        },
      });
    },
    [budgetHeaderId, selectedVersionId]
  );

  return (
    <CrudDetailsPage
      config={BUDGET_MANAGEMENT_CONFIG}
      detailConfig={detailConfig}
      api={budgetApi}
      recordId={budgetHeaderId}
      actions={BUDGET_DETAIL_ACTIONS}
      EditModal={BudgetingModal}
      headerExtra={({ record, can }) =>
        can?.export ? (
          <AppButton
            variant="soft-info"
            size="sm"
            onClick={() => handleExportBudgetPdf(record)}
            title="Preview & download Budget Receipt PDF"
          >
            <IconifyIcon icon="solar:document-text-broken" className="me-1" />
            Budget PDF
          </AppButton>
        ) : null
      }
      afterSections={({ record, can, reload }) => {
        const estimatedCost = roundMoney(record?.boq_header_line_estimated_cost || 0, 3);
        const remainingAmount = subMoney(estimatedCost, grandTotal?.total_cost || 0, 3);

        return (
          <>
            <BudgetCompanyAndVersionSync
              record={record}
              rawCompanyId={rawCompanyId}
              onCompanyResolved={setResolvedCompanyId}
              onVersionInit={setSelectedVersionId}
            />

            {record && (
              <>
                <BudgetVersionsAnalysisCard
                  versions={record.boq_budget_versions || []}
                  budgetHeaderId={budgetHeaderId}
                  estimatedCost={estimatedCost}
                  grandTotal={grandTotal}
                  remainingAmount={remainingAmount}
                  canExport={Boolean(can?.export)}
                  canAnalysis={Boolean(can?.analysis)}
                />

                <BudgetSummarySection
                  estimatedCost={estimatedCost}
                  grandTotal={grandTotal}
                  remainingAmount={remainingAmount}
                />

                <BudgetItemsSection
                  budgetHeaderId={budgetHeaderId}
                  budgetVersions={record.boq_budget_versions || []}
                  latestVersionId={record.boq_budget_latest_version_pk}
                  headerStatus={record.status_display}
                  companyId={resolvedCompanyId}
                  onRefresh={reload}
                  remainingAmount={remainingAmount}
                  onGrandTotalChange={setGrandTotal}
                  selectedVersionId={selectedVersionId}
                  onVersionChange={setSelectedVersionId}
                />
              </>
            )}
          </>
        );
      }}
    />
  );
}
