'use client';

import React from 'react';
import CompanyFormModal from './CompanyFormModal';

export default function EditCompanyModal(props) {
  return (
    <CompanyFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'company/detail.edit'}
    />
  );
}
