'use client';

import React from 'react';
import { subAnchor } from '@/core';
import EmployeeComponentFormModal from '../../_shared/EmployeeComponentFormModal';
import { employeeDeductionApi } from '../utils/employeeDeductionApi';
import {
  createEmployeeDeductionSchema,
  editEmployeeDeductionSchema,
  buildEmployeeDeductionPayload,
} from '../schemas/employeeDeductionSchema';

export default function EmployeeDeductionFormModal({
  record = null,
  isEdit = Boolean(record),
  guideId: propGuideId,
  ...props
}) {
  const guideId = propGuideId || (isEdit ? 'employee-deductions.edit' : 'employee-deductions.create');

  return (
    <EmployeeComponentFormModal
      {...props}
      record={record}
      isEdit={isEdit}
      guideId={guideId}
      utilsApi={employeeDeductionApi.getUtils}
      schema={isEdit ? editEmployeeDeductionSchema : createEmployeeDeductionSchema}
      buildPayload={buildEmployeeDeductionPayload}
      typeField="deduction_type"
      dropdownType="deduction_type"
      typeLabel="Deduction Type"
      typePlaceholder="Select deduction type..."
      typeColProps={subAnchor(guideId, 'field.deduction_type')}
      createTitle="Assign Employee Deduction"
      editTitle="Edit Employee Deduction"
      createSubmitLabel="Assign Deduction"
      editSubmitLabel="Update Deduction"
      amountLabel="Amount"
      bannerRoleLabel="Employee"
      activeSwitchLabel="Active Status"
      includeEmployeeOnEdit={true}
    />
  );
}
