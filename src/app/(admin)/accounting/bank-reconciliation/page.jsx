'use client'

import { Suspense, useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import ReconciliationManagement from './components/ReconciliationManagement'
import { useModulePermissions } from '@/hooks/useModulePermissions'

const BankReconciliationPage = () => {
  const { loading: loading1, can: reconcileEntry } = useModulePermissions('reconcile-entry', ['view', 'create', 'update', 'delete'])
  const { loading: loading2, can: bankStatements } = useModulePermissions('bank-statements', ['view', 'create', 'update', 'delete'])
  const { loading: loading3, can: reconciliations } = useModulePermissions('reconciliations', ['view', 'create', 'update', 'delete'])

  const permissionsLoading = loading1 || loading2 || loading3

  const uiPermissions = useMemo(() => ({
    reconcileEntry,
    bankStatements,
    reconciliations,
  }), [reconcileEntry, bankStatements, reconciliations])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Bank Reconciliation" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="bank-reconciliation" requiredAction="view">
      <>
        <PageTitle title="Bank Reconciliation" />
        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="p-0">
                <Suspense fallback={<LoadingComponent subName="Accounting" title="Bank Reconciliation" message="Loading…" />}>
                  <ReconciliationManagement uiPermissions={uiPermissions} />
                </Suspense>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default BankReconciliationPage
