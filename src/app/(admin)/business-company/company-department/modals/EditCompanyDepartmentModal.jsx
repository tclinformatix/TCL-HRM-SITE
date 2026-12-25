'use client';

import React from 'react';
import CompanyDepartmentFormModal from './CompanyDepartmentFormModal';

export default function EditCompanyDepartmentModal(props) {
  return (
    <CompanyDepartmentFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'company-department/detail.edit'}
    />
  );
}
