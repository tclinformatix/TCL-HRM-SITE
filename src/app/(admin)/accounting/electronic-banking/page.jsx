'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import AccessDeniedView from '@/components/AccessDeniedView'
import EFTManagement from './components/EFTManagement'
import { usePageSetup } from './utils/usePageSetup'

const ElectronicBankingPage = () => {
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="Electronic Banking" message="Checking permissions..." />
  }

  if (!uiPermissions.canView) {
    return <AccessDeniedView featureName="Electronic Banking" card />
  }

  return (
    <>
      <PageTitle subName="Accounting" title="Electronic Banking" />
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
  )
}

export default ElectronicBankingPage
