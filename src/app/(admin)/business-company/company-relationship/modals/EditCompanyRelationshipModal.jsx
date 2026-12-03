'use client';

import React from 'react';
import CompanyRelationshipFormModal from './CompanyRelationshipFormModal';

export default function EditCompanyRelationshipModal(props) {
  return (
    <CompanyRelationshipFormModal
      {...props}
      isEdit={true}
      guideId={props.guideId || 'company-relationship.edit'}
    />
  );
}
