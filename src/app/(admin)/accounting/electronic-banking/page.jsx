'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import EFTManagement from './components/EFTManagement'
import { usePageSetup } from './utils/usePageSetup'

const ElectronicBankingPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Electronic Banking" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName="electronic-banking" requiredAction="view">
      <>
        <PageTitle title="Electronic Banking" />
        <Row>
          <Col xl={12}>
            <Card>
              <CardBody className="p-0">
                <Suspense fallback={<LoadingComponent subName="Accounting" title="Electronic Banking" message="Loading…" />}>
                  <EFTManagement uiPermissions={uiPermissions} showAlert={showAlert} />
                </Suspense>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default ElectronicBankingPage
