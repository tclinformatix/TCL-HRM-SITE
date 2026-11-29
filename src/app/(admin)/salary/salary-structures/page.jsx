'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
const EMPTY_RECORDS = [];

export default function SalaryStructuresPage() {
  // Financial Analytics & Summary Statistics state (keyed by company)
  const [showSummary, setShowSummary] = useState(false);
  const [summaryState, setSummaryState] = useState({ companyId: null, data: null });
  const [summaryLoading, setSummaryLoading] = useState(false);
  const summaryRequestIdRef = useRef(0);
  const activeCompanyRef = useRef('');

  const reloadSummary = useCallback((companyId) => {
    const targetCompany = companyId ? String(companyId) : '';
    if (!targetCompany) {
      summaryRequestIdRef.current += 1;
      setSummaryState({ companyId: null, data: null });
      setSummaryLoading(false);
      return;
    }

    const requestId = ++summaryRequestIdRef.current;
    const isCurrent = () =>
      summaryRequestIdRef.current === requestId &&
      String(activeCompanyRef.current || '') === targetCompany;

    setSummaryLoading(true);
    salaryStructureApi
      .getSummary({ company_id: targetCompany, include_inactive: 'true' })
      .then((res) => {
        if (!isCurrent()) return;
        setSummaryState({ companyId: targetCompany, data: res });
      })
      .catch((err) => {
        if (!isCurrent()) return;
        console.error('Failed to prefetch salary structures summary:', err);
        setSummaryState({ companyId: targetCompany, data: null });
      })
      .finally(() => {
        if (isCurrent()) {
          setSummaryLoading(false);
        }
      });
  }, []);

  // Standardized CRUD List Hook
  const crud = useCrudList(SALARY_STRUCTURE_CONFIG, salaryStructureApi, {
    recordLabel: (row) => row?.structure_name,
    onDeleteSuccess: () => reloadSummary(activeCompanyRef.current),
  });

  const { company, records } = crud;
  activeCompanyRef.current = company ? String(company) : '';

  // Eagerly prefetch analytics summary data when active company changes
  useEffect(() => {
    const activeCompany = company ? String(company) : '';
    if (!activeCompany) {
      summaryRequestIdRef.current += 1;
      setSummaryState({ companyId: null, data: null });
      setSummaryLoading(false);
      return undefined;
    }
    setSummaryState({ companyId: activeCompany, data: null });
    reloadSummary(activeCompany);
    return () => {
      summaryRequestIdRef.current += 1;
    };
  }, [company, reloadSummary]);

  const activeSummaryData =
    company && String(summaryState.companyId || '') === String(company)
      ? summaryState.data
      : null;

  // Modal State Management
  const cloneModal = useModal();
  const breakdownModal = useModal();
  const validateModal = useModal();
  const compareModal = useModal();

  const [selectedStructureToClone, setSelectedStructureToClone] = useState(null);
  const [selectedStructureForBreakdown, setSelectedStructureForBreakdown] = useState(null);
  const [selectedStructureForValidation, setSelectedStructureForValidation] = useState(null);
  const [initialCompareIds, setInitialCompareIds] = useState([]);

  const handleCloneClick = useCallback((row) => {
    setSelectedStructureToClone(row);
    cloneModal.show();
  }, [cloneModal]);

  const handleBreakdownClick = useCallback((row) => {
    setSelectedStructureForBreakdown(row);
    breakdownModal.show();
  }, [breakdownModal]);

  const handleValidateClick = useCallback((row) => {
    setSelectedStructureForValidation(row);
    validateModal.show();
  }, [validateModal]);

  const rowActions = useMemo(
    () => [
      ...(SALARY_STRUCTURE_CONFIG.listActions || []),
      {
        key: 'breakdown',
        label: 'Salary Breakdown',
        icon: 'solar:calculator-minimalistic-broken',
        variant: 'primary',
        permission: 'view',
        onClick: handleBreakdownClick,
      },
      {
        key: 'validate',
        label: 'Validate Structure',
        icon: 'solar:shield-check-broken',
        variant: 'info',
        permission: 'view',
        onClick: handleValidateClick,
      },
    ],
    [handleBreakdownClick, handleValidateClick]
  );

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
  const { columns } = useSalaryStructureTableConfig({ basePath: SALARY_STRUCTURE_CONFIG.basePath });

  return (
    <CrudListPage
      config={SALARY_STRUCTURE_CONFIG}
      crud={crud}
      columns={columns}
      actions={rowActions}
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
              summaryData={activeSummaryData}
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
        availableStructures={records || EMPTY_RECORDS}
        initialSelectedIds={initialCompareIds}
      />
    </CrudListPage>
  );
}