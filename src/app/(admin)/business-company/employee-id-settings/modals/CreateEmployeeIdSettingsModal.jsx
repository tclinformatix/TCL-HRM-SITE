'use client';

import React from 'react';
import EmployeeIdSettingsFormModal from './EmployeeIdSettingsFormModal';

export default function CreateEmployeeIdSettingsModal(props) {
  return (
    <EmployeeIdSettingsFormModal
      {...props}
      isEdit={false}
      guideId={props.guideId || 'employee-id-settings.create'}
    />
  );
}
