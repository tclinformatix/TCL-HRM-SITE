'use client';

import React, { useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import {
  ActionConfirmModal,
  CrudDetailsPage,
  DetailsGrid,
  useModal,
  useDropdownSource,
  showToast,
  guideAnchor,
} from '@/core';
import BulkAssignEmployeesModal from '@/components/modals/BulkAssignEmployeesModal';

import { COMPANY_DESIGNATION_CONFIG } from '../config/module.config';
import {
  DESIGNATION_DETAIL_CONFIG,
  buildDesignationBottomSections,
} from '../config/detail.config';
import { companyDesignationApi } from '../utils/companyDesignationApi';
import EditCompanyDesignationModal from '../modals/EditCompanyDesignationModal';
import AssignEmployeeModal from '../modals/AssignEmployeeModal';
import DesignationEmployeesCard from '../components/DesignationEmployeesCard';

/**
 * Company Designation Details Page
 * Powered by @/core CrudDetailsPage + DesignationEmployeesCard + assignment modals.
 */
export default function CompanyDesignationDetailsPage() {
  const assignModal = useModal();
  const bulkAssignModal = useModal();
  const [employeeToRemove, setEmployeeToRemove] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { options: companyOpts } = useDropdownSource('company', {
    utilsApi: companyDesignationApi.getUtils,
  });

  const companies = useMemo(
    () => (companyOpts || []).map((o) => o.raw || { id: o.value, name: o.label }),
    [companyOpts]
  );

  const handleAssignEmployee = async (payload, reload) => {
    setSubmitting(true);
    try {
      const res = await companyDesignationApi.assignEmployee(payload);
      showToast(res?.message || 'Employee assigned to designation successfully.', 'success');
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
      const res = await companyDesignationApi.bulkAssignEmployees(payload);
      showToast(res?.message || 'Employees assigned to designation successfully.', 'success');
      bulkAssignModal.hide();
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to bulk assign employees.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveEmployee = async (record, reload) => {
    if (!employeeToRemove || !record?.id) return;
    setSubmitting(true);
    try {
      await companyDesignationApi.removeEmployee({
        employee_id: employeeToRemove.employee_id,
        designation_id: record.id,
      });
      showToast('Employee removed from designation successfully.', 'success');
      setEmployeeToRemove(null);
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to remove employee from designation.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudDetailsPage
      config={COMPANY_DESIGNATION_CONFIG}
      detailConfig={DESIGNATION_DETAIL_CONFIG}
      api={companyDesignationApi}
      EditModal={EditCompanyDesignationModal}
      afterSections={({ record, can, reload }) => (
        <Row className="g-3 mb-3">
          <Col xl={12} {...guideAnchor('designation/detail.employees')}>
            <DesignationEmployeesCard
              details={record}
              canAssign={Boolean(can.assign)}
              onOpenAssign={assignModal.show}
              onOpenBulkAssign={bulkAssignModal.show}
              onRequestRemove={setEmployeeToRemove}
            />
          </Col>

          <Col xl={12}>
            <DetailsGrid sections={buildDesignationBottomSections(record)} record={record} />
          </Col>
        </Row>
      )}
      extraModals={({ record, reload }) => (
        <>
          <AssignEmployeeModal
            guideId="designation/detail.assign"
            show={assignModal.open}
            onHide={assignModal.hide}
            onSubmit={(payload) => handleAssignEmployee(payload, reload)}
            targetDesignation={record}
            companies={companies}
            preselectedCompany={record?.company}
            submitting={submitting}
          />

          <BulkAssignEmployeesModal
            guideId="designation/detail.bulk-assign"
            show={bulkAssignModal.open}
            onHide={bulkAssignModal.hide}
            onSubmit={(payload) => handleBulkAssignEmployees(payload, reload)}
            targetType="designation"
            targetEntity={record}
            fetchUtils={companyDesignationApi.getUtils}
            companies={companies}
            preselectedCompany={record?.company}
            submitting={submitting}
          />

          <ActionConfirmModal
            show={Boolean(employeeToRemove)}
            onHide={() => !submitting && setEmployeeToRemove(null)}
            onConfirm={() => handleRemoveEmployee(record, reload)}
            actionName="Remove"
            actionTimeName="Removing..."
            variant="danger"
            icon="solar:trash-bin-minimalistic-broken"
            title="Remove Employee"
            message={`Are you sure you want to remove this employee from the ${record?.title || ''} designation?`}
            itemName={
              employeeToRemove?.name ||
              [employeeToRemove?.first_name, employeeToRemove?.last_name]
                .filter(Boolean)
                .join(' ') ||
              employeeToRemove?.employee_id
            }
            submitting={submitting}
          />
        </>
      )}
    />
  );
}
