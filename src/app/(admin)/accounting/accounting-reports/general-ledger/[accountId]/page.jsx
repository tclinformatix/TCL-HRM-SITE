'use client'

import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { FEATURE_KEYS, ModuleGuard, PageTitle } from '@/core'
import useModulePermissions from '@/hooks/useModulePermissions'
import LedgerTab from './components/LedgerTab'

const MODULE_CONFIG = {
  subName: 'Accounting',
  title: 'General Ledger',
  featureName: FEATURE_KEYS.ACCOUNTING_REPORTS,
}

const GeneralLedgerPage = () => {
  const { loading: permissionsLoading, can } = useModulePermissions(
    FEATURE_KEYS.ACCOUNTING_REPORTS,
    ['view']
  )

  return (
    <ModuleGuard config={MODULE_CONFIG} can={can} loading={permissionsLoading}>
      <PageTitle title="General Ledger" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <LedgerTab />
            </CardBody>
          </Card>
        </Col>
      </Row>
    </ModuleGuard>
  )
}

export default GeneralLedgerPage
