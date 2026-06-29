'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import LedgerTab from './components/LedgerTab'
import { usePagePermissions } from '@/hooks/usePermissions'

const GeneralLedgerPage = () => {
  const { loading: permissionsLoading } = usePagePermissions(
    'accounting-reports',
    ['view']
  )

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="General Ledger" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="accounting-reports" requiredAction="view">
      <>
        <PageTitle title="General Ledger" />

        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="p-0">
                <Suspense fallback={<LoadingComponent subName="Accounting" title="General Ledger" message="Loading…" />}>
                  <LedgerTab />
                </Suspense>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default GeneralLedgerPage
