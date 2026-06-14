'use client'

import { Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
// import PageAccessGuard from '@/components/PageAccessGuard' // re-enable for production
import LoadingComponent from '@/components/LoadingComponent'
import LedgerTab from './components/LedgerTab'
import { usePageSetup } from '../../utils/usePageSetup'

const GeneralLedgerPage = () => {
  const { permissionsLoading, showAlert } = usePageSetup()

  if (permissionsLoading) {
    return <LoadingComponent subName="Accounting" title="General Ledger" message="Checking permissions..." />
  }

  return (
    // Permission gating disabled for development — re-enable for production:
    // <PageAccessGuard featureName="accounting-reports" requiredAction="view">
    <>
      <PageTitle subName="Accounting" title="General Ledger" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Suspense fallback={<LoadingComponent subName="Accounting" title="General Ledger" message="Loading…" />}>
                <LedgerTab showAlert={showAlert} />
              </Suspense>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
    // </PageAccessGuard>
  )
}

export default GeneralLedgerPage
