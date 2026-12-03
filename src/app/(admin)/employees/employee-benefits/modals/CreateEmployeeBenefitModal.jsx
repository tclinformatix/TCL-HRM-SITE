'use client';

import React from 'react';
import EmployeeBenefitFormModal from './EmployeeBenefitFormModal';

export default function CreateEmployeeBenefitModal(props) {
  return (
    <EmployeeBenefitFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'employee-allowances.create'}
    />
  );
}
