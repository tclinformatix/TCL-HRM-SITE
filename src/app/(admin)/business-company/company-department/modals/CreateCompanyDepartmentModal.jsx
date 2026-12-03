'use client';

import React from 'react';
import CompanyDepartmentFormModal from './CompanyDepartmentFormModal';

export default function CreateCompanyDepartmentModal(props) {
  return (
    <CompanyDepartmentFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'company-department.create'}
    />
  );
}
