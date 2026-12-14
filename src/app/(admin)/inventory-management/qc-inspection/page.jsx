'use client';

import { PageTitle } from '@/core';
import QcInspectionManagement from './components/QcInspectionManagement';

export default function QcInspectionPage() {
  return (
    <>
      <PageTitle title="Quality Control Inspection" />
      <QcInspectionManagement />
    </>
  );
}
