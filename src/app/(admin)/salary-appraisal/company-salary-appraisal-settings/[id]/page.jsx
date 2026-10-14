'use client';

import React, { useState } from 'react';
import { CrudDetailsPage, useModal } from '@/core';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { showToast } from '@/utils/toast';

import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from '../config/module.config';
import { detailConfig } from '../config/detail.config';
import { companySalaryAppraisalSettingsApi } from '../utils/companySalaryAppraisalSettingsApi';
import EditCompanySalaryAppraisalSettingModal from '../modals/EditCompanySalaryAppraisalSettingModal';
import AddExemptEmployeesModal from '../modals/AddExemptEmployeesModal';
import ExemptedEmployeesCard from '../components/ExemptedEmployeesCard';

/**
 * Company Salary Appraisal Setting Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - Fully declarative RBAC permission guard & data query lifecycle
 * - Config-driven title, subtitle, sections, and details actions from detail.config.js
 * - Auto-managed EditModal submission and cache invalidation
 * - Extensibility children slot hosting the module-specific ExemptedEmployeesCard
 */

export default function CompanySalaryAppraisalSettingDetailsPage() {
  const addEmployeesModal = useModal();
  const removeConfirmModal = useModal();

  const [submittingExemption, setSubmittingExemption] = useState(false);
  const [employeeToRemove, setEmployeeToRemove] = useState(null);
  const [bulkIdsToRemove, setBulkIdsToRemove] = useState([]);
  const [clearBulkSelectionFn, setClearBulkSelectionFn] = useState(null);
  const [removingBulk, setRemovingBulk] = useState(false);

  // Custom Exemption Add Handler
  const handleAddExemptEmployees = async (recordId, formData, reload) => {
    setSubmittingExemption(true);
    try {
      await companySalaryAppraisalSettingsApi.update(recordId, formData);
      showToast('Exempt employees added successfully.', 'success');
      addEmployeesModal.hide();
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to add exempt employees.', 'danger');
    } finally {
      setSubmittingExemption(false);
    }
  };

  // Custom Exemption Remove Handler
  const handleConfirmRemoveExemption = async (record, reload) => {
    if (!record?.id) return;
    setSubmittingExemption(true);
    try {
      const currentList = Array.isArray(record.skip_employees)
        ? record.skip_employees.map(String)
        : [];

      let updatedList = [];
      if (removingBulk) {
        const toRemoveSet = new Set(bulkIdsToRemove.map(String));
        updatedList = currentList.filter((id) => !toRemoveSet.has(id));
      } else if (employeeToRemove) {
        const targetId = String(employeeToRemove.employee_id);
        updatedList = currentList.filter((id) => id !== targetId);
      }

      await companySalaryAppraisalSettingsApi.update(record.id, {
        policy: record.policy,
        date: record.date,
        month: record.month,
        skip_employees: updatedList,
      });


      showToast('Exemption removed successfully.', 'success');
      removeConfirmModal.hide();
      setEmployeeToRemove(null);
      setRemovingBulk(false);
      setBulkIdsToRemove([]);
      if (clearBulkSelectionFn) clearBulkSelectionFn();
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to remove exemption.', 'danger');
    } finally {
      setSubmittingExemption(false);
    }
  };

  return (
    <CrudDetailsPage
      config={COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG}
      detailConfig={detailConfig}
      api={companySalaryAppraisalSettingsApi}
      EditModal={EditCompanySalaryAppraisalSettingModal}
    >

      {({ record, can, reload }) => (
        <>
          {/* Dedicated Exempted Employees Card */}
          <ExemptedEmployeesCard
            employees={record?.skip_employees_details}
            totalCount={record?.skip_employees_count}
            can={can}
            onAddEmployees={addEmployeesModal.show}
            onRemoveSingle={(emp) => {
              setEmployeeToRemove(emp);
              setRemovingBulk(false);
              removeConfirmModal.show();
            }}
            onRemoveBulk={(ids, clearFn) => {
              setBulkIdsToRemove(ids);
              setClearBulkSelectionFn(() => clearFn);
              setRemovingBulk(true);
              setEmployeeToRemove(null);
              removeConfirmModal.show();
            }}
          />

          {/* Add Exempt Employees Modal */}
          <AddExemptEmployeesModal
            show={addEmployeesModal.open}
            onHide={addEmployeesModal.hide}
            record={record}
            onSubmit={(id, formData) => handleAddExemptEmployees(id, formData, reload)}
            submitting={submittingExemption}
          />

          {/* Confirmation Modal for Exemption Removal */}
          <ActionConfirmModal
            show={removeConfirmModal.open}
            onHide={removeConfirmModal.hide}
            onConfirm={() => handleConfirmRemoveExemption(record, reload)}
            submitting={submittingExemption}
            title={removingBulk ? 'Remove Selected Exemptions' : 'Remove Employee Exemption'}
            message={
              removingBulk
                ? `Are you sure you want to remove exemptions for ${bulkIdsToRemove.length} employee(s)? They will become eligible for automated appraisal runs.`
                : `Are you sure you want to remove the exemption for ${employeeToRemove?.employee_full_name || 'this employee'}? They will become eligible for automated appraisal runs.`
            }
            confirmLabel="Remove Exemption"
            variant="danger"
            confirmIcon="solar:trash-bin-trash-broken"
          />
        </>
      )}
    </CrudDetailsPage>
  );
}
