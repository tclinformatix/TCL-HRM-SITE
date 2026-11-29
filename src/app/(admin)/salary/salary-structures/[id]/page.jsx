'use client';

import React, { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  CrudDetailsPage,
  CrudSubTable,
  useModal,
  ActionConfirmModal,
  AppButton,
  GlobalDropdown,
  showToast,
} from '@/core';

import { SALARY_STRUCTURE_CONFIG } from '../config/module.config';
import { SALARY_STRUCTURE_DETAILS_CONFIG } from '../config/detail.config';
import { buildAssignedEmployeesTableConfig } from '../hooks/useAssignedEmployeesTableConfig';
import { salaryStructureApi } from '../utils/salaryStructureApi';

import EditSalaryStructureModal from '../modals/EditSalaryStructureModal';
import CloneSalaryStructureModal from '../modals/CloneSalaryStructureModal';
import SalaryBreakdownModal from '../modals/SalaryBreakdownModal';
import ValidateSalaryStructureModal from '../modals/ValidateSalaryStructureModal';
import CompareSalaryStructuresModal from '../modals/CompareSalaryStructuresModal';
import RemoveEmployeesModal from '../modals/RemoveEmployeesModal';
import AssignEmployeesModal from '../modals/AssignEmployeesModal';
import ManageStructureComponentsModal from '../modals/ManageStructureComponentsModal';
import SalaryStructureComponentsCard from '../components/SalaryStructureComponentsCard';

function CompanyLookupsLoader({ companyId, onLoad }) {
  useEffect(() => {
    if (companyId) {
      onLoad(companyId);
    }
  }, [companyId, onLoad]);

  return null;
}

/**
 * Salary Structure Details Page
 *
 * Implemented with universal CrudDetailsPage & CrudSubTable:
 * - DetailsStateGuard with declarative RBAC permission guard & loading/error handling
 * - Declarative DetailsHeader with auto-partitioned primary and dropdown actions
 * - Declarative Structure Specifications Grid
 * - Structure Components Card (Allowances & Deductions management)
 * - Assigned Employees CrudSubTable driven by dedicated table.config.js with namespaced URL state ('emp')
 * - Managed modals for Edit, Clone, Breakdown, Validate, Compare, Assign, and Remove
 */
export default function SalaryStructureDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = params?.id;

  // Modals
  const cloneModal = useModal();
  const breakdownModal = useModal();
  const validateModal = useModal();
  const compareModal = useModal();
  const removeModal = useModal();
  const assignModal = useModal();
  const manageAllowancesModal = useModal();
  const manageDeductionsModal = useModal();
  const confirmRemoveModal = useModal();

  const [componentLookup, setComponentLookup] = useState({ allowances: [], deductions: [] });
  const [lookupsLoading, setLookupsLoading] = useState(false);
  const [peerStructures, setPeerStructures] = useState([]);
  const [componentToRemove, setComponentToRemove] = useState(null);
  const [removingComponentId, setRemovingComponentId] = useState(null);
  const loadedLookupCompanyRef = useRef(null);
  const lookupRequestIdRef = useRef(0);

  // Assigned Employees State
  const [assignedEmployees, setAssignedEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeesToRemove, setEmployeesToRemove] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');

  // Filter assigned employees by status (managed at top-level)
  const filteredEmployees = useMemo(() => {
    if (statusFilter === '') return assignedEmployees;
    return assignedEmployees.filter((e) =>
      statusFilter === 'true' ? Boolean(e.is_active) : !e.is_active
    );
  }, [assignedEmployees, statusFilter]);

  // Fetch assigned employees
  const fetchAssignedEmployees = useCallback(async () => {
    if (!recordId) return;
    setEmployeesLoading(true);
    try {
      const res = await salaryStructureApi.getEmployees(recordId, { page_size: 500 });
      const list = res?.results || res?.data?.results || (Array.isArray(res) ? res : []);
      const normalized = (Array.isArray(list) ? list : []).map((emp, idx) => ({
        ...emp,
        id: emp.id ?? emp.employee_code ?? emp.employee_id ?? `emp-${idx}`,
      }));
      setAssignedEmployees(normalized);
    } catch (e) {
      console.warn('Could not fetch assigned employees list:', e);
      setAssignedEmployees([]);
    } finally {
      setEmployeesLoading(false);
    }
  }, [recordId]);

  useEffect(() => {
    fetchAssignedEmployees();
  }, [fetchAssignedEmployees]);

  // Fetch cascading dropdown lookups and peer structures once per company
  const loadLookupsForCompany = useCallback(async (companyId) => {
    const companyKey = companyId ? String(companyId) : '';
    if (!companyKey || loadedLookupCompanyRef.current === companyKey) return;

    loadedLookupCompanyRef.current = companyKey;
    const requestId = ++lookupRequestIdRef.current;
    setLookupsLoading(true);
    try {
      const [allowRes, deductRes, peerRes] = await Promise.all([
        salaryStructureApi.getUtils({ company_id: companyKey, allowance_type: 'true' }),
        salaryStructureApi.getUtils({ company_id: companyKey, deduction_type: 'true' }),
        salaryStructureApi.get({ company_id: companyKey, page_size: 50 }).catch(() => null),
      ]);
      if (lookupRequestIdRef.current !== requestId) return;

      const allowances =
        allowRes?.allowance_type?.results ||
        allowRes?.allowance_types?.results ||
        (Array.isArray(allowRes?.allowance_type) ? allowRes.allowance_type : []);
      const deductions =
        deductRes?.deduction_type?.results ||
        deductRes?.deduction_types?.results ||
        deductRes?.allowance_type?.results ||
        (Array.isArray(deductRes?.deduction_type) ? deductRes.deduction_type : []);

      setComponentLookup({ allowances, deductions });

      const peers = peerRes?.results || peerRes?.data?.results || [];
      setPeerStructures(peers);
    } catch (e) {
      if (lookupRequestIdRef.current !== requestId) return;
      loadedLookupCompanyRef.current = null;
      console.warn('Failed to load lookup components:', e);
    } finally {
      if (lookupRequestIdRef.current === requestId) {
        setLookupsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      lookupRequestIdRef.current += 1;
    };
  }, []);

  const handleOpenRemoveModal = (empList = null) => {
    if (empList && empList.length > 0) {
      setEmployeesToRemove(empList);
    } else {
      setEmployeesToRemove(assignedEmployees);
    }
    removeModal.show();
  };

  const handleRemoveSuccess = (reloadDetails) => {
    reloadDetails();
    fetchAssignedEmployees();
    setEmployeesToRemove([]);
  };

  // Component removal confirmation
  const promptRemoveAllowance = (item) => {
    setComponentToRemove({ type: 'allowance', item });
    confirmRemoveModal.show();
  };

  const promptRemoveDeduction = (item) => {
    setComponentToRemove({ type: 'deduction', item });
    confirmRemoveModal.show();
  };

  const handleConfirmRemoveComponent = async (details, reloadDetails) => {
    if (!componentToRemove || !details || !recordId) return;
    const { type, item } = componentToRemove;
    const itemId = item.id;
    const isAllowance = type === 'allowance';

    setRemovingComponentId(`${type}-${itemId}`);
    try {
      let updatedAllowances = (details.allowances || []).map((a) =>
        typeof a === 'object' ? Number(a.id) : Number(a)
      );
      let updatedDeductions = (details.deductions || []).map((d) =>
        typeof d === 'object' ? Number(d.id) : Number(d)
      );

      if (isAllowance) {
        updatedAllowances = updatedAllowances.filter((id) => id !== Number(itemId));
      } else {
        updatedDeductions = updatedDeductions.filter((id) => id !== Number(itemId));
      }

      const payload = {
        structure_name: details.structure_name || '',
        salary_grade: details.salary_grade_details?.id || details.salary_grade,
        base_salary: details.base_salary ? String(details.base_salary) : null,
        hourly_rate: details.hourly_rate ? String(details.hourly_rate) : null,
        allowances: updatedAllowances,
        deductions: updatedDeductions,
        is_active: details.is_active !== undefined ? Boolean(details.is_active) : true,
        description: details.description || '',
      };

      await salaryStructureApi.update(recordId, payload);
      showToast(
        `${isAllowance ? 'Allowance' : 'Deduction'} removed from structure.`,
        'success'
      );
      confirmRemoveModal.hide();
      setComponentToRemove(null);
      await reloadDetails();
    } catch (err) {
      showToast(
        err.message || `Failed to remove ${isAllowance ? 'allowance' : 'deduction'}.`,
        'danger'
      );
    } finally {
      setRemovingComponentId(null);
    }
  };


  return (
    <CrudDetailsPage
      config={SALARY_STRUCTURE_CONFIG}
      detailConfig={SALARY_STRUCTURE_DETAILS_CONFIG}
      api={salaryStructureApi}
      recordId={recordId}
      EditModal={EditSalaryStructureModal}
      customHandlers={{
        breakdown: breakdownModal.show,
        validate: validateModal.show,
        compare: compareModal.show,
        clone: cloneModal.show,
      }}
      extraModals={({ record, reload }) => {
        const isHourly = record?.salary_type === 'HOURLY';
        const companyId = record?.company_details?.id || record?.company;

        return (
          <>
            {/* Clone Salary Structure Modal Dialog */}
            <CloneSalaryStructureModal
              show={cloneModal.open}
              onHide={cloneModal.hide}
              record={record}
            />

            {/* Salary Breakdown & Simulation Modal Dialog */}
            <SalaryBreakdownModal
              show={breakdownModal.open}
              onHide={breakdownModal.hide}
              structureId={recordId}
              initialStructure={record}
            />

            {/* Salary Structure Validation Modal Dialog */}
            <ValidateSalaryStructureModal
              show={validateModal.open}
              onHide={validateModal.hide}
              structureId={recordId}
              structureName={record?.structure_name}
            />

            {/* Salary Structures Comparison Modal Dialog */}
            <CompareSalaryStructuresModal
              show={compareModal.open}
              onHide={compareModal.hide}
              availableStructures={
                peerStructures.length > 0 ? peerStructures : record ? [record] : []
              }
              initialSelectedIds={
                peerStructures.length > 1
                  ? [
                      Number(recordId),
                      peerStructures.find((s) => String(s.id) !== String(recordId))?.id,
                    ].filter(Boolean)
                  : [Number(recordId)]
              }
              prefillBaseSalary={record?.base_salary}
            />

            {/* Assign Employees Modal Dialog */}
            <AssignEmployeesModal
              show={assignModal.open}
              onHide={assignModal.hide}
              structureId={recordId}
              structureName={record?.structure_name}
              companyId={companyId}
              salaryType={record?.salary_type}
              defaultRate={isHourly ? record?.hourly_rate : record?.base_salary}
              alreadyAssignedEmployeeIds={assignedEmployees.map((e) =>
                String(e.employee_code || e.employee_id || e.id)
              )}
              onSuccess={() => {
                reload();
                fetchAssignedEmployees();
              }}
            />

            {/* Remove Employees Modal Dialog */}
            <RemoveEmployeesModal
              show={removeModal.open}
              onHide={() => {
                removeModal.hide();
                setEmployeesToRemove([]);
              }}
              structureId={recordId}
              structureName={record?.structure_name}
              employees={employeesToRemove}
              onSuccess={() => handleRemoveSuccess(reload)}
            />

            {/* Manage Allowances Modal */}
            <ManageStructureComponentsModal
              show={manageAllowancesModal.open}
              onHide={manageAllowancesModal.hide}
              type="allowances"
              structure={record}
              availableOptions={componentLookup.allowances}
              optionsLoading={lookupsLoading}
              onSuccess={() => reload()}
            />

            {/* Manage Deductions Modal */}
            <ManageStructureComponentsModal
              show={manageDeductionsModal.open}
              onHide={manageDeductionsModal.hide}
              type="deductions"
              structure={record}
              availableOptions={componentLookup.deductions}
              optionsLoading={lookupsLoading}
              onSuccess={() => reload()}
            />

            {/* Confirm Component Removal Modal */}
            <ActionConfirmModal
              show={confirmRemoveModal.open}
              onHide={() => {
                confirmRemoveModal.hide();
                setComponentToRemove(null);
              }}
              onConfirm={() => handleConfirmRemoveComponent(record, reload)}
              actionName="Remove"
              variant="danger"
              icon="solar:trash-bin-minimalistic-broken"
              message={`Are you sure you want to remove this ${
                componentToRemove?.type === 'allowance' ? 'allowance' : 'deduction'
              } from "${record?.structure_name || 'this structure'}"?`}
              itemName={
                componentToRemove
                  ? componentToRemove.type === 'allowance'
                    ? componentToRemove.item?.allowance_name ||
                      componentToRemove.item?.name ||
                      `Allowance #${componentToRemove.item?.id}`
                    : componentToRemove.item?.deduction_name ||
                      componentToRemove.item?.allowance_name ||
                      componentToRemove.item?.name ||
                      `Deduction #${componentToRemove.item?.id}`
                  : ''
              }
              submitting={Boolean(removingComponentId)}
              irreversible={false}
            />
          </>
        );
      }}
    >
      {({ record, can, reload }) => {
        const isHourly = record?.salary_type === 'HOURLY';
        const companyId = record?.company_details?.id || record?.company;

        // Resolve allowances list for display
        const resolvedAllowances = Array.isArray(record?.allowances)
          ? record.allowances.map((item) => {
              if (typeof item === 'object' && item !== null) return item;
              const found = componentLookup.allowances.find((a) => String(a.id) === String(item));
              return found || { id: item, allowance_name: `Allowance #${item}` };
            })
          : [];

        // Resolve deductions list for display
        const resolvedDeductions = Array.isArray(record?.deductions)
          ? record.deductions.map((item) => {
              if (typeof item === 'object' && item !== null) return item;
              const found = componentLookup.deductions.find((d) => String(d.id) === String(item));
              return (
                found || {
                  id: item,
                  allowance_name: `Deduction #${item}`,
                  deduction_name: `Deduction #${item}`,
                }
              );
            })
          : [];

        // Dedicated sub-table configuration from table.config.js
        const assignedEmployeesTableConfig = buildAssignedEmployeesTableConfig({
          details: record,
          isHourly,
          onRemoveEmployee: (emp) => handleOpenRemoveModal([emp]),
        });

        return (
          <>
            <CompanyLookupsLoader
              companyId={companyId}
              onLoad={loadLookupsForCompany}
            />

            {/* Components Card: Allowances and Deductions Breakdown */}
            <SalaryStructureComponentsCard
              allowances={resolvedAllowances}
              deductions={resolvedDeductions}
              canUpdate={Boolean(can?.update)}
              onAddAllowances={manageAllowancesModal.show}
              onAddDeductions={manageDeductionsModal.show}
              onRemoveAllowance={promptRemoveAllowance}
              onRemoveDeduction={promptRemoveDeduction}
              removingComponentId={removingComponentId}
            />

            {/* Assigned Employees Sub-Table */}
            <CrudSubTable
              tableKey="emp"
              title="Assigned Employees"
              titleIcon="solar:users-group-two-rounded-broken"
              tableConfig={assignedEmployeesTableConfig}
              data={filteredEmployees}
              loading={employeesLoading}
              rowKey="id"
              searchable={true}
              searchPlaceholder="Search by name or ID..."
              selectable={Boolean(can?.update)}
              extraFilters={
                <div style={{ width: '130px', height: '32px' }} className="d-flex align-items-center">
                  <GlobalDropdown
                    type="status"
                    size="sm"
                    compact={true}
                    showLabel={false}
                    label={false}
                    searchable={false}
                    className="w-100"
                    style={{ height: '32px', minHeight: '32px' }}
                    options={[
                      { value: '', label: 'All Status' },
                      { value: 'true', label: 'Active' },
                      { value: 'false', label: 'Inactive' },
                    ]}
                    value={statusFilter}
                    onChange={setStatusFilter}
                    placeholder="All Status"
                    isClearable={false}
                  />
                </div>
              }
              rowActions={can?.update ? assignedEmployeesTableConfig.rowActions : []}
              bulkActions={
                can?.update
                  ? ({ selectedIds }) => {
                      const selected = assignedEmployees.filter((e) =>
                        selectedIds.includes(String(e.id)) ||
                        selectedIds.includes(String(e.employee_code)) ||
                        selectedIds.includes(String(e.employee))
                      );
                      return (
                        <AppButton
                          size="sm"
                          variant="soft-danger"
                          icon="solar:user-minus-broken"
                          onClick={() => handleOpenRemoveModal(selected)}
                        >
                          Remove Selected ({selectedIds.length})
                        </AppButton>
                      );
                    }
                  : null
              }
              headerActions={
                <div className="d-flex align-items-center gap-2">
                  {assignedEmployees.length > 0 && can?.update && (
                    <AppButton
                      size="sm"
                      variant="outline-danger"
                      icon="solar:user-minus-broken"
                      onClick={() => handleOpenRemoveModal(assignedEmployees)}
                    >
                      Remove All
                    </AppButton>
                  )}
                  {can?.update && (
                    <AppButton
                      size="sm"
                      variant="primary"
                      icon="solar:user-plus-broken"
                      onClick={assignModal.show}
                    >
                      Assign Employees
                    </AppButton>
                  )}
                </div>
              }
              emptyText="No employees currently assigned to this salary structure."
              emptyIcon="solar:users-group-two-rounded-broken"
              emptyAction={
                can?.update ? (
                  <AppButton
                    size="sm"
                    variant="outline-primary"
                    icon="solar:user-plus-broken"
                    onClick={assignModal.show}
                  >
                    Assign Employees
                  </AppButton>
                ) : null
              }
            />
          </>
        );
      }}
    </CrudDetailsPage>
  );
}
