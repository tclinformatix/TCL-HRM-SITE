'use client';

import React from 'react';
import ManualTaxFormModal from './ManualTaxFormModal';

export default function EditManualTaxModal(props) {
  return <ManualTaxFormModal mode="edit" {...props} />;
}
