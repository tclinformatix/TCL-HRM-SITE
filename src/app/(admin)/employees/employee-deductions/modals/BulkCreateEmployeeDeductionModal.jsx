'use client';

import React from 'react';
import { guideAnchor } from '@/core';
import BulkCreateEmployeeComponentModal from '../../_shared/BulkCreateEmployeeComponentModal';
import { employeeDeductionApi } from '../utils/employeeDeductionApi';

export default function BulkCreateEmployeeDeductionModal(props) {
  return (
    <BulkCreateEmployeeComponentModal
      {...props}
      guideId="employee-deductions.bulk-create"
      utilsApi={employeeDeductionApi.getUtils}
      title="Bulk Assign Employee Deductions"
      payloadKey="deductions"
      itemNoun="deduction"
      typeField="deduction_type"
      dropdownType="deduction_type"
      typeLabel="Deduction Type"
      typePlaceholder="Select deduction type..."
      tabsGuideProps={guideAnchor('employee-deductions.bulk-create.tabs')}
      amountGuideProps={guideAnchor('employee-deductions.bulk-create.field.amount')}
      employeesGuideProps={guideAnchor('employee-deductions.bulk-create.field.employees')}
    />
  );
}
