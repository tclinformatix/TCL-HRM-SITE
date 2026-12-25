'use client';

import React from 'react';
import CompanyFormModal from './CompanyFormModal';

export default function CreateCompanyModal(props) {
  return (
    <CompanyFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'company.create'}
    />
  );
}
