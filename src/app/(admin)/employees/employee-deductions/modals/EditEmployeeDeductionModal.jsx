'use client';

import React from 'react';
import EmployeeDeductionFormModal from './EmployeeDeductionFormModal';

export default function EditEmployeeDeductionModal(props) {
  return (
    <EmployeeDeductionFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'employee-deductions.edit'}
    />
  );
}
