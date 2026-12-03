'use client';

import React from 'react';
import PayrollSettingsFormModal from './PayrollSettingsFormModal';

export default function EditPayrollSettingsModal(props) {
  return <PayrollSettingsFormModal mode="edit" {...props} />;
}
