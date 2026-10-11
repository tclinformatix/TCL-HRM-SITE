'use client';

import { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import useUrlFilter from '@/hooks/useUrlFilter';
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import { showToast } from '@/utils/toast';

// Module-Specific API, Config, Components, Modals, and Table Hooks
import { SALARY_STRUCTURE_CONFIG } from '../config/module.config';
import { salaryStructureApi } from '../utils/salaryStructureApi';
import {
  useSalaryStructureDetailsConfig,
  SALARY_STRUCTURE_DETAILS_ACTIONS,
} from '../hooks/useSalaryStructureDetailsConfig';
import useAssignedEmployeesTableConfig from '../hooks/useAssignedEmployeesTableConfig';
import EditSalaryStructureModal from '../modals/EditSalaryStructureModal';
import CloneSalaryStructureModal from '../modals/CloneSalaryStructureModal';
import SalaryBreakdownModal from '../modals/SalaryBreakdownModal';
import ValidateSalaryStructureModal from '../modals/ValidateSalaryStructureModal';
import CompareSalaryStructuresModal from '../modals/CompareSalaryStructuresModal';
import RemoveEmployeesModal from '../modals/RemoveEmployeesModal';
import AssignEmployeesModal from '../modals/AssignEmployeesModal';
import ManageStructureComponentsModal from '../modals/ManageStructureComponentsModal';
import SalaryStructureComponentsCard from '../components/SalaryStructureComponentsCard';
import SalaryStructureAssignedEmployeesCard from '../components/SalaryStructureAssignedEmployeesCard';

export default function SalaryStructureDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = params?.id;

  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  // 1. RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(SALARY_STRUCTURE_CONFIG);

  // 2. States & Modals
  const [details, setDetails] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [componentLookup, setComponentLookup] = useState({ allowances: [], deductions: [] });

  const editModal = useModal();
  const cloneModal = useModal();
  const breakdownModal = useModal();
  const validateModal = useModal();
  const compareModal = useModal();
  const removeModal = useModal();
  const assignModal = useModal();
  const manageAllowancesModal = useModal();
  const manageDeductionsModal = useModal();
  const [removingComponentId, setRemovingComponentId] = useState(null);
  const [componentToRemove, setComponentToRemove] = useState(null);
  const confirmRemoveModal = useModal();
  const [peerStructures, setPeerStructures] = useState([]);

  // Assigned Employees State
  const [assignedEmployees, setAssignedEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeesToRemove, setEmployeesToRemove] = useState([]);
  const [selectedRowIds, setSelectedRowIds] = useState([]);

  // URL-synced pagination, search, and status filters for Assigned Employees
  const urlPage = parseInt(searchParams.get('emp_page') || '1', 10);
  const urlPageSize = parseInt(searchParams.get('emp_page_size') || '20', 10);
  const urlSearch = searchParams.get('emp_search') || '';
  const urlStatus = searchParams.get('emp_status') || '';

  const [empSearch, setEmpSearch] = useState(urlSearch);
  const [debouncedEmpSearch, setDebouncedEmpSearch] = useState(urlSearch);
  const [empStatus, setEmpStatus] = useState(urlStatus);
  const [empPage, setEmpPage] = useState(isNaN(urlPage) || urlPage < 1 ? 1 : urlPage);
  const [empPageSize, setEmpPageSize] = useState(
    isNaN(urlPageSize) || urlPageSize < 1 ? 20 : urlPageSize
  );
  const [empPagination, setEmpPagination] = useState({
    count: 0,
    total_pages: 1,
    current_page: isNaN(urlPage) || urlPage < 1 ? 1 : urlPage,
    page_size: isNaN(urlPageSize) || urlPageSize < 1 ? 20 : urlPageSize,
    next: null,
    previous: null,
  });

  const isInitialSearchMount = useRef(true);

  // Sync state if browser back/forward occurs
  useEffect(() => {
    const p = parseInt(searchParams.get('emp_page') || '1', 10);
    const ps = parseInt(searchParams.get('emp_page_size') || '20', 10);
    const s = searchParams.get('emp_search') || '';
    const st = searchParams.get('emp_status') || '';

    setEmpPage(isNaN(p) || p < 1 ? 1 : p);
    setEmpPageSize(isNaN(ps) || ps < 1 ? 20 : ps);
    setEmpSearch(s);
    setDebouncedEmpSearch(s);
    setEmpStatus(st);
  }, [searchParams]);

  // Debounce search input and sync to URL
  useEffect(() => {
    if (isInitialSearchMount.current) {
      isInitialSearchMount.current = false;
      return;
    }

    const handler = setTimeout(() => {
      setDebouncedEmpSearch(empSearch);
      const updates = {
        emp_search: empSearch.trim() || null,
      };
      if (empSearch.trim() !== urlSearch.trim()) {
        updates.emp_page = null;
      }
      patchUrl(updates);
    }, 350);
    return () => clearTimeout(handler);
  }, [empSearch, patchUrl, urlSearch]);

  // 3. Load Details
  const loadDetails = useCallback(
    async (options = {}) => {
      const { silent = false } = options;
      if (!recordId) return;
      if (!silent) {
        setPageLoading(true);
        setApiError(null);
      }
      try {
        const data = await salaryStructureApi.getById(recordId);
        setDetails(data);

        // Fetch lookup names for allowances & deductions when company is present
        const companyId = data?.company_details?.id || data?.company;
        if (companyId) {
          try {
            const [allowRes, deductRes, peerRes] = await Promise.all([
              salaryStructureApi.getUtils({ company_id: companyId, allowance_type: 'true' }),
              salaryStructureApi.getUtils({ company_id: companyId, deduction_type: 'true' }),
              salaryStructureApi.get({ company_id: companyId, page_size: 50 }).catch(() => null),
            ]);

            const allowances =
              allowRes?.allowance_type?.results ||
              allowRes?.allowance_types?.results ||
              [];
            const deductions =
              deductRes?.deduction_type?.results ||
              deductRes?.deduction_types?.results ||
              deductRes?.allowance_type?.results ||
              [];

            setComponentLookup({ allowances, deductions });

            const peers = peerRes?.results || peerRes?.data?.results || [];
            setPeerStructures(peers);
          } catch (e) {
            console.warn('Failed to load lookup components:', e);
          }
        }
      } catch (err) {
        setApiError(err);
        showToast(err.message || 'Failed to load salary structure details.', 'danger');
      } finally {
        if (!silent) {
          setPageLoading(false);
        }
      }
    },
    [recordId]
  );

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  // 4. Fetch assigned employees
  const fetchAssignedEmployees = useCallback(async () => {
    if (!recordId) return;
    setEmployeesLoading(true);
    try {
      const params = {
        page: empPage,
        page_size: empPageSize,
      };
      if (debouncedEmpSearch && debouncedEmpSearch.trim()) {
        params.search = debouncedEmpSearch.trim();
      }
      if (empStatus !== '') {
        params.is_active = empStatus;
      }
      const res = await salaryStructureApi.getEmployees(recordId, params);
      const list = res?.results || res?.data?.results || (Array.isArray(res) ? res : []);
      setAssignedEmployees(Array.isArray(list) ? list : []);
      setEmpPagination({
        count: res?.count ?? (Array.isArray(list) ? list.length : 0),
        total_pages: res?.total_pages ?? 1,
        current_page: res?.current_page ?? empPage,
        page_size: res?.page_size ?? empPageSize,
        next: res?.next ?? null,
        previous: res?.previous ?? null,
      });
    } catch (e) {
      console.warn('Could not fetch assigned employees list:', e);
      setAssignedEmployees([]);
    } finally {
      setEmployeesLoading(false);
    }
  }, [recordId, empPage, empPageSize, debouncedEmpSearch, empStatus]);

  useEffect(() => {
    fetchAssignedEmployees();
  }, [fetchAssignedEmployees]);

  const effectiveEmployeesList = assignedEmployees;

  const handleSearchChange = (val) => {
    setEmpSearch(val);
    setEmpPage(1);
  };

  const handleStatusChange = (val) => {
    setEmpStatus(val);
    setEmpPage(1);
    patchUrl({
      emp_status: val || null,
      emp_page: null,
    });
  };

  const handlePageChange = (newPage) => {
    setEmpPage(newPage);
    patchUrl({
      emp_page: newPage === 1 ? null : newPage,
    });
  };

  const handlePageSizeChange = (newSize) => {
    setEmpPageSize(newSize);
    setEmpPage(1);
    patchUrl({
      emp_page_size: newSize === 20 ? null : newSize,
      emp_page: null,
    });
  };

  const handleOpenRemoveModal = (empList = null) => {
    if (empList && empList.length > 0) {
      setEmployeesToRemove(empList);
    } else if (selectedRowIds.length > 0) {
      const selected = effectiveEmployeesList.filter((e) =>
        selectedRowIds.includes(e.employee_code || e.employee || e.employee_id || e.id)
      );
      setEmployeesToRemove(selected);
    } else {
      setEmployeesToRemove(effectiveEmployeesList);
    }
    removeModal.show();
  };

  const handleRemoveSelected = () => {
    const selected = effectiveEmployeesList.filter((e) =>
      selectedRowIds.includes(e.employee_code || e.employee || e.employee_id || e.id)
    );
    handleOpenRemoveModal(selected);
  };

  const handleToggleSelectRow = (empCode) => {
    setSelectedRowIds((prev) =>
      prev.includes(empCode) ? prev.filter((id) => id !== empCode) : [...prev, empCode]
    );
  };

  const handleToggleSelectAll = () => {
    if (
      selectedRowIds.length === effectiveEmployeesList.length &&
      effectiveEmployeesList.length > 0
    ) {
      setSelectedRowIds([]);
    } else {
      setSelectedRowIds(
        effectiveEmployeesList
          .map((e) => e.employee_code || e.employee || e.employee_id || e.id)
          .filter(Boolean)
      );
    }
  };

  const handleRemoveSuccess = () => {
    loadDetails({ silent: true });
    fetchAssignedEmployees();
    setEmployeesToRemove([]);
    setSelectedRowIds([]);
  };

  const isHourly = details?.salary_type === 'HOURLY';

  // Assigned Employees Table Config Hook
  const { columns: employeeTableColumns } = useAssignedEmployeesTableConfig({
    selectedRowIds,
    onToggleSelectRow: handleToggleSelectRow,
    onToggleSelectAll: handleToggleSelectAll,
    allSelected:
      effectiveEmployeesList.length > 0 &&
      selectedRowIds.length === effectiveEmployeesList.length,
    isHourly,
    details,
    onRemoveEmployee: (emp) => handleOpenRemoveModal([emp]),
  });

  // 5. Update Handler
  const handleUpdate = async (payload) => {
    if (!recordId) return;
    setSubmitting(true);
    try {
      await salaryStructureApi.update(recordId, payload);
      showToast('Salary structure updated successfully.', 'success');
      editModal.hide();
      await loadDetails({ silent: true });
    } catch (err) {
      showToast(err.message || 'Failed to update salary structure.', 'danger');
    } finally {
      setSubmitting(false);
    }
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

  const handleConfirmRemoveComponent = async () => {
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
      await loadDetails({ silent: true });
    } catch (err) {
      showToast(
        err.message || `Failed to remove ${isAllowance ? 'allowance' : 'deduction'}.`,
        'danger'
      );
    } finally {
      setRemovingComponentId(null);
    }
  };

  // 6. Clone Handler
  const handleConfirmClone = async (struct, clonePayload) => {
    setSubmitting(true);
    try {
      const res = await salaryStructureApi.clone(struct.id, clonePayload);
      showToast('Salary structure cloned successfully.', 'success');
      cloneModal.hide();
      const newId = res?.id || res?.data?.id || res?.pk;
      if (newId) {
        router.push(`/salary/salary-structures/${newId}`);
      } else {
        router.push(SALARY_STRUCTURE_CONFIG.basePath);
      }
    } catch (err) {
      showToast(err.message || 'Failed to clone salary structure.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  // 7. Standard Record Actions (Audit History & Delete)
  const recordActions = useRecordActions({
    modelName: SALARY_STRUCTURE_CONFIG.modelName,
    basePath: SALARY_STRUCTURE_CONFIG.basePath,
    selectedCompany: details?.company_details?.id || details?.company,
    deleteApiFn: salaryStructureApi.delete,
    historyApiFn: salaryStructureApi.getHistory,
    modelHistoryApiFn: salaryStructureApi.getModelHistory,
    record: details,
    recordLabel: (row) => row?.structure_name || `Salary Structure #${row?.id}`,
    onDeleteSuccess: () => {
      router.push(SALARY_STRUCTURE_CONFIG.basePath);
    },
  });

  // 8. Details Header Action Handlers
  const handlers = useMemo(
    () => ({
      breakdown: breakdownModal.show,
      validate: validateModal.show,
      compare: compareModal.show,
      clone: () => cloneModal.show(),
      edit: editModal.show,
      delete: async () => {
        await salaryStructureApi.delete(recordId);
        showToast('Salary structure deleted successfully.', 'success');
        router.push(SALARY_STRUCTURE_CONFIG.basePath);
      },
      history: () => recordActions.recordHistoryModal.show(details || recordId),
    }),
    [recordId, router, breakdownModal, validateModal, compareModal, cloneModal, editModal, recordActions, details]
  );

  // 9. Declarative Details Sections Configuration Hook
  const { sections } = useSalaryStructureDetailsConfig({ details });

  // Resolve allowances list for display
  const resolvedAllowances = useMemo(() => {
    if (!Array.isArray(details?.allowances)) return [];
    return details.allowances.map((item) => {
      if (typeof item === 'object' && item !== null) return item;
      const found = componentLookup.allowances.find((a) => String(a.id) === String(item));
      return found || { id: item, allowance_name: `Allowance #${item}` };
    });
  }, [details?.allowances, componentLookup.allowances]);

  // Resolve deductions list for display
  const resolvedDeductions = useMemo(() => {
    if (!Array.isArray(details?.deductions)) return [];
    return details.deductions.map((item) => {
      if (typeof item === 'object' && item !== null) return item;
      const found = componentLookup.deductions.find((d) => String(d.id) === String(item));
      return (
        found || {
          id: item,
          allowance_name: `Deduction #${item}`,
          deduction_name: `Deduction #${item}`,
        }
      );
    });
  }, [details?.deductions, componentLookup.deductions]);

  return (
    <DetailsStateGuard
      config={SALARY_STRUCTURE_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={apiError}
    >
        {/* Declarative Details Header */}
        <DetailsHeader
          title={details?.structure_name || 'Salary Structure'}
          subtitle={`Grade: ${details?.salary_grade_details?.grade_name || '—'} • Company: ${details?.company_details?.name || '—'}`}
          status={details?.is_active ? 'ACTIVE' : 'INACTIVE'}
          fallbackUrl={SALARY_STRUCTURE_CONFIG.basePath}
          actions={SALARY_STRUCTURE_DETAILS_ACTIONS}
          record={details}
          can={can}
          handlers={handlers}
        />

        <Row className="g-3">
          {/* 1. Declarative Specifications Grid */}
          <Col xl={12}>
            <DetailsGrid sections={sections} />
          </Col>

          {/* 2. Components Card: Allowances and Deductions Breakdown */}
          <SalaryStructureComponentsCard
            allowances={resolvedAllowances}
            deductions={resolvedDeductions}
            canUpdate={can.update}
            onAddAllowances={manageAllowancesModal.show}
            onAddDeductions={manageDeductionsModal.show}
            onRemoveAllowance={promptRemoveAllowance}
            onRemoveDeduction={promptRemoveDeduction}
            removingComponentId={removingComponentId}
          />

          {/* 3. Assigned Employees Card & Table */}
          <SalaryStructureAssignedEmployeesCard
            employees={effectiveEmployeesList}
            columns={employeeTableColumns}
            loading={employeesLoading}
            pagination={empPagination}
            page={empPage}
            pageSize={empPageSize}
            search={empSearch}
            status={empStatus}
            selectedRowIds={selectedRowIds}
            can={can}
            onSearchChange={handleSearchChange}
            onStatusChange={handleStatusChange}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            onClearFilters={() => {
              setEmpSearch('');
              setEmpStatus('');
              setEmpPage(1);
            }}
            onAssignEmployees={assignModal.show}
            onRemoveSelected={handleRemoveSelected}
            onRemoveAll={() => handleOpenRemoveModal(effectiveEmployeesList)}
          />
        </Row>

        {/* Edit Salary Structure Modal Dialog */}
        <EditSalaryStructureModal
          show={editModal.open}
          onHide={editModal.hide}
          onSubmit={handleUpdate}
          record={details}
          submitting={submitting}
        />

        {/* Clone Salary Structure Modal Dialog */}
        <CloneSalaryStructureModal
          show={cloneModal.open}
          onHide={cloneModal.hide}
          onConfirm={handleConfirmClone}
          record={details}
          submitting={submitting}
        />

        {/* Salary Breakdown & Simulation Modal Dialog */}
        <SalaryBreakdownModal
          show={breakdownModal.open}
          onHide={breakdownModal.hide}
          structureId={recordId}
          initialStructure={details}
        />

        {/* Salary Structure Validation Modal Dialog */}
        <ValidateSalaryStructureModal
          show={validateModal.open}
          onHide={validateModal.hide}
          structureId={recordId}
          structureName={details?.structure_name}
        />

        {/* Salary Structures Comparison Modal Dialog */}
        <CompareSalaryStructuresModal
          show={compareModal.open}
          onHide={compareModal.hide}
          availableStructures={
            peerStructures.length > 0 ? peerStructures : details ? [details] : []
          }
          initialSelectedIds={
            peerStructures.length > 1
              ? [
                  Number(recordId),
                  peerStructures.find((s) => String(s.id) !== String(recordId))?.id,
                ].filter(Boolean)
              : [Number(recordId)]
          }
          prefillBaseSalary={details?.base_salary}
        />

        {/* Assign Employees Modal Dialog */}
        <AssignEmployeesModal
          show={assignModal.open}
          onHide={assignModal.hide}
          structureId={recordId}
          structureName={details?.structure_name}
          companyId={details?.company_details?.id || details?.company}
          salaryType={details?.salary_type}
          defaultRate={isHourly ? details?.hourly_rate : details?.base_salary}
          alreadyAssignedEmployeeIds={effectiveEmployeesList.map((e) =>
            String(e.employee_code || e.employee || e.employee_id || e.id)
          )}
          onSuccess={() => {
            loadDetails({ silent: true });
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
          structureName={details?.structure_name}
          employees={employeesToRemove}
          onSuccess={handleRemoveSuccess}
        />

        {/* Manage Allowances Modal */}
        <ManageStructureComponentsModal
          show={manageAllowancesModal.open}
          onHide={manageAllowancesModal.hide}
          type="allowances"
          structure={details}
          availableOptions={componentLookup.allowances}
          optionsLoading={pageLoading}
          onSuccess={() => loadDetails({ silent: true })}
        />

        {/* Manage Deductions Modal */}
        <ManageStructureComponentsModal
          show={manageDeductionsModal.open}
          onHide={manageDeductionsModal.hide}
          type="deductions"
          structure={details}
          availableOptions={componentLookup.deductions}
          optionsLoading={pageLoading}
          onSuccess={() => loadDetails({ silent: true })}
        />

        {/* Confirm Component Removal Modal */}
        <ActionConfirmModal
          show={confirmRemoveModal.open}
          onHide={() => {
            confirmRemoveModal.hide();
            setComponentToRemove(null);
          }}
          onConfirm={handleConfirmRemoveComponent}
          actionName="Remove"
          variant="danger"
          icon="solar:trash-bin-minimalistic-broken"
          message={`Are you sure you want to remove this ${
            componentToRemove?.type === 'allowance' ? 'allowance' : 'deduction'
          } from "${details?.structure_name || 'this structure'}"?`}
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

        {/* Record History & Delete Modals */}
        <ModuleActionModals recordActions={recordActions} />
      </DetailsStateGuard>
  );
}
