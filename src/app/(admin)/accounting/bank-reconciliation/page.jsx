'use client';

import React, { Suspense, useMemo } from 'react';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { ModuleGuard, PageTitle, useFeaturePermissions } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ReconciliationManagement from './components/ReconciliationManagement';
import {
  BANK_RECONCILIATION_CONFIG,
  BANK_STATEMENTS_CONFIG,
  RECONCILE_ENTRY_CONFIG,
  RECONCILIATIONS_CONFIG,
} from './config/module.config';

const BankReconciliationPage = () => {
  const { loading: l0, can: parentCan } = useFeaturePermissions(
    BANK_RECONCILIATION_CONFIG,
    BANK_RECONCILIATION_CONFIG.listPermissions
  );
  const { loading: l1, can: reconcileEntry } = useFeaturePermissions(
    RECONCILE_ENTRY_CONFIG,
    RECONCILE_ENTRY_CONFIG.listPermissions
  );
  const { loading: l2, can: bankStatements } = useFeaturePermissions(
    BANK_STATEMENTS_CONFIG,
    BANK_STATEMENTS_CONFIG.listPermissions
  );
  const { loading: l3, can: reconciliations } = useFeaturePermissions(
    RECONCILIATIONS_CONFIG,
    RECONCILIATIONS_CONFIG.listPermissions
  );

  const permissionsLoading = l0 || l1 || l2 || l3;

  const uiPermissions = useMemo(
    () => ({
      parent: parentCan,
      reconcileEntry,
      bankStatements,
      reconciliations,
    }),
    [parentCan, reconcileEntry, bankStatements, reconciliations]
  );

  if (permissionsLoading) {
    return (
      <LoadingComponent
        subName={BANK_RECONCILIATION_CONFIG.subName}
        title={BANK_RECONCILIATION_CONFIG.title}
        message="Checking permissions..."
      />
    );
  }

  const hasAnyView = Boolean(
    parentCan.view ||
      reconcileEntry.view ||
      bankStatements.view ||
      reconciliations.view
  );

  return (
    <ModuleGuard config={BANK_RECONCILIATION_CONFIG} can={{ view: hasAnyView }}>
      <PageTitle
        subName={BANK_RECONCILIATION_CONFIG.subName}
        title={BANK_RECONCILIATION_CONFIG.title}
      />
      <Row>
        <Col xl={12}>
          <Card className="border shadow-sm">
            <CardBody className="p-0">
              <Suspense
                fallback={
                  <LoadingComponent
                    subName={BANK_RECONCILIATION_CONFIG.subName}
                    title={BANK_RECONCILIATION_CONFIG.title}
                    message="Loading…"
                  />
                }
              >
                <ReconciliationManagement uiPermissions={uiPermissions} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </ModuleGuard>
  );
};

export default BankReconciliationPage;
