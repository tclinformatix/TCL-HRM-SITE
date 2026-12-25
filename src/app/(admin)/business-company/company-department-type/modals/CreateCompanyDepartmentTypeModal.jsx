'use client';

import React from 'react';
import DepartmentTypeFormModal from './DepartmentTypeFormModal';

export default function CreateCompanyDepartmentTypeModal(props) {
  return (
    <DepartmentTypeFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'company-department-type.create'}
    />
  );
}
