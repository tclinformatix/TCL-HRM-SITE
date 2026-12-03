'use client';

import React from 'react';
import { subAnchor } from '@/core';
import EmployeeComponentFormModal from '../../_shared/EmployeeComponentFormModal';
import { employeeBenefitApi } from '../utils/employeeBenefitApi';
import {
  createEmployeeBenefitSchema,
  editEmployeeBenefitSchema,
  buildEmployeeBenefitPayload,
} from '../schemas/employeeBenefitSchema';

export default function EmployeeBenefitFormModal({
  record = null,
  isEdit = Boolean(record),
  guideId: propGuideId,
  ...props
}) {
  const guideId = propGuideId || (isEdit ? 'employee-allowances.edit' : 'employee-allowances.create');

  return (
    <EmployeeComponentFormModal
      {...props}
      record={record}
      isEdit={isEdit}
      guideId={guideId}
      utilsApi={employeeBenefitApi.getUtils}
      schema={isEdit ? editEmployeeBenefitSchema : createEmployeeBenefitSchema}
      buildPayload={buildEmployeeBenefitPayload}
      typeField="allowance_type"
      dropdownType="allowance_type"
      typeLabel="Benefit / Allowance Type"
      typePlaceholder="Select benefit type..."
      typeColProps={subAnchor(guideId, 'field.benefit_allowance_type')}
      createTitle="Create Employee Benefit"
      editTitle="Edit Employee Benefit"
      createSubmitLabel="Create Benefit"
      editSubmitLabel="Update Benefit"
      amountLabel="Amount"
      bannerRoleLabel="Beneficiary Employee"
      activeSwitchLabel="Is Active"
    />
  );
}
