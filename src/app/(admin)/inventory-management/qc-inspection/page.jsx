'use client';

import { Suspense } from 'react';
import { PageTitle } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import QcInspectionManagement from './components/QcInspectionManagement';

export default function QcInspectionPage() {
  return (
    <>
      <PageTitle title="Quality Control Inspection" />
      <Suspense
        fallback={
          <LoadingComponent
            subName="Inventory Management"
            title="Quality Control Inspection"
            message="Loading quality control inspections…"
          />
        }
      >
        <QcInspectionManagement />
      </Suspense>
    </>
  );
}
