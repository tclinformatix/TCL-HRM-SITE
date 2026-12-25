'use client';

import React from 'react';
import CompanyRelationshipFormModal from './CompanyRelationshipFormModal';

export default function CreateCompanyRelationshipModal(props) {
  return (
    <CompanyRelationshipFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'company-relationship.create'}
    />
  );
}
