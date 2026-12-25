'use client';

import React from 'react';
import EmployeeBenefitFormModal from './EmployeeBenefitFormModal';

export default function EditEmployeeBenefitModal(props) {
  return (
    <EmployeeBenefitFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'employee-allowances.edit'}
    />
  );
}
