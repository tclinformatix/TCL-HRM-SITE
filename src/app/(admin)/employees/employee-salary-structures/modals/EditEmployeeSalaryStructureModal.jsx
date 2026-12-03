'use client';

import React from 'react';
import EmployeeSalaryStructureFormModal from './EmployeeSalaryStructureFormModal';

export default function EditEmployeeSalaryStructureModal(props) {
  return (
    <EmployeeSalaryStructureFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'employee-salary-structures.edit'}
    />
  );
}
