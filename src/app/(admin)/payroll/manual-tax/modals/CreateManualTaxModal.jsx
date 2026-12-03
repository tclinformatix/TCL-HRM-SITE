'use client';

import React from 'react';
import ManualTaxFormModal from './ManualTaxFormModal';

export default function CreateManualTaxModal(props) {
  return <ManualTaxFormModal mode="create" {...props} />;
}
