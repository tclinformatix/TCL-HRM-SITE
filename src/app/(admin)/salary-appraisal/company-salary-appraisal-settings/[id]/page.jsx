'use client';

import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Col, Row } from 'react-bootstrap';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { showToast } from '@/utils/toast';

import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from '../config/module.config';
import {
  companySalaryAppraisalSettingsApi,
  getMonthName,
} from '../utils/companySalaryAppraisalSettingsApi';
import { useCompanySalaryAppraisalSettingsDetailsConfig } from '../hooks/useCompanySalaryAppraisalSettingsDetailsConfig';
import EditCompanySalaryAppraisalSettingModal from '../modals/EditCompanySalaryAppraisalSettingModal';
import AddExemptEmployeesModal from '../modals/AddExemptEmployeesModal';
import ExemptedEmployeesCard from '../components/ExemptedEmployeesCard';

export default function CompanySalaryAppraisalSettingDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG
  );

  // 2. TanStack Query for record details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.queryKey, 'details', recordId],
    queryFn: () => companySalaryAppraisalSettingsApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // 3. Modals & Action States
  const editModal = useModal();
  const addEmployeesModal = useModal();
  const removeConfirmModal = useModal();

  const [submitting, setSubmitting] = useState(false);
  const [employeeToRemove, setEmployeeToRemove] = useState(null);
  const [bulkIdsToRemove, setBulkIdsToRemove] = useState([]);
  const [clearBulkSelectionFn, setClearBulkSelectionFn] = useState(null);
  const [removingBulk, setRemovingBulk] = useState(false);

  // 4. Record Actions (History, Delete)
  const recordActions = useRecordActions({
    modelName: COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.modelName,
    basePath: COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.basePath,
    deleteApiFn: companySalaryAppraisalSettingsApi.delete,
    historyApiFn: companySalaryAppraisalSettingsApi.getHistory,
    modelHistoryApiFn: companySalaryAppraisalSettingsApi.getModelHistory,
    record: details,
    recordLabel: (row) => row?.company_name || 'Salary Appraisal Setting',
  });

  // 5. Update & Exemption Handlers
  const handleUpdate = async (id, formData) => {
    setSubmitting(true);
    try {
      await companySalaryAppraisalSettingsApi.update(id, formData);
      showToast('Salary appraisal setting updated successfully.', 'success');
      editModal.hide();
      await loadDetails();
    } catch (err) {
      showToast(err.message || 'Failed to update salary appraisal setting.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddExemptEmployees = async (id, formData) => {
    setSubmitting(true);
    try {
      await companySalaryAppraisalSettingsApi.update(id, formData);
      showToast('Exempt employees added successfully.', 'success');
      addEmployeesModal.hide();
      await loadDetails();
    } catch (err) {
      showToast(err.message || 'Failed to add exempt employees.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRemoveExemption = async () => {
    if (!details || !recordId) return;
    setSubmitting(true);
    try {
      const currentList = Array.isArray(details.skip_employees)
        ? details.skip_employees.map(String)
        : [];

      let updatedList = [];
      if (removingBulk) {
        const toRemoveSet = new Set(bulkIdsToRemove.map(String));
        updatedList = currentList.filter((id) => !toRemoveSet.has(id));
      } else if (employeeToRemove) {
        const targetId = String(employeeToRemove.employee_id);
        updatedList = currentList.filter((id) => id !== targetId);
      }

      await companySalaryAppraisalSettingsApi.update(recordId, {
        policy: String(parseFloat(details.policy || 0).toFixed(2)),
        date: Number(details.date || 1),
        month: Number(details.month || 7),
        skip_employees: updatedList,
      });

      showToast('Exemption removed successfully.', 'success');
      removeConfirmModal.hide();
      setEmployeeToRemove(null);
      setRemovingBulk(false);
      setBulkIdsToRemove([]);
      if (clearBulkSelectionFn) clearBulkSelectionFn();
      await loadDetails();
    } catch (err) {
      showToast(err.message || 'Failed to remove exemption.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await companySalaryAppraisalSettingsApi.delete(recordId);
      showToast('Salary appraisal setting deleted successfully.', 'success');
      router.push(COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.basePath);
    } catch (err) {
      showToast(err.message || 'Failed to delete setting.', 'danger');
    }
  };

  // 6. Header Action Handlers
  const headerHandlers = useMemo(
    () => ({
      edit: editModal.show,
      delete: handleDelete,
      history: () => recordActions.recordHistoryModal.show(details || recordId),
    }),
    [recordId, editModal, recordActions, details]
  );

  // 7. Declarative Details Sections Configuration Hook
  const { sections } = useCompanySalaryAppraisalSettingsDetailsConfig({ details });

  const companyName = details?.company_name || details?.company_details?.name || 'Company Setting';
  const policyVal = details?.policy !== undefined && details?.policy !== null ? parseFloat(details.policy) : null;
  const policyPercentage = policyVal !== null && !isNaN(policyVal) ? `${policyVal.toFixed(2)}%` : '0.00%';
  const monthName = getMonthName(details?.month);
  const day = details?.date || '—';

  return (
    <DetailsStateGuard
      config={COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={companyName}
        subtitle={`${COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.title} • Policy: ${policyPercentage} • Schedule: Day ${day} of ${monthName}`}
        fallbackUrl={COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.basePath}
        actions={['edit', 'delete', 'history']}
        record={details}
        can={can}
        handlers={headerHandlers}
        config={COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG}
        api={companySalaryAppraisalSettingsApi}
        isHrm={true}
      />

      <Row className="g-3">
        {/* Declarative Details Overview Card */}
        <Col xl={12}>
          <DetailsGrid sections={sections} />
        </Col>

        {/* Dedicated Exempted Employees Card */}
        <ExemptedEmployeesCard
          employees={details?.skip_employees_details}
          totalCount={details?.skip_employees_count}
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
      </Row>

      {/* Edit Setting Modal */}
      <EditCompanySalaryAppraisalSettingModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        onSubmit={handleUpdate}
        submitting={submitting}
      />

      {/* Add Exempt Employees Modal */}
      <AddExemptEmployeesModal
        show={addEmployeesModal.open}
        onHide={addEmployeesModal.hide}
        record={details}
        onSubmit={handleAddExemptEmployees}
        submitting={submitting}
      />

      {/* Confirmation Modal for Exemption Removal */}
      <ActionConfirmModal
        show={removeConfirmModal.open}
        onHide={removeConfirmModal.hide}
        onConfirm={handleConfirmRemoveExemption}
        submitting={submitting}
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

      {/* Global Record History Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
