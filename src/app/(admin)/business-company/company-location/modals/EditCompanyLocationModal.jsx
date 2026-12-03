'use client';

import React from 'react';
import CompanyLocationFormModal from './CompanyLocationFormModal';

export default function EditCompanyLocationModal(props) {
  return (
    <CompanyLocationFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'company-location/detail.edit'}
    />
  );
}
