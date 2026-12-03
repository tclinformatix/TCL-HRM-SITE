'use client';

import React from 'react';
import CompanyDesignationFormModal from './CompanyDesignationFormModal';

export default function CreateCompanyDesignationModal(props) {
  return (
    <CompanyDesignationFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'designation.create'}
    />
  );
}
