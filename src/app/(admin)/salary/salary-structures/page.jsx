'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useCrudList, CrudListPage, useModal, AppButton, showToast } from '@/core';
import SmoothCollapse from '@/components/ui/SmoothCollapse';
import AnalyticsButton from '@/components/ui/AnalyticsButton';

import { SALARY_STRUCTURE_CONFIG } from './config/module.config';
import { salaryStructureApi } from './utils/salaryStructureApi';
import { useSalaryStructureTableConfig } from './hooks/useSalaryStructureTableConfig';
import SalaryStructureSummaryCards from './components/SalaryStructureSummaryCards';
import CreateSalaryStructureModal from './modals/CreateSalaryStructureModal';
import CloneSalaryStructureModal from './modals/CloneSalaryStructureModal';
import SalaryBreakdownModal from './modals/SalaryBreakdownModal';
import ValidateSalaryStructureModal from './modals/ValidateSalaryStructureModal';
import CompareSalaryStructuresModal from './modals/CompareSalaryStructuresModal';

/**
 * Salary Structures List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create, Compare Structures, and Financial Analytics buttons
 * - Standardized collapsible filter panel (Salary Grade, Salary Type, Status)
 * - Collapsible financial analytics summary cards
 * - SmartTableSection with row click to details, clone, and audit history actions
 * - Integrated CreateModal, CloneModal, BreakdownModal, ValidateModal, and CompareModal
 */
export default function SalaryStructuresPage() {
  const router = useRouter();

  // Financial Analytics & Summary Statistics state
  const [showSummary, setShowSummary] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const reloadSummary = useCallback((companyId) => {
    if (!companyId) return;
    setSummaryLoading(true);
    salaryStructureApi
      .getSummary({ company_id: companyId, include_inactive: 'true' })
      .then((res) => {
        setSummaryData(res);
      })
      .catch((err) => {
        console.error('Failed to prefetch salary structures summary:', err);
      })
      .finally(() => {
        setSummaryLoading(false);
      });
  }, []);

  // Standardized CRUD List Hook
  const crud = useCrudList(SALARY_STRUCTURE_CONFIG, salaryStructureApi, {
    recordLabel: (row) => row?.structure_name || 'Salary Structure',
    onDeleteSuccess: () => reloadSummary(crud.company),
  });

  const { company, records, refetch } = crud;

  // Eagerly prefetch analytics summary data when active company changes
  useEffect(() => {
    if (!company) {
      setSummaryData(null);
      return;
    }
    reloadSummary(company);
  }, [company, reloadSummary]);

  // Modal State Management
  const cloneModal = useModal();
  const breakdownModal = useModal();
  const validateModal = useModal();
  const compareModal = useModal();

  const [submitting, setSubmitting] = useState(false);
  const [selectedStructureToClone, setSelectedStructureToClone] = useState(null);
  const [selectedStructureForBreakdown, setSelectedStructureForBreakdown] = useState(null);
  const [selectedStructureForValidation, setSelectedStructureForValidation] = useState(null);
  const [initialCompareIds, setInitialCompareIds] = useState([]);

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

  // Table Configuration Hook
  const { columns, actions } = useSalaryStructureTableConfig();

  // Create Salary Structure Submission Handler
  const handleCreate = async (formData) => {
    setSubmitting(true);
    try {
      const res = await salaryStructureApi.create(formData);
      showToast('Salary structure created successfully.', 'success');
      reloadSummary(company);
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

  // Clone Salary Structure Submission Handler
  const handleConfirmClone = async (struct, clonePayload) => {
    setSubmitting(true);
    try {
      const res = await salaryStructureApi.clone(struct.id, clonePayload);
      showToast('Salary structure cloned successfully.', 'success');
      cloneModal.hide();
      setSelectedStructureToClone(null);
      reloadSummary(company);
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
    <CrudListPage
      config={SALARY_STRUCTURE_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      onClone={handleCloneClick}
      preActions={
        <AnalyticsButton
          show={showSummary}
          onClick={() => setShowSummary((prev) => !prev)}
          disabled={!company}
        />
      }
      secondaryActions={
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
      }
      beforeTable={
        <SmoothCollapse in={showSummary && Boolean(company)}>
          <div className="pt-2">
            <SalaryStructureSummaryCards
              companyId={company}
              summaryData={summaryData}
              loading={summaryLoading}
            />
          </div>
        </SmoothCollapse>
      }
      tableProps={{
        onSearchChange: undefined,
      }}
      CreateModal={(modalProps) => (
        <CreateSalaryStructureModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={company}
          onSubmit={handleCreate}
          submitting={submitting}
        />
      )}
      emptyText="No salary structures found."
    >
      {/* Clone Confirmation Modal */}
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
    </CrudListPage>
  );
}