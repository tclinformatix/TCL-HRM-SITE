'use client';

import React from 'react';
import CompanyLocationFormModal from './CompanyLocationFormModal';

export default function CreateCompanyLocationModal(props) {
  return (
    <CompanyLocationFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'company-location.create'}
    />
  );
}
