'use client';

import { useCallback, useState, useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useCrudList from '@/hooks/useCrudList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import SmartTableSection from '@/components/table/SmartTableSection';
import SmoothCollapse from '@/components/ui/SmoothCollapse';
import AnalyticsButton from '@/components/ui/AnalyticsButton';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';

// Module-Specific API, Config, Components, Modals, and Table Config
import { SALARY_STRUCTURE_CONFIG } from './config/module.config';
import { salaryStructureApi } from './utils/salaryStructureApi';
import SalaryStructureSummaryCards from './components/SalaryStructureSummaryCards';
import { useSalaryStructureTableConfig } from './hooks/useSalaryStructureTableConfig';
import CreateSalaryStructureModal from './modals/CreateSalaryStructureModal';
import CloneSalaryStructureModal from './modals/CloneSalaryStructureModal';
import SalaryBreakdownModal from './modals/SalaryBreakdownModal';
import ValidateSalaryStructureModal from './modals/ValidateSalaryStructureModal';
import CompareSalaryStructuresModal from './modals/CompareSalaryStructuresModal';

export default function SalaryStructuresPage() {
  const router = useRouter();

  // 1. RBAC Permissions via module config (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(SALARY_STRUCTURE_CONFIG);

  // 2. Standardized CRUD List Hook (TanStack Query, dynamic URL filters, company sync)
  const crud = useCrudList(SALARY_STRUCTURE_CONFIG, salaryStructureApi);
  const { company, companyLoading, records, refetch } = crud;

  // 3. Modals & Action States
  const createModal = useModal();
  const cloneModal = useModal();
  const breakdownModal = useModal();
  const validateModal = useModal();
  const compareModal = useModal();
  const [submitting, setSubmitting] = useState(false);
  const [selectedStructureToClone, setSelectedStructureToClone] = useState(null);
  const [selectedStructureForBreakdown, setSelectedStructureForBreakdown] = useState(null);
  const [selectedStructureForValidation, setSelectedStructureForValidation] = useState(null);
  const [initialCompareIds, setInitialCompareIds] = useState([]);

  // 4. Financial Analytics & Summary Statistics
  const [showSummary, setShowSummary] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const reloadSummary = useCallback(() => {
    if (!company) return;
    setSummaryLoading(true);
    salaryStructureApi
      .getSummary({ company_id: company, include_inactive: 'true' })
      .then((res) => {
        setSummaryData(res);
      })
      .catch((err) => {
        console.error('Failed to prefetch salary structures summary:', err);
      })
      .finally(() => {
        setSummaryLoading(false);
      });
  }, [company]);

  // Eagerly prefetch analytics summary data when company changes
  useEffect(() => {
    if (!company) {
      setSummaryData(null);
      return;
    }

    let isMounted = true;
    setSummaryLoading(true);

    salaryStructureApi
      .getSummary({ company_id: company, include_inactive: 'true' })
      .then((res) => {
        if (isMounted) {
          setSummaryData(res);
        }
      })
      .catch((err) => {
        console.error('Failed to prefetch salary structures summary:', err);
      })
      .finally(() => {
        if (isMounted) {
          setSummaryLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [company]);

  // 5. Standard Record Actions (Audit History, Model History, Deletion)
  const recordActions = useRecordActions({
    modelName: SALARY_STRUCTURE_CONFIG.modelName,
    basePath: SALARY_STRUCTURE_CONFIG.basePath,
    selectedCompany: company,
    deleteApiFn: salaryStructureApi.delete,
    historyApiFn: salaryStructureApi.getHistory,
    modelHistoryApiFn: salaryStructureApi.getModelHistory,
    recordLabel: (row) => row?.structure_name || `Salary Structure #${row?.id}`,
    onDeleteSuccess: () => {
      refetch();
      reloadSummary();
    },
  });

  const handleCloneClick = (row) => {
    setSelectedStructureToClone(row);
    cloneModal.show();
  };

  const handleBreakdownClick = (row) => {
    setSelectedStructureForBreakdown(row);
    breakdownModal.show();
  };

  const handleValidateClick = (row) => {
    setSelectedStructureForValidation(row);
    validateModal.show();
  };

  const handleCompareClick = (row = null) => {
    if (row?.id) {
      const other = (records || []).find((s) => s.id !== row.id);
      setInitialCompareIds(other ? [row.id, other.id] : [row.id]);
    } else {
      setInitialCompareIds((records || []).slice(0, 2).map((s) => s.id));
    }
    compareModal.show();
  };

  // 6. Declarative Table Configuration
  const { columns, actions } = useSalaryStructureTableConfig({
    can,
    onView: (row) => router.push(`/salary/salary-structures/${row.id}`),
    onBreakdown: handleBreakdownClick,
    onValidate: handleValidateClick,
    onCompare: handleCompareClick,
    onClone: handleCloneClick,
    onHistory: recordActions.recordHistoryModal.show,
  });

  // 7. Create Handler
  const handleCreate = async (formData) => {
    setSubmitting(true);
    try {
      const res = await salaryStructureApi.create(formData);
      showToast('Salary structure created successfully.', 'success');
      createModal.hide();
      reloadSummary();
      const newId = res?.id || res?.data?.id || res?.pk;
      if (newId) {
        router.push(`/salary/salary-structures/${newId}`);
      } else {
        refetch();
      }
    } catch (err) {
      showToast(err.message || 'Failed to create salary structure.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  // 8. Clone Handler
  const handleConfirmClone = async (struct, clonePayload) => {
    setSubmitting(true);
    try {
      const res = await salaryStructureApi.clone(struct.id, clonePayload);
      showToast('Salary structure cloned successfully.', 'success');
      cloneModal.hide();
      setSelectedStructureToClone(null);
      reloadSummary();
      const newId = res?.id || res?.data?.id || res?.pk;
      if (newId) {
        router.push(`/salary/salary-structures/${newId}`);
      } else {
        refetch();
      }
    } catch (err) {
      showToast(err.message || 'Failed to clone salary structure.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModuleGuard
      config={SALARY_STRUCTURE_CONFIG}
      can={can}
      loading={permissionsLoading || companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={SALARY_STRUCTURE_CONFIG.title} subName={SALARY_STRUCTURE_CONFIG.category} />

        <Row>
          <Col xl={12}>
            {/* Standard Declarative CrudFilterBar */}
            <CrudFilterBar
              {...crud.filterProps}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateClick={createModal.show}
              onOpenHistory={recordActions.modelHistoryModal.show}
              preActions={
                <AnalyticsButton
                  show={showSummary}
                  onClick={() => setShowSummary((prev) => !prev)}
                  disabled={!company}
                />
              }
            >
              <AppButton
                pill
                variant="outline-primary"
                size="sm"
                icon="solar:scale-broken"
                onClick={() => handleCompareClick(null)}
                disabled={!company}
                className="d-inline-flex align-items-center gap-1 shadow-sm text-nowrap"
                style={{ height: '34px', fontSize: '12px', fontWeight: '600' }}
                title="Compare salary structures side by side"
              >
                Compare Structures
              </AppButton>
            </CrudFilterBar>

            {/* Financial Analytics & Summary Statistics Cards */}
            <SmoothCollapse in={showSummary && Boolean(company)}>
              <div className="pt-2">
                <SalaryStructureSummaryCards
                  companyId={company}
                  summaryData={summaryData}
                  loading={summaryLoading}
                />
              </div>
            </SmoothCollapse>

            {/* Smart Table Section (No search input per backend specifications) */}
            <SmartTableSection
              {...crud.tableProps}
              onSearchChange={undefined}
              columns={columns}
              actions={actions}
              can={can}
              onRowClick={(row) => router.push(`/salary/salary-structures/${row.id}`)}
              title="Salary Structures"
              titleIcon="solar:bill-list-broken"
            />
          </Col>
        </Row>

        {/* Create Modal Dialog */}
        <CreateSalaryStructureModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companies={crud.companies}
          preselectedCompany={company}
          submitting={submitting}
        />

        {/* Clone Modal Dialog */}
        <CloneSalaryStructureModal
          show={cloneModal.open}
          onHide={() => {
            cloneModal.hide();
            setSelectedStructureToClone(null);
          }}
          onConfirm={handleConfirmClone}
          record={selectedStructureToClone}
          submitting={submitting}
        />

        {/* Salary Breakdown & Simulation Modal Dialog */}
        <SalaryBreakdownModal
          show={breakdownModal.open}
          onHide={() => {
            breakdownModal.hide();
            setSelectedStructureForBreakdown(null);
          }}
          structureId={selectedStructureForBreakdown?.id}
          initialStructure={selectedStructureForBreakdown}
        />

        {/* Salary Structure Validation Modal Dialog */}
        <ValidateSalaryStructureModal
          show={validateModal.open}
          onHide={() => {
            validateModal.hide();
            setSelectedStructureForValidation(null);
          }}
          structureId={selectedStructureForValidation?.id}
          structureName={selectedStructureForValidation?.structure_name}
        />

        {/* Salary Structures Comparison Modal Dialog */}
        <CompareSalaryStructuresModal
          show={compareModal.open}
          onHide={() => {
            compareModal.hide();
            setInitialCompareIds([]);
          }}
          availableStructures={records || []}
          initialSelectedIds={initialCompareIds}
        />

        {/* Global Delete Confirm & History Modals */}
        <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}