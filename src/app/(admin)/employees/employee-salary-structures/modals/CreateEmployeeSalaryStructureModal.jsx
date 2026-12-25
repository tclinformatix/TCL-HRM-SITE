'use client';

import React from 'react';
import EmployeeSalaryStructureFormModal from './EmployeeSalaryStructureFormModal';

export default function CreateEmployeeSalaryStructureModal(props) {
  return (
    <EmployeeSalaryStructureFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'employee-salary-structures.create'}
    />
  );
}
