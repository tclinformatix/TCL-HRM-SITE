'use client';

import React from 'react';
import PayrollSettingsFormModal from './PayrollSettingsFormModal';

export default function CreatePayrollSettingsModal(props) {
  return <PayrollSettingsFormModal mode="create" {...props} />;
}
