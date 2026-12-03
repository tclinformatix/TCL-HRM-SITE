'use client';

import React from 'react';
import CompanyDesignationFormModal from './CompanyDesignationFormModal';

export default function EditCompanyDesignationModal(props) {
  return (
    <CompanyDesignationFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'designation/detail.edit'}
    />
  );
}
