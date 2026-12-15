'use client'

import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { CrudWorkbenchPage, FEATURE_KEYS } from '@/core'
import LedgerTab from './components/LedgerTab'

const MODULE_CONFIG = {
  subName: 'Accounting',
  title: 'General Ledger',
  featureName: FEATURE_KEYS.ACCOUNTING_REPORTS,
}

const FEATURES = {
  [FEATURE_KEYS.ACCOUNTING_REPORTS]: ['view'],
}

const GeneralLedgerPage = () => (
  <CrudWorkbenchPage
    config={MODULE_CONFIG}
    features={FEATURES}
    companyScope={false}
    filterContainer={false}
  >
    <Row>
      <Col xl={12}>
        <Card>
          <CardBody className="p-0">
            <LedgerTab />
          </CardBody>
        </Card>
      </Col>
    </Row>
  </CrudWorkbenchPage>
)

export default GeneralLedgerPage
