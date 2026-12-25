'use client';

import React from 'react';
import EmployeeDeductionFormModal from './EmployeeDeductionFormModal';

export default function CreateEmployeeDeductionModal(props) {
  return (
    <EmployeeDeductionFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'employee-deductions.create'}
    />
  );
}
