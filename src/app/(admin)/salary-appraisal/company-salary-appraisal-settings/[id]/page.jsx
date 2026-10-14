'use client';

import React, { useState } from 'react';
import { CrudDetailsPage, CrudFormModal, CrudSubTable, useModal } from '@/core';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';

import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from '../config/module.config';
import { detailConfig } from '../config/detail.config';
import { formConfig, addExemptEmployeesFormConfig } from '../config/form.config';
import { useExemptEmployeesTableConfig } from '../hooks/useExemptEmployeesTableConfig';
import { companySalaryAppraisalSettingsApi } from '../utils/companySalaryAppraisalSettingsApi';

/**
 * Company Salary Appraisal Setting Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - Fully declarative RBAC permission guard & data query lifecycle
 * - Config-driven title, subtitle, sections, and details actions from detail.config.js
 * - Auto-managed EditModal submission and cache invalidation
 * - Sub-table driven by useExemptEmployeesTableConfig with URL namespacing
 */

export default function CompanySalaryAppraisalSettingDetailsPage() {
  const addEmployeesModal = useModal();
  const removeConfirmModal = useModal();

  const [submittingExemption, setSubmittingExemption] = useState(false);
  const [employeeToRemove, setEmployeeToRemove] = useState(null);
  const [bulkIdsToRemove, setBulkIdsToRemove] = useState([]);
  const [clearBulkSelectionFn, setClearBulkSelectionFn] = useState(null);
  const [removingBulk, setRemovingBulk] = useState(false);

  // Dedicated sub-table configuration for exempt employees
  const exemptEmployeesTableConfig = useExemptEmployeesTableConfig({
    onRemove: (row) => {
      setEmployeeToRemove(row);
      setRemovingBulk(false);
      removeConfirmModal.show();
    },
  });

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
      formConfig={formConfig}
    >
      {({ record, can, reload }) => (
        <>
          {/* Exempted Employees Sub-Table with Namespaced URL Sync */}
          <CrudSubTable
            tableKey="exemptions"
            title="Exempted Employees"
            titleIcon="solar:users-group-two-rounded-broken"
            tableConfig={exemptEmployeesTableConfig}
            data={record?.skip_employees_details}
            totalCount={record?.skip_employees_count}
            rowKey="employee_id"
            searchable
            pagination
            defaultPageSize={5}
            selectable={Boolean(can?.update)}
            rowActions={can?.update ? exemptEmployeesTableConfig.rowActions : []}
            bulkActions={({ selectedIds, clearSelection }) => (
              <AppButton
                size="sm"
                variant="soft-danger"
                icon="solar:trash-bin-trash-broken"
                onClick={() => {
                  setBulkIdsToRemove(selectedIds);
                  setClearBulkSelectionFn(() => clearSelection);
                  setRemovingBulk(true);
                  setEmployeeToRemove(null);
                  removeConfirmModal.show();
                }}
              >
                Remove Selected ({selectedIds.length})
              </AppButton>
            )}
            headerActions={
              can?.update && (
                <AppButton
                  size="sm"
                  variant="primary"
                  icon="solar:user-plus-broken"
                  onClick={addEmployeesModal.show}
                >
                  Add Exempt Employees
                </AppButton>
              )
            }
            emptyText="No employees are currently exempted under this policy."
            emptyAction={can?.update && {
              label: 'Add Exempt Employees',
              icon: 'solar:user-plus-broken',
              onClick: addEmployeesModal.show,
            }}
          />

          {/* Add Exempt Employees Modal - Fully Declarative CrudFormModal */}
          <CrudFormModal
            show={addEmployeesModal.open}
            onHide={addEmployeesModal.hide}
            formConfig={addExemptEmployeesFormConfig}
            record={record}
            title="Add Exempt Employees"
            submitLabel="Add Exempt Employees"
            onSubmit={(formData) => handleAddExemptEmployees(record.id, formData, reload)}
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
