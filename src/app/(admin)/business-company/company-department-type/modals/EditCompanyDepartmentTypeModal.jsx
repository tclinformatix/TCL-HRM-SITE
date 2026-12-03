'use client';

import React from 'react';
import DepartmentTypeFormModal from './DepartmentTypeFormModal';

export default function EditCompanyDepartmentTypeModal(props) {
  return (
    <DepartmentTypeFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'company-department-type.edit'}
    />
  );
}
