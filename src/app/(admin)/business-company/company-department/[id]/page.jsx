'use client';

import React, { useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import {
  CrudDetailsPage,
  DetailsGrid,
  useModal,
  useDropdownSource,
  showToast,
  guideAnchor,
} from '@/core';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import BulkAssignEmployeesModal from '@/components/modals/BulkAssignEmployeesModal';

import { COMPANY_DEPARTMENT_CONFIG } from '../config/module.config';
import {
  COMPANY_DEPARTMENT_DETAIL_CONFIG,
  buildCompanyDepartmentBottomSections,
} from '../config/detail.config';
import { companyDepartmentApi } from '../utils/companyDepartmentApi';
import EditCompanyDepartmentModal from '../modals/EditCompanyDepartmentModal';
import AssignEmployeeModal from '../modals/AssignEmployeeModal';
import DepartmentEmployeesCard from '../components/DepartmentEmployeesCard';

/**
 * Company Department Details Page
 * Powered by @/core CrudDetailsPage + DepartmentEmployeesCard + assignment modals.
 */
export default function CompanyDepartmentDetailsPage() {
  const assignModal = useModal();
  const bulkAssignModal = useModal();
  const [selectedIds, setSelectedIds] = useState([]);
  const [removeTargets, setRemoveTargets] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const { options: companyOpts } = useDropdownSource('company', {
    utilsApi: companyDepartmentApi.getUtils,
  });

  const companies = useMemo(
    () => (companyOpts || []).map((o) => o.raw || { id: o.value, name: o.label }),
    [companyOpts]
  );

  const handleAssignEmployee = async (payload, reload) => {
    setSubmitting(true);
    try {
      const res = await companyDepartmentApi.assignEmployee(payload);
      showToast(res?.message || 'Employee assigned to department successfully.', 'success');
      assignModal.hide();
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to assign employee.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkAssignEmployees = async (payload, reload) => {
    setSubmitting(true);
    try {
      const res = await companyDepartmentApi.bulkAssignEmployees(payload);
      showToast(res?.message || 'Employees assigned to department successfully.', 'success');
      bulkAssignModal.hide();
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to bulk assign employees.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveEmployees = async (record, reload) => {
    if (!record?.id || removeTargets.length === 0) return;
    setSubmitting(true);
    try {
      const empIds = removeTargets.map((e) => e.employee_id);
      const res = await companyDepartmentApi.removeEmployees({
        department_id: record.id,
        employee_ids: empIds,
      });
      showToast(
        res?.message || `${empIds.length} employee(s) removed from department.`,
        'success'
      );
      const removedSet = new Set(empIds);
      setSelectedIds((prev) => prev.filter((id) => !removedSet.has(id)));
      setRemoveTargets([]);
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to remove employee(s) from department.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudDetailsPage
      config={COMPANY_DEPARTMENT_CONFIG}
      detailConfig={COMPANY_DEPARTMENT_DETAIL_CONFIG}
      api={companyDepartmentApi}
      EditModal={EditCompanyDepartmentModal}
      afterSections={({ record, can, reload }) => (
        <Row className="g-3 mb-3">
          <Col xl={12} {...guideAnchor('company-department/detail.employees')}>
            <DepartmentEmployeesCard
              details={record}
              canAssign={Boolean(can.assign)}
              selectedIds={selectedIds}
              onSelectionChange={setSelectedIds}
              onOpenAssign={assignModal.show}
              onOpenBulkAssign={bulkAssignModal.show}
              onRequestRemove={setRemoveTargets}
            />
          </Col>

          <Col xl={12}>
            <DetailsGrid sections={buildCompanyDepartmentBottomSections(record)} record={record} />
          </Col>
        </Row>
      )}
      extraModals={({ record, reload }) => (
        <>
          <AssignEmployeeModal
            guideId="company-department/detail.assign"
            show={assignModal.open}
            onHide={assignModal.hide}
            onSubmit={(payload) => handleAssignEmployee(payload, reload)}
            targetDepartment={record}
            companies={companies}
            preselectedCompany={record?.company}
            submitting={submitting}
          />

          <BulkAssignEmployeesModal
            guideId="company-department/detail.bulk-assign"
            show={bulkAssignModal.open}
            onHide={bulkAssignModal.hide}
            onSubmit={(payload) => handleBulkAssignEmployees(payload, reload)}
            targetType="department"
            targetEntity={record}
            fetchUtils={companyDepartmentApi.getUtils}
            companies={companies}
            preselectedCompany={record?.company}
            submitting={submitting}
          />

          <ActionConfirmModal
            show={removeTargets.length > 0}
            onHide={() => !submitting && setRemoveTargets([])}
            onConfirm={() => handleRemoveEmployees(record, reload)}
            actionName="Remove"
            actionTimeName="Removing"
            variant="danger"
            icon="solar:user-minus-broken"
            irreversible={false}
            submitting={submitting}
            message={
              removeTargets.length === 1
                ? `Remove this employee from ${record?.name}? They will be left without a department.`
                : `Remove ${removeTargets.length} employees from ${record?.name}? They will be left without a department.`
            }
            itemName={
              removeTargets.length === 1
                ? `${removeTargets[0].name || [removeTargets[0].first_name, removeTargets[0].last_name].filter(Boolean).join(' ')} (${removeTargets[0].employee_id})`
                : ''
            }
          />
        </>
      )}
    />
  );
}
