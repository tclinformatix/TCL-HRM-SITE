'use client';

import React from 'react';
import EditEarlyPayoutFormModal from '@/components/payroll/advance/EditEarlyPayoutFormModal';

export default function EditMyEarlyPayoutModal(props) {
  return <EditEarlyPayoutFormModal showEmployee={false} {...props} />;
}
