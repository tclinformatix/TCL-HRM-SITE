'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useCrudList, CrudListPage, useModal, AppButton } from '@/core';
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
    recordLabel: (row) => row?.structure_name,
    onDeleteSuccess: () => reloadSummary(crud.company),
  });

  const { company, records } = crud;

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
  const { columns, actions } = useSalaryStructureTableConfig({ basePath: SALARY_STRUCTURE_CONFIG.basePath });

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
      CreateModal={CreateSalaryStructureModal}
      emptyText="No salary structures found."
    >
      {/* Self-contained Clone Confirmation Modal */}
      <CloneSalaryStructureModal
        show={cloneModal.open}
        onHide={() => {
          cloneModal.hide();
          setSelectedStructureToClone(null);
        }}
        record={selectedStructureToClone}
        onSuccess={() => reloadSummary(company)}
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