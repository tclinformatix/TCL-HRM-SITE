'use client';

import React from 'react';
import { guideAnchor } from '@/core';
import BulkCreateEmployeeComponentModal from '../../_shared/BulkCreateEmployeeComponentModal';
import { employeeBenefitApi } from '../utils/employeeBenefitApi';

export default function BulkCreateEmployeeBenefitModal(props) {
  return (
    <BulkCreateEmployeeComponentModal
      {...props}
      guideId="employee-allowances.bulk-create"
      utilsApi={employeeBenefitApi.getUtils}
      title="Bulk Assign Employee Benefits"
      payloadKey="allowances"
      itemNoun="benefit"
      typeField="allowance_type"
      dropdownType="allowance_type"
      typeLabel="Benefit / Allowance Type"
      typePlaceholder="Select benefit..."
      tabsGuideProps={guideAnchor('employee-allowances.bulk-create.tabs')}
      typeGuideProps={guideAnchor('employee-allowances.bulk-create.field.benefit_allowance_type')}
      effectiveFromGuideProps={guideAnchor('employee-allowances.bulk-create.field.effective_from')}
      amountGuideProps={guideAnchor('employee-allowances.bulk-create.field.amount_bdt')}
      employeesGuideProps={guideAnchor('employee-allowances.bulk-create.field.employees')}
    />
  );
}
