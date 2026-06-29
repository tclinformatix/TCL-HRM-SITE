'use client'

import { Suspense, useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import AccountMovementTab from './components/AccountMovementTab'
import { usePagePermissions } from '@/hooks/usePermissions'

const AccountingReportsPage = () => {
  const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
    'accounting-reports',
    ['view', 'export']
  )

  const uiPermissions = useMemo(() => ({
    canView: hasPermission('view'),
    canExport: hasPermission('export'),
    isSuperUser,
  }), [hasPermission, isSuperUser])

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Financial Reports" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="accounting-reports" requiredAction="view">
      <>
        <PageTitle title="Financial Reports" />

        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="p-0">
                <Suspense fallback={<LoadingComponent subName="Accounting" title="Financial Reports" message="Loading…" />}>
                  <AccountMovementTab uiPermissions={uiPermissions} />
                </Suspense>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default AccountingReportsPage
